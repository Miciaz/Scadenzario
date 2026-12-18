import type { DocumentTypeKey, SystemCategoryKey } from './models';

export interface DocumentTypeDefinition {
  key: DocumentTypeKey;
  /** Categoria proposta quando l'utente sceglie questo tipo (può cambiarla). */
  category: SystemCategoryKey;
  /** Nome di un'icona Feather (@expo/vector-icons). */
  icon: string;
  /**
   * Promemoria proposti, in giorni prima della scadenza.
   * null = si usano quelli predefiniti delle impostazioni.
   */
  reminderOffsets: readonly number[] | null;
}

/**
 * Tipi di documento con le relative preimpostazioni.
 * Per i documenti che richiedono tempo per il rinnovo (passaporto, carta d'identità)
 * il primo promemoria arriva prima.
 */
export const DOCUMENT_TYPES: readonly DocumentTypeDefinition[] = [
  { key: 'id_card', category: 'identity', icon: 'user', reminderOffsets: [90, 30, 7] },
  { key: 'driving_license', category: 'identity', icon: 'credit-card', reminderOffsets: [90, 30, 7] },
  { key: 'passport', category: 'identity', icon: 'globe', reminderOffsets: [120, 60, 30] },
  { key: 'health_card', category: 'health', icon: 'heart', reminderOffsets: [30, 7] },
  { key: 'car_insurance', category: 'vehicles', icon: 'shield', reminderOffsets: [30, 15, 7, 1] },
  { key: 'car_inspection', category: 'vehicles', icon: 'tool', reminderOffsets: [30, 7, 1] },
  { key: 'car_tax', category: 'vehicles', icon: 'truck', reminderOffsets: [30, 7, 1] },
  { key: 'bill', category: 'home', icon: 'zap', reminderOffsets: [7, 1, 0] },
  { key: 'subscription', category: 'subscriptions', icon: 'repeat', reminderOffsets: [7, 1] },
  { key: 'warranty', category: 'home', icon: 'package', reminderOffsets: [30, 7] },
  { key: 'custom', category: 'other', icon: 'file-text', reminderOffsets: null },
];

const byKey = new Map(DOCUMENT_TYPES.map((t) => [t.key, t]));

export function isDocumentTypeKey(value: unknown): value is DocumentTypeKey {
  return typeof value === 'string' && byKey.has(value as DocumentTypeKey);
}

/** Definizione di un tipo; per valori sconosciuti (dati futuri o corrotti) ricade su 'custom'. */
export function getDocumentType(key: string): DocumentTypeDefinition {
  return byKey.get(key as DocumentTypeKey) ?? (byKey.get('custom') as DocumentTypeDefinition);
}

/** Offset proposti per un tipo, ordinati dal più lontano al giorno della scadenza. */
export function suggestedReminderOffsets(key: DocumentTypeKey, defaults: readonly number[]): number[] {
  return normalizeReminderOffsets(getDocumentType(key).reminderOffsets ?? defaults);
}

/** Opzioni di promemoria offerte nel modulo (giorni prima della scadenza). */
export const REMINDER_OFFSET_OPTIONS: readonly number[] = [120, 90, 60, 30, 15, 7, 1, 0];

/** Senza duplicati, interi tra 0 e 365, in ordine decrescente. */
export function normalizeReminderOffsets(offsets: readonly number[]): number[] {
  return [...new Set(offsets)]
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 365)
    .sort((a, b) => b - a);
}
