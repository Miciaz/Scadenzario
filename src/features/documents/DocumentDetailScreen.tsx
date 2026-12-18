import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Screen,
  SectionHeader,
  Skeleton,
  StatusBadge,
  Text,
  useToast,
} from '@/components/ui';
import { toLocalDate } from '@/domain/dates';
import type { Attachment, DocumentDetails } from '@/domain/models';
import { getExpiryInfo } from '@/domain/status';
import { formatFullDate } from '@/i18n/format';
import { useAppServices } from '@/services/AppServicesProvider';
import { openWithSystemViewer } from '@/services/attachments/openAttachment';
import { reportError, toAppError } from '@/services/errors';
import { useDocumentsStore } from '@/stores/documentsStore';
import { useAppTheme } from '@/theme';

import { AttachmentItem } from './AttachmentItem';
import { ImageViewer } from './ImageViewer';
import { categoryLabel, documentTypeLabel, expiryDateLabel, expiryLabel, reminderLabel } from './presentation';
import { useCategoryMap, useQueryContext } from './useDocumentContext';

function InfoRow({ label, value, first }: { label: string; value: string; first?: boolean }) {
  const { colors, spacing } = useAppTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: spacing.lg,
        paddingVertical: spacing.md,
        borderTopWidth: first ? 0 : StyleSheet.hairlineWidth,
        borderTopColor: colors.border,
      }}
    >
      <Text variant="callout" color="textSecondary">
        {label}
      </Text>
      <Text variant="callout" style={{ flexShrink: 1, textAlign: 'right' }}>
        {value}
      </Text>
    </View>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <SectionHeader title={title} />
      {children}
    </View>
  );
}

type LoadState = { status: 'loading' } | { status: 'ready'; doc: DocumentDetails } | { status: 'missing' };

