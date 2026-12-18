export const SUPPORTED_LANGUAGES = ['it', 'en'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'it';

/** Sceglie la prima lingua di sistema supportata; altrimenti l'italiano. */
export function detectLanguage(deviceLanguages: readonly (string | null | undefined)[]): Language {
  for (const code of deviceLanguages) {
    const match = SUPPORTED_LANGUAGES.find((l) => l === code?.toLowerCase());
    if (match) return match;
  }
  return DEFAULT_LANGUAGE;
}
