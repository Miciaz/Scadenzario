import type { TFunction } from 'i18next';

import { toLocalDate } from '@/domain/dates';
import { getDocumentType } from '@/domain/documentTypes';
import type { Category, DocumentTypeKey, ISODate } from '@/domain/models';
import type { ExpiryInfo } from '@/domain/status';
import type { IconName } from '@/components/ui';
import { formatShortDate } from '@/i18n/format';

const DAYS_PER_MONTH = 30.4375;
const DAYS_PER_YEAR = 365.25;

/**
 * Testo breve dello stato: "Scade oggi", "Tra 12 giorni", "Tra 3 mesi", "Scaduto da 2 anni"…
 * Sotto i 60 giorni si contano i giorni, poi i mesi, oltre i due anni gli anni.
 */
export function expiryLabel(t: TFunction, { status, daysLeft }: ExpiryInfo): string {
  if (daysLeft === null) return t('status.noExpiry');
  if (daysLeft === 0) return t('expiry.today');
  if (daysLeft === 1) return t('expiry.tomorrow');
  if (daysLeft === -1) return t('expiry.yesterday');
  const abs = Math.abs(daysLeft);
  const future = status !== 'expired';
  if (abs < 60) return future ? t('expiry.inDays', { count: abs }) : t('expiry.daysAgo', { count: abs });
  if (abs < 730) {
    const count = Math.round(abs / DAYS_PER_MONTH);
    return future ? t('expiry.inMonths', { count }) : t('expiry.monthsAgo', { count });
  }
  const count = Math.round(abs / DAYS_PER_YEAR);
  return future ? t('expiry.inYears', { count }) : t('expiry.yearsAgo', { count });
}

/** "Scade il 12 mar 2027" / "Scaduto il …" / "Senza scadenza". */
export function expiryDateLabel(t: TFunction, expiryDate: ISODate | null, expired: boolean, language: string): string {
  if (!expiryDate) return t('documents.noExpiryMeta');
  const date = formatShortDate(toLocalDate(expiryDate), language);
  return expired ? t('documents.expiredOn', { date }) : t('documents.expiresOn', { date });
}

export function categoryLabel(t: TFunction, category: Category | undefined): string {
  if (!category) return t('categories.other');
  return category.systemKey ? t(`categories.${category.systemKey}`) : (category.name ?? '');
}

export function documentTypeLabel(t: TFunction, key: DocumentTypeKey): string {
  return t(`documentTypes.${getDocumentType(key).key}`);
}

export function documentTypeIcon(key: DocumentTypeKey): IconName {
  return getDocumentType(key).icon as IconName;
}

export function reminderLabel(t: TFunction, offset: number): string {
  return offset === 0 ? t('reminders.sameDay') : t('reminders.daysBefore', { count: offset });
}