export function DocumentDetailScreen({ id }: { id: string }) {
  const { t, i18n } = useTranslation();
  const { spacing } = useAppTheme();
  const toast = useToast();
  const { documents: service } = useAppServices();
  const removeDocument = useDocumentsStore((s) => s.remove);
  // Ricarica il dettaglio quando il documento cambia (es. dopo una modifica).
  const version = useDocumentsStore((s) => s.items.find((i) => i.id === id)?.updatedAt ?? null);
  const categories = useCategoryMap();
  const context = useQueryContext();

  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [viewerUri, setViewerUri] = useState<string | null>(null);

  // Lettura al primo accesso, quando il documento cambia e quando la schermata torna in primo piano
  // (es. chiudendo la modifica): una schermata in secondo piano può essere "congelata".
  useFocusEffect(
    useCallback(() => {
      let active = true;
      service
        .get(id)
        .then((doc) => active && setState(doc ? { status: 'ready', doc } : { status: 'missing' }))
        .catch((e) => {
          reportError(e, 'documentDetail.load');
          if (active) setState({ status: 'missing' });
        });
      return () => {
        active = false;
      };
      // version: rilegge dopo ogni modifica salvata.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, service, version]),
  );

  const back = () => router.back();

  if (state.status !== 'ready') {
    return (
      <Screen onBack={back} backLabel={t('common.back')} title={state.status === 'loading' ? undefined : t('documents.notFoundTitle')}>
        {state.status === 'loading' ? (
          <View style={{ gap: spacing.md, paddingTop: spacing.lg }} accessibilityLabel={t('a11y.loading')}>
            <Skeleton width="70%" height={28} />
            <Skeleton height={96} />
            <Skeleton height={160} />
          </View>
        ) : (
          <Card>
            <EmptyState icon="file" title={t('documents.notFoundTitle')} description={t('documents.notFoundDescription')} />
          </Card>
        )}
      </Screen>
    );
  }

  const { doc } = state;
  const info = getExpiryInfo(doc.expiryDate, context.today, context.thresholdDays);
  const fullDate = (value: string) => formatFullDate(toLocalDate(value), i18n.language);

  const openAttachment = async (a: Attachment) => {
    const uri = service.attachmentUri(a);
    if (a.kind === 'image') {
      setViewerUri(uri);
      return;
    }
    try {
      await openWithSystemViewer(uri, a.mimeType, a.originalName ?? doc.title);
    } catch (e) {
      const error = toAppError(e);
      if (error.details?.reason === 'noViewer') toast.show(t('attachments.openFailed'), 'error');
      else reportError(error, 'documentDetail.openAttachment');
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await removeDocument(doc.id);
      setConfirmDelete(false);
      toast.show(t('detail.deletedToast'), 'success');
      router.back();
    } catch (e) {
      reportError(e, 'documentDetail.remove');
      toast.show(t('detail.deleteFailed'), 'error');
      setDeleting(false);
    }
  };

  return (
    <>
      <Screen
        onBack={back}
        backLabel={t('common.back')}
        eyebrow={documentTypeLabel(t, doc.typeKey) === doc.title ? undefined : documentTypeLabel(t, doc.typeKey)}
        title={doc.title}
        headerRight={
          <View style={{ marginBottom: -8 }}>
            <IconButton
              icon="edit-2"
              accessibilityLabel={t('detail.edit')}
              testID="detail-edit"
              onPress={() => router.push({ pathname: '/document/edit/[id]', params: { id: doc.id } })}
            />
          </View>
        }
      >
        <View style={{ gap: spacing.xxl }}>
          <Card style={{ gap: spacing.sm }}>
            <StatusBadge status={info.status} label={expiryLabel(t, info)} />
            <Text variant="headline">
              {expiryDateLabel(t, doc.expiryDate, info.status === 'expired', i18n.language)}
            </Text>
          </Card>

          <Card padding="none" style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
            <InfoRow first label={t('detail.category')} value={categoryLabel(t, categories.get(doc.categoryId))} />
            {doc.holderName ? <InfoRow label={t('detail.holder')} value={doc.holderName} /> : null}
            {doc.issueDate ? <InfoRow label={t('detail.issueDate')} value={fullDate(doc.issueDate)} /> : null}
            <InfoRow
              label={t('detail.expiryDate')}
              value={doc.expiryDate ? fullDate(doc.expiryDate) : t('documents.noExpiryMeta')}
            />
          </Card>

          {doc.expiryDate ? (
            <Block title={t('detail.reminders')}>
              <Card style={{ gap: spacing.sm }}>
                <Text variant="callout">
                  {doc.reminderOffsets.length
                    ? doc.reminderOffsets.map((o) => reminderLabel(t, o)).join(' · ')
                    : t('reminders.summaryNone')}
                </Text>
                <Text variant="caption" color="textSecondary">
                  {t('detail.remindersPending')}
                </Text>
              </Card>
            </Block>
          ) : null}

          {doc.notes ? (
            <Block title={t('detail.notes')}>
              <Card>
                <Text variant="body" selectable>
                  {doc.notes}
                </Text>
              </Card>
            </Block>
          ) : null}

          {doc.attachments.length ? (
            <Block title={t('form.sectionAttachments')}>
              <Card style={{ gap: spacing.xs }}>
                {doc.attachments.map((a) => (
                  <AttachmentItem
                    key={a.id}
                    testID={`attachment-${a.id}`}
                    kind={a.kind}
                    uri={service.attachmentUri(a)}
                    name={a.originalName}
                    sizeBytes={a.sizeBytes}
                    onPress={() => void openAttachment(a)}
                  />
                ))}
              </Card>
            </Block>
          ) : null}

          <Button
            testID="detail-delete"
            label={t('detail.delete')}
            icon="trash-2"
            variant="destructive"
            fullWidth
            onPress={() => setConfirmDelete(true)}
          />
        </View>
      </Screen>

      <ConfirmDialog
        visible={confirmDelete}
        title={t('detail.deleteTitle')}
        message={t('detail.deleteMessage', { title: doc.title })}
        confirmLabel={t('common.delete')}
        destructive
        loading={deleting}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />

      <ImageViewer uri={viewerUri} onClose={() => setViewerUri(null)} />
    </>
  );
}
