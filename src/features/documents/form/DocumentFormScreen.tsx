import { router, usePreventRemove } from 'expo-router';
import { useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  ActionSheet,
  Button,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Screen,
  SectionHeader,
  Skeleton,
  SwitchRow,
  Text,
  TextField,
  useToast,
  type IconName,
} from '@/components/ui';
import { FREE_PLAN_DOCUMENT_LIMIT } from '@/config/features';
import { MAX_ATTACHMENT_BYTES, MAX_ATTACHMENTS_PER_DOCUMENT, attachmentFormat, formatFileSize } from '@/domain/attachments';
import { addYears } from '@/domain/dates';
import { DOCUMENT_TYPES, REMINDER_OFFSET_OPTIONS, getDocumentType, suggestedReminderOffsets } from '@/domain/documentTypes';
import type { DocumentDetails, DocumentTypeKey } from '@/domain/models';
import {
  HOLDER_MAX_LENGTH,
  NOTES_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  validateDocumentDraft,
  type FieldError,
} from '@/domain/validation';
import { useToday } from '@/hooks/useToday';
import { useAppServices } from '@/services/AppServicesProvider';
import { pickAttachment, type AttachmentSource } from '@/services/attachments/pickAttachment';
import { checkPendingAttachment } from '@/services/documents/DocumentService';
import { reportError, toAppError } from '@/services/errors';
import { useDocumentsStore } from '@/stores/documentsStore';
import { useSetting } from '@/stores/settingsStore';
import { useAppTheme } from '@/theme';

import { AttachmentItem } from '../AttachmentItem';
import { categoryLabel, documentTypeLabel, reminderLabel } from '../presentation';
import { DateField } from './DateField';
import {
  createInitialState,
  editInitialState,
  formReducer,
  isDirty,
  visibleAttachmentCount,
  type FormState,
} from './formState';

const ERROR_KEY: Record<FieldError, 'form.errorRequired' | 'form.errorTooLong' | 'form.errorInvalidDate' | 'form.errorBeforeIssue' | 'form.errorReminders'> = {
  required: 'form.errorRequired',
  tooLong: 'form.errorTooLong',
  invalid: 'form.errorInvalidDate',
  beforeIssue: 'form.errorBeforeIssue',
  tooMany: 'form.errorReminders',
};

/** Attesa della chiusura del pannello prima di aprire un selettore di sistema. */
const SHEET_CLOSE_DELAY_MS = 250;

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { spacing } = useAppTheme();
  return (
    <View>
      <SectionHeader title={title} />
      <Card style={{ gap: spacing.lg }}>{children}</Card>
    </View>
  );
}

function ChipWrap({ children }: { children: ReactNode }) {
  const { spacing } = useAppTheme();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>{children}</View>;
}

interface Props {
  /** Assente = nuovo documento. */
  documentId?: string;
}

/** Inserimento e modifica di un documento. In modifica attende il caricamento dei dati. */
export function DocumentFormScreen({ documentId }: Props) {
  const { t } = useTranslation();
  const { documents } = useAppServices();
  const categories = useDocumentsStore((s) => s.categories);
  const defaultOffsets = useSetting('defaultReminderOffsets');
  const [loaded, setLoaded] = useState<{ doc: DocumentDetails | null } | null>(documentId ? null : { doc: null });

  useEffect(() => {
    if (!documentId) return;
    let active = true;
    documents
      .get(documentId)
      .then((doc) => active && setLoaded({ doc }))
      .catch((e) => {
        reportError(e, 'documentForm.load');
        if (active) setLoaded({ doc: null });
      });
    return () => {
      active = false;
    };
  }, [documentId, documents]);

  const initial = useMemo<FormState | null>(() => {
    if (!loaded) return null;
    if (loaded.doc) return editInitialState(loaded.doc, defaultOffsets);
    const other = categories.find((c) => c.systemKey === 'other') ?? categories[0];
    return createInitialState({
      categoryId: other?.id ?? null,
      reminderOffsets: suggestedReminderOffsets('custom', defaultOffsets),
    });
  }, [loaded, categories, defaultOffsets]);

  const title = documentId ? t('documents.editTitle') : t('documents.newTitle');

  if (!initial) {
    return (
      <Screen title={title} onBack={() => router.back()} backLabel={t('common.back')}>
        <Card style={{ gap: 12 }} accessibilityLabel={t('a11y.loading')}>
          <Skeleton width="40%" height={14} />
          <Skeleton height={48} />
          <Skeleton height={48} />
        </Card>
      </Screen>
    );
  }

  if (documentId && !loaded?.doc) {
    return (
      <Screen title={title} onBack={() => router.back()} backLabel={t('common.back')}>
        <Card>
          <EmptyState icon="file" title={t('documents.notFoundTitle')} description={t('documents.notFoundDescription')} />
        </Card>
      </Screen>
    );
  }

  return <DocumentForm initial={initial} documentId={documentId} title={title} />;
}

