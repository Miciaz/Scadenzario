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
