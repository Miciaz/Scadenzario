import { compareISODate, isValidISODate } from './dates';
import { isDocumentTypeKey, normalizeReminderOffsets } from './documentTypes';
import type { DocumentTypeKey, ISODate } from './models';

export const TITLE_MAX_LENGTH = 80;
export const NOTES_MAX_LENGTH = 2000;
export const HOLDER_MAX_LENGTH = 60;
export const MAX_REMINDERS = 8;

/** Dati di un documento pronti per essere salvati (già validati e normalizzati). */
export interface DocumentInput {
  title: string;
  typeKey: DocumentTypeKey;
  categoryId: string;
  /** Nome dell'intestatario; null = nessuno. */
  holderName: string | null;
  issueDate: ISODate | null;
  expiryDate: ISODate | null;
  notes: string | null;
  /** Giorni prima della scadenza; vuoto se il documento non ha scadenza. */
  reminderOffsets: number[];
}

/** Stato grezzo del modulo, come lo compila l'utente. */
export interface DocumentDraft {
  title: string;
  typeKey: DocumentTypeKey;
  categoryId: string | null;
  holderName: string;
  issueDate: ISODate | null;
  hasExpiry: boolean;
  expiryDate: ISODate | null;
  notes: string;
  reminderOffsets: number[];
}

export type FieldError = 'required' | 'tooLong' | 'invalid' | 'beforeIssue' | 'tooMany';
export type DocumentFieldErrors = Partial<Record<keyof DocumentDraft, FieldError>>;

export type ValidationResult =
  | { ok: true; value: DocumentInput }
  | { ok: false; errors: DocumentFieldErrors };

/** Comprime gli spazi; restituisce null per stringhe vuote. */
function clean(value: string, { multiline = false } = {}): string | null {
  const trimmed = multiline
    ? value.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    : value.replace(/\s+/g, ' ').trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function validateDocumentDraft(draft: DocumentDraft): ValidationResult {
  const errors: DocumentFieldErrors = {};

  const title = clean(draft.title);
  if (!title) errors.title = 'required';
  else if (title.length > TITLE_MAX_LENGTH) errors.title = 'tooLong';

  if (!isDocumentTypeKey(draft.typeKey)) errors.typeKey = 'invalid';
  if (!draft.categoryId) errors.categoryId = 'required';

  const holderName = clean(draft.holderName);
  if (holderName && holderName.length > HOLDER_MAX_LENGTH) errors.holderName = 'tooLong';

  const notes = clean(draft.notes, { multiline: true });
  if (notes && notes.length > NOTES_MAX_LENGTH) errors.notes = 'tooLong';

  if (draft.issueDate !== null && !isValidISODate(draft.issueDate)) errors.issueDate = 'invalid';

  let expiryDate: ISODate | null = null;
  if (draft.hasExpiry) {
    if (draft.expiryDate === null) errors.expiryDate = 'required';
    else if (!isValidISODate(draft.expiryDate)) errors.expiryDate = 'invalid';
    else if (
      draft.issueDate !== null &&
      isValidISODate(draft.issueDate) &&
      compareISODate(draft.expiryDate, draft.issueDate) < 0
    ) {
      errors.expiryDate = 'beforeIssue';
    } else expiryDate = draft.expiryDate;
  }

  const reminderOffsets = draft.hasExpiry ? normalizeReminderOffsets(draft.reminderOffsets) : [];
  if (reminderOffsets.length !== new Set(draft.hasExpiry ? draft.reminderOffsets : []).size) {
    errors.reminderOffsets = 'invalid';
  } else if (reminderOffsets.length > MAX_REMINDERS) errors.reminderOffsets = 'tooMany';

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      title: title as string,
      typeKey: draft.typeKey,
      categoryId: draft.categoryId as string,
      holderName,
      issueDate: draft.issueDate,
      expiryDate,
      notes,
      reminderOffsets,
    },
  };
}
