import { detectLanguage } from '../i18n/language';
import { en } from './locales/en';
import { it as itLocale } from './locales/it';

function keysOf(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keysOf(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

function placeholders(text: string): string[] {
  return [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1] ?? '').sort();
}

describe('traduzioni', () => {
  it('italiano e inglese hanno le stesse chiavi', () => {
    expect(keysOf(en).sort()).toEqual(keysOf(itLocale).sort());
  });

  it('nessun testo è vuoto', () => {
    for (const dict of [itLocale, en]) {
      for (const key of keysOf(dict)) {
        const value = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], dict);
        expect(typeof value === 'string' && value.trim().length > 0).toBe(true);
      }
    }
  });

  it('i segnaposto {{…}} coincidono tra le lingue', () => {
    for (const key of keysOf(itLocale)) {
      const get = (d: object) =>
        key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], d) as string;
      expect([key, placeholders(get(en))]).toEqual([key, placeholders(get(itLocale))]);
    }
  });
});

describe('detectLanguage', () => {
  it('usa la prima lingua supportata', () => {
    expect(detectLanguage(['de', 'en', 'it'])).toBe('en');
  });
  it('ignora maiuscole e valori nulli', () => {
    expect(detectLanguage([null, 'IT'])).toBe('it');
  });
  it('ricade sull’italiano', () => {
    expect(detectLanguage(['fr'])).toBe('it');
    expect(detectLanguage([])).toBe('it');
  });
});