function DocumentForm({ initial, documentId, title }: { initial: FormState; documentId?: string; title: string }) {
  const { t } = useTranslation();
  const { spacing } = useAppTheme();
  const toast = useToast();
  const { documents: service } = useAppServices();
  const categories = useDocumentsStore((s) => s.categories);
  const holderNames = useDocumentsStore((s) => s.holderNames);
  const createDocument = useDocumentsStore((s) => s.create);
  const updateDocument = useDocumentsStore((s) => s.update);
  const defaultOffsets = useSetting('defaultReminderOffsets');
  const today = useToday();

  const [state, dispatch] = useReducer(formReducer, initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [leaveRequest, setLeaveRequest] = useState<null | (() => void)>(null);

  const { draft } = state;
  const dirty = isDirty(initial, state);
  const validation = validateDocumentDraft(draft);
  const errors = submitted && !validation.ok ? validation.errors : {};
  const errorText = (field: keyof typeof errors) => {
    const e = errors[field];
    return e ? t(ERROR_KEY[e]) : null;
  };

  // Protezione dalle uscite accidentali (tasto indietro, gesto, X) con modifiche non salvate.
  const disablePrevention = usePreventRemove(dirty && !saving, ({ repeat }) => setLeaveRequest(() => repeat));

  const confirmLeave = () => {
    const repeat = leaveRequest;
    setLeaveRequest(null);
    void service.discardPending(state.pending);
    disablePrevention();
    repeat?.();
  };

  const selectType = (typeKey: DocumentTypeKey) => {
    const def = getDocumentType(typeKey);
    dispatch({
      type: 'setType',
      typeKey,
      suggestedTitle: typeKey === 'custom' ? '' : documentTypeLabel(t, typeKey),
      categoryId: categories.find((c) => c.systemKey === def.category)?.id ?? null,
      reminderOffsets: suggestedReminderOffsets(typeKey, defaultOffsets),
    });
  };

  const attachmentCount = visibleAttachmentCount(state);
  const canAddAttachment = service.attachmentsAvailable && attachmentCount < MAX_ATTACHMENTS_PER_DOCUMENT;

  const pick = async (source: AttachmentSource) => {
    setSheetOpen(false);
    await new Promise((resolve) => setTimeout(resolve, SHEET_CLOSE_DELAY_MS));
    try {
      const file = await pickAttachment(source);
      if (!file) return;
      try {
        checkPendingAttachment(file);
      } catch (e) {
        void service.discardPending([file]);
        throw e;
      }
      dispatch({ type: 'addPending', attachment: file });
    } catch (e) {
      const error = toAppError(e);
      if (error.code === 'PERMISSION_DENIED') toast.show(t('attachments.cameraDenied'), 'error');
      else if (error.details?.reason === 'size')
        toast.show(t('attachments.tooLarge', { size: formatFileSize(MAX_ATTACHMENT_BYTES) }), 'error');
      else if (error.details?.reason === 'format') toast.show(t('attachments.unsupported'), 'error');
      else reportError(error, 'documentForm.pickAttachment');
    }
  };

  const save = async () => {
    if (!validation.ok) {
      setSubmitted(true);
      toast.show(t('form.errorSummary'), 'error');
      return;
    }
    setSaving(true);
    try {
      const result = documentId
        ? await updateDocument(documentId, validation.value, { add: state.pending, removeIds: state.removedIds })
        : await createDocument(validation.value, state.pending);
      disablePrevention();
      if (result.failedAttachments > 0) {
        toast.show(t('form.attachmentsFailed', { count: result.failedAttachments }), 'error');
      } else {
        toast.show(t('form.savedToast'), 'success');
      }
      router.back();
    } catch (e) {
      const error = toAppError(e);
      if (error.code === 'LIMIT_REACHED') toast.show(t('form.limitReached', { limit: FREE_PLAN_DOCUMENT_LIMIT }), 'error');
      else {
        reportError(error, 'documentForm.save');
      }
      setSaving(false);
    }
  };

  const typeIcon = (key: DocumentTypeKey) => getDocumentType(key).icon as IconName;
  const holderSuggestions = holderNames
    .filter((n) => n.toLowerCase() !== draft.holderName.trim().toLowerCase())
    .slice(0, 5);

  return (
    <>
      <Screen
        title={title}
        onBack={documentId ? () => router.back() : undefined}
        backLabel={t('common.back')}
        headerRight={
          documentId ? undefined : (
            <View style={{ marginBottom: -8 }}>
              <IconButton icon="x" accessibilityLabel={t('common.close')} onPress={() => router.back()} testID="form-close" />
            </View>
          )
        }
      >
        <View style={{ gap: spacing.xxl }}>
          <Section title={t('form.sectionType')}>
            <ChipWrap>
              {DOCUMENT_TYPES.map((type) => (
                <Chip
                  key={type.key}
                  label={documentTypeLabel(t, type.key)}
                  icon={typeIcon(type.key)}
                  selected={draft.typeKey === type.key}
                  onPress={() => selectType(type.key)}
                />
              ))}
            </ChipWrap>
          </Section>

          <Section title={t('form.sectionDetails')}>
            <TextField
              testID="form-title"
              label={t('form.title')}
              placeholder={t('form.titlePlaceholder')}
              value={draft.title}
              maxLength={TITLE_MAX_LENGTH + 20}
              onChangeText={(value) => dispatch({ type: 'setTitle', value })}
              error={errorText('title')}
              autoCapitalize="sentences"
              returnKeyType="next"
            />
            <View style={{ gap: spacing.sm }}>
              <Text variant="label" color="textSecondary">
                {t('form.category')}
              </Text>
              <ChipWrap>
                {categories.map((c) => (
                  <Chip
                    key={c.id}
                    label={categoryLabel(t, c)}
                    icon={c.icon as IconName}
                    selected={draft.categoryId === c.id}
                    onPress={() => dispatch({ type: 'setCategory', categoryId: c.id })}
                  />
                ))}
              </ChipWrap>
              {errorText('categoryId') ? (
                <Text variant="caption" color="danger">
                  {errorText('categoryId')}
                </Text>
              ) : null}
            </View>
            <View style={{ gap: spacing.sm }}>
              <TextField
                testID="form-holder"
                label={t('form.holder')}
                placeholder={t('form.holderPlaceholder')}
                helper={t('form.holderHelper')}
                value={draft.holderName}
                maxLength={HOLDER_MAX_LENGTH + 10}
                onChangeText={(value) => dispatch({ type: 'setHolder', value })}
                error={errorText('holderName')}
                autoCapitalize="words"
              />
              {holderSuggestions.length > 0 ? (
                <ChipWrap>
                  {holderSuggestions.map((name) => (
                    <Chip key={name} label={name} icon="user" onPress={() => dispatch({ type: 'setHolder', value: name })} />
                  ))}
                </ChipWrap>
              ) : null}
            </View>
          </Section>

          <Section title={t('form.sectionDates')}>
            <DateField
              testID="form-issue-date"
              label={t('form.issueDate')}
              value={draft.issueDate}
              initialDate={today}
              clearable
              onChange={(value) => dispatch({ type: 'setIssueDate', value })}
              error={errorText('issueDate')}
            />
            <SwitchRow
              testID="form-has-expiry"
              label={t('form.hasExpiry')}
              helper={draft.hasExpiry ? undefined : t('form.noExpiryHelper')}
              value={draft.hasExpiry}
              onValueChange={(value) => dispatch({ type: 'setHasExpiry', value })}
            />
            {draft.hasExpiry ? (
              <DateField
                testID="form-expiry-date"
                label={t('form.expiryDate')}
                value={draft.expiryDate}
                initialDate={draft.issueDate ? addYears(draft.issueDate, 10) : today}
                onChange={(value) => dispatch({ type: 'setExpiryDate', value })}
                error={errorText('expiryDate')}
              />
            ) : null}
          </Section>

          {draft.hasExpiry ? (
            <Section title={t('form.sectionReminders')}>
              <ChipWrap>
                {REMINDER_OFFSET_OPTIONS.map((offset) => (
                  <Chip
                    key={offset}
                    label={reminderLabel(t, offset)}
                    selected={draft.reminderOffsets.includes(offset)}
                    onPress={() => dispatch({ type: 'toggleReminder', offset })}
                  />
                ))}
              </ChipWrap>
              <Text variant="caption" color={errorText('reminderOffsets') ? 'danger' : 'textSecondary'}>
                {errorText('reminderOffsets') ??
                  (draft.reminderOffsets.length ? t('form.remindersHelper') : t('form.remindersNone'))}
              </Text>
            </Section>
          ) : null}

          <Section title={t('form.sectionAttachments')}>
            {state.existing
              .filter((a) => !state.removedIds.includes(a.id))
              .map((a) => (
                <AttachmentItem
                  key={a.id}
                  kind={a.kind}
                  uri={service.attachmentUri(a)}
                  name={a.originalName}
                  sizeBytes={a.sizeBytes}
                  onRemove={() => dispatch({ type: 'removeExisting', id: a.id })}
                />
              ))}
            {state.pending.map((p) => (
              <AttachmentItem
                key={p.key}
                kind={attachmentFormat(p.mimeType)?.kind ?? 'image'}
                uri={p.uri}
                name={p.name}
                sizeBytes={p.sizeBytes}
                pending
                onRemove={() => {
                  dispatch({ type: 'removePending', key: p.key });
                  void service.discardPending([p]);
                }}
              />
            ))}
            {service.attachmentsAvailable ? (
              <>
                <Button
                  label={t('attachments.add')}
                  icon="paperclip"
                  variant="secondary"
                  disabled={!canAddAttachment}
                  onPress={() => setSheetOpen(true)}
                  testID="form-add-attachment"
                />
                <Text variant="caption" color="textSecondary">
                  {attachmentCount >= MAX_ATTACHMENTS_PER_DOCUMENT
                    ? t('attachments.limit', { count: MAX_ATTACHMENTS_PER_DOCUMENT })
                    : t('attachments.privacyNote')}
                </Text>
              </>
            ) : (
              <Text variant="caption" color="textSecondary">
                {t('attachments.unavailable')}
              </Text>
            )}
          </Section>

          <Section title={t('form.sectionNotes')}>
            <TextField
              testID="form-notes"
              label={t('form.notes')}
              placeholder={t('form.notesPlaceholder')}
              value={draft.notes}
              multiline
              maxLength={NOTES_MAX_LENGTH}
              onChangeText={(value) => dispatch({ type: 'setNotes', value })}
              error={errorText('notes')}
            />
          </Section>

          <Button
            testID="form-save"
            label={documentId ? t('form.saveChanges') : t('form.save')}
            size="lg"
            fullWidth
            haptic
            loading={saving}
            onPress={save}
          />
        </View>
      </Screen>

      <ActionSheet
        visible={sheetOpen}
        title={t('attachments.chooseTitle')}
        message={t('attachments.privacyNote')}
        options={[
          { key: 'camera', label: t('attachments.camera'), icon: 'camera' },
          { key: 'gallery', label: t('attachments.gallery'), icon: 'image' },
          { key: 'pdf', label: t('attachments.pdf'), icon: 'file-text' },
        ]}
        onSelect={(key) => void pick(key as AttachmentSource)}
        onCancel={() => setSheetOpen(false)}
      />

      <ConfirmDialog
        visible={leaveRequest !== null}
        title={t('form.discardTitle')}
        message={t('form.discardMessage')}
        confirmLabel={t('form.discardConfirm')}
        destructive
        onConfirm={confirmLeave}
        onCancel={() => setLeaveRequest(null)}
      />
    </>
  );
}
