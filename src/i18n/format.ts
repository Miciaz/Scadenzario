import { format } from 'date-fns';
import { enGB, it as itLocale } from 'date-fns/locale';

import type { Language } from './language';

const locales = { it: itLocale, en: enGB } as const;

function localeFor(language: string) {
  return locales[(language as Language) in locales ? (language as Language) : 'it'];
}

/** "giovedì 18 dicembre" / "Thursday 18 December". */
export function formatLongDate(date: Date, language: string): string {
  return format(date, 'EEEE d MMMM', { locale: localeFor(language) });
}

/** "12 mar 2027" / "12 Mar 2027": per elenchi e righe compatte. */
export function formatShortDate(date: Date, language: string): string {
  return format(date, 'd MMM yyyy', { locale: localeFor(language) });
}

/** "12 marzo 2027" / "12 March 2027": per il dettaglio. */
export function formatFullDate(date: Date, language: string): string {
  return format(date, 'd MMMM yyyy', { locale: localeFor(language) });
}
