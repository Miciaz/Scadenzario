import { formatLongDate } from './format';

describe('formatLongDate', () => {
  const date = new Date(2026, 11, 18, 10, 0);

  it('formatta in italiano', () => {
    expect(formatLongDate(date, 'it')).toBe('venerdì 18 dicembre');
  });

  it('formatta in inglese', () => {
    expect(formatLongDate(date, 'en')).toBe('Friday 18 December');
  });

  it('ricade sull’italiano per lingue non supportate', () => {
    expect(formatLongDate(date, 'fr')).toBe('venerdì 18 dicembre');
  });

  it('gestisce il 29 febbraio', () => {
    expect(formatLongDate(new Date(2028, 1, 29), 'it')).toBe('martedì 29 febbraio');
  });
});
