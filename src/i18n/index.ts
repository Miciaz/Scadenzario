import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { en } from './locales/en';
import { it } from './locales/it';
import { DEFAULT_LANGUAGE, detectLanguage } from './language';

export * from './language';

export const resources = {
  it: { translation: it },
  en: { translation: en },
} as const;

function deviceLanguages(): string[] {
  try {
    return getLocales().map((l) => l.languageCode ?? '');
  } catch {
    return [];
  }
}

if (!i18n.isInitialized) {
  // i18n.use è il metodo dell'istanza i18next (non l'hook React `use`).
  // eslint-disable-next-line import/no-named-as-default-member
  void i18n.use(initReactI18next).init({
    resources,
    lng: detectLanguage(deviceLanguages()),
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: { escapeValue: false },
    returnNull: false,
    initAsync: false,
  });
}

export default i18n;
