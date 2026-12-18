import {
  addDays,
  addMonths,
  addYears,
  compareISODate,
  daysBetween,
  daysInMonth,
  isLeapYear,
  isValidISODate,
  parseISODate,
  toISODate,
  toLocalDate,
} from './dates';

describe('parseISODate / isValidISODate', () => {
  it.each(['2027-01-01', '2028-02-29', '2000-02-29', '2026-12-31'])('accetta %s', (v) => {
    expect(isValidISODate(v)).toBe(true);
  });

  it.each([
    '2027-02-29', // non bisestile
    '1900-02-29', // secolare non bisestile
    '2026-04-31',
    '2026-13-01',
    '2026-00-10',
    '2026-01-00',
    '2026-1-01',
    '26-01-01',
    '2026-01-01T00:00:00Z',
    '',
    'abc',
  ])('rifiuta %s', (v) => {
    expect(isValidISODate(v)).toBe(false);
  });

  it('rifiuta valori non stringa', () => {
    expect(isValidISODate(null)).toBe(false);
    expect(isValidISODate(20270101)).toBe(false);
  });

  it('scompone la data', () => {
    expect(parseISODate('2027-03-09')).toEqual({ year: 2027, month: 3, day: 9 });
  });
});

describe('anni bisestili', () => {
  it.each([
    [2024, true],
    [2028, true],
    [2000, true],
    [2100, false],
    [1900, false],
    [2027, false],
  ])('%i bisestile: %s', (year, expected) => {
    expect(isLeapYear(year)).toBe(expected);
    expect(daysInMonth(year, 2)).toBe(expected ? 29 : 28);
  });
});

describe('daysBetween', () => {
  it.each([
    ['2026-12-18', '2026-12-18', 0],
    ['2026-12-18', '2026-12-19', 1],
    ['2026-12-19', '2026-12-18', -1],
    ['2026-12-31', '2027-01-01', 1], // cambio anno
    ['2027-01-31', '2027-02-01', 1], // cambio mese
    ['2028-02-28', '2028-03-01', 2], // bisestile
    ['2027-02-28', '2027-03-01', 1],
    ['2026-03-28', '2026-03-30', 2], // ora legale in Europa (29 marzo)
    ['2026-10-24', '2026-10-26', 2], // ora solare (25 ottobre)
    ['2026-01-01', '2027-01-01', 365],
    ['2028-01-01', '2029-01-01', 366],
  ])('%s → %s = %i', (from, to, expected) => {
    expect(daysBetween(from, to)).toBe(expected);
  });

  it('lancia un errore per date non valide', () => {
    expect(() => daysBetween('2027-02-30', '2027-03-01')).toThrow(RangeError);
  });
});

describe('addDays / addMonths / addYears', () => {
  it('attraversa mesi e anni', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(addDays('2026-12-18', -30)).toBe('2026-11-18');
  });

  it('limita il giorno alla fine del mese', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
    expect(addMonths('2027-03-31', -1)).toBe('2027-02-28');
  });

  it('29 febbraio + 1 anno = 28 febbraio; + 4 anni = 29 febbraio', () => {
    expect(addYears('2028-02-29', 1)).toBe('2029-02-28');
    expect(addYears('2028-02-29', 4)).toBe('2032-02-29');
    expect(addYears('2026-12-18', 10)).toBe('2036-12-18');
  });
});

describe('conversioni con Date locale', () => {
  it('toISODate usa la data locale, non UTC', () => {
    // 23:30 locali del 31 dicembre: in UTC potrebbe già essere il 1° gennaio (o il 30), ma non per l'utente.
    expect(toISODate(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
    expect(toISODate(new Date(2027, 0, 1, 0, 15))).toBe('2027-01-01');
  });

  it('toLocalDate e toISODate sono inverse', () => {
    for (const v of ['2026-03-29', '2026-10-25', '2028-02-29', '2027-01-01']) {
      expect(toISODate(toLocalDate(v))).toBe(v);
    }
  });
});

it('compareISODate ordina cronologicamente', () => {
  expect(['2027-01-02', '2026-12-31', '2027-01-01'].sort(compareISODate)).toEqual([
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
  ]);
});
