import type { Attachment, DocumentDetails, DocumentTypeKey, ISODate } from '@/domain/models';
import { normalizeReminderOffsets } from '@/domain/documentTypes';
import type { DocumentDraft } from '@/domain/validation';
import type { PendingAttachment } from '@/services/documents/DocumentService';

/**
 * Stato del modulo documento come reducer puro (testabile senza interfaccia).
 * Scegliendo un tipo si propongono titolo, categoria e promemoria, ma solo finché
 * l'utente non li ha modificati a mano.
 */
export interface FormState {
  draft: DocumentDraft;
  touched: { title: boolean; category: boolean; reminders: boolean };
  existing: Attachment[];
  removedIds: string[];
  pending: PendingAttachment[];
}

export type FormAction =
  | {
      type: 'setType';
      typeKey: DocumentTypeKey;
      /** Titolo proposto (vuoto per "Altro"). */
      suggestedTitle: string;
      categoryId: string | null;
      reminderOffsets: number[];
    }
  | { type: 'setTitle'; value: string }
  | { type: 'setCategory'; categoryId: string }
  | { type: 'setHolder'; value: string }
  | { type: 'setIssueDate'; value: ISODate | null }
  | { type: 'setExpiryDate'; value: ISODate | null }
  | { type: 'setHasExpiry'; value: boolean }
  | { type: 'toggleReminder'; offset: number }
  | { type: 'setNotes'; value: string }
  | { type: 'addPending'; attachment: PendingAttachment }
  | { type: 'removePending'; key: string }
  | { type: 'removeExisting'; id: string };

export function createInitialState({
  categoryId,
  reminderOffsets,
}: {
  categoryId: string | null;
  reminderOffsets: number[];
}): FormState {
  return {
    draft: {
      title: '',
      typeKey: 'custom',
      categoryId,
      holderName: '',
      issueDate: null,
      hasExpiry: true,
      expiryDate: null,
      notes: '',
      reminderOffsets: normalizeReminderOffsets(reminderOffsets),
    },
    touched: { title: false, category: false, reminders: false },
    existing: [],
    removedIds: [],
    pending: [],
  };
}

export function editInitialState(doc: DocumentDetails, defaultOffsets: number[]): FormState {
  return {
    draft: {
      title: doc.title,
      typeKey: doc.typeKey,
      categoryId: doc.categoryId,
      holderName: doc.holderName ?? '',
      issueDate: doc.issueDate,
      hasExpiry: doc.expiryDate !== null,
      expiryDate: doc.expiryDate,
      notes: doc.notes ?? '',
      // Un documento senza scadenza non ha promemoria salvati: se l'utente aggiunge una scadenza
      // si propongono quelli predefiniti.
      reminderOffsets: doc.expiryDate !== null ? doc.reminderOffsets : normalizeReminderOffsets(defaultOffsets),
    },
    touched: { title: true, category: true, reminders: true },
    existing: doc.attachments,
    removedIds: [],
    pending: [],
  };
}

export function formReducer(state: FormState, action: FormAction): FormState {
  const { draft, touched } = state;
  switch (action.type) {
    case 'setType':
      return {
        ...state,
        draft: {
          ...draft,
          typeKey: action.typeKey,
          title: touched.title ? draft.title : action.suggestedTitle,
          categoryId: touched.category || !action.categoryId ? draft.categoryId : action.categoryId,
          reminderOffsets: touched.reminders ? draft.reminderOffsets : normalizeReminderOffsets(action.reminderOffsets),
        },
      };
    case 'setTitle':
      return { ...state, draft: { ...draft, title: action.value }, touched: { ...touched, title: action.value.trim() !== '' } };
    case 'setCategory':
      return { ...state, draft: { ...draft, categoryId: action.categoryId }, touched: { ...touched, category: true } };
    case 'setHolder':
      return { ...state, draft: { ...draft, holderName: action.value } };
    case 'setIssueDate':
      return { ...state, draft: { ...draft, issueDate: action.value } };
    case 'setExpiryDate':
      return { ...state, draft: { ...draft, expiryDate: action.value } };
    case 'setHasExpiry':
      return { ...state, draft: { ...draft, hasExpiry: action.value } };
    case 'toggleReminder': {
      const has = draft.reminderOffsets.includes(action.offset);
      const reminderOffsets = normalizeReminderOffsets(
        has ? draft.reminderOffsets.filter((o) => o !== action.offset) : [...draft.reminderOffsets, action.offset],
      );
      return { ...state, draft: { ...draft, reminderOffsets }, touched: { ...touched, reminders: true } };
    }
    case 'setNotes':
      return { ...state, draft: { ...draft, notes: action.value } };
    case 'addPending':
      return { ...state, pending: [...state.pending, action.attachment] };
    case 'removePending':
      return { ...state, pending: state.pending.filter((p) => p.key !== action.key) };
    case 'removeExisting':
      return { ...state, removedIds: [...state.removedIds, action.id] };
  }
}

/** Allegati visibili: quelli salvati non rimossi più quelli appena scelti. */
export function visibleAttachmentCount(state: FormState): number {
  return state.existing.filter((a) => !state.removedIds.includes(a.id)).length + state.pending.length;
}

/** Ci sono modifiche da perdere uscendo? Confronto con lo stato iniziale. */
export function isDirty(initial: FormState, current: FormState): boolean {
  if (current.pending.length > 0 || current.removedIds.length > 0) return true;
  const a = initial.draft;
  const b = current.draft;
  return (
    a.title.trim() !== b.title.trim() ||
    a.typeKey !== b.typeKey ||
    a.categoryId !== b.categoryId ||
    a.holderName.trim() !== b.holderName.trim() ||
    a.issueDate !== b.issueDate ||
    a.hasExpiry !== b.hasExpiry ||
    a.expiryDate !== b.expiryDate ||
    a.notes.trim() !== b.notes.trim() ||
    a.reminderOffsets.join() !== b.reminderOffsets.join()
  );
}
