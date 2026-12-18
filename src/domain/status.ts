import { daysBetween } from './dates';
import type { DocumentStatus, ISODate } from './models';

export interface ExpiryInfo {
  status: DocumentStatus;
  /** Giorni alla scadenza (negativi se già scaduto); null se senza scadenza. */
  daysLeft: number | null;
}

/**
 * Stato di un documento rispetto alla data di oggi.
 * - Il giorno stesso della scadenza il documento è ancora valido ("scade oggi" → in scadenza).
 * - È scaduto dal giorno successivo.
 */
export function getExpiryInfo(
  expiryDate: ISODate | null,
  today: ISODate,
  thresholdDays: number,
): ExpiryInfo {
  if (!expiryDate) return { status: 'noExpiry', daysLeft: null };
  const daysLeft = daysBetween(today, expiryDate);
  if (daysLeft < 0) return { status: 'expired', daysLeft };
  if (daysLeft <= thresholdDays) return { status: 'expiring', daysLeft };
  return { status: 'valid', daysLeft };
}
