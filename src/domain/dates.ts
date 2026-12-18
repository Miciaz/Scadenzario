import type { ISODate } from './models';

/**
 * Aritmetica sulle date di calendario 'YYYY-MM-DD'.
 *
 * Le differenze in giorni si calcolano sul "numero del giorno" in UTC, mai su istanti locali:
 * così il cambio dell'ora legale (giorni da 23 o 25 ore) e il fuso orario non spostano i conteggi.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

export interface CalendarDate {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  return [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

/** Restituisce null se la stringa non è una data di calendario reale (es. '2027-02-30'). */
export function parseISODate(value: string): CalendarDate | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2999) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function isValidISODate(value: unknown): value is ISODate {
  return typeof value === 'string' && parseISODate(value) !== null;
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

export function formatISODate({ year, month, day }: CalendarDate): ISODate {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/** Data di calendario locale di un istante (ciò che l'utente vede sul suo telefono). */
export function toISODate(date: Date): ISODate {
  return formatISODate({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() });
}

/** Mezzogiorno locale della data: un istante sicuro da passare ai selettori di data nativi. */
export function toLocalDate(value: ISODate): Date {
  const d = parseISODate(value);
  if (!d) throw new RangeError(`Data non valida: ${value}`);
  return new Date(d.year, d.month - 1, d.day, 12, 0, 0, 0);
}

function epochDay(value: ISODate): number {
  const d = parseISODate(value);
  if (!d) throw new RangeError(`Data non valida: ${value}`);
  return Date.UTC(d.year, d.month - 1, d.day) / MS_PER_DAY;
}

/** Giorni da `from` a `to`: positivo se `to` è nel futuro, 0 se coincidono. */
export function daysBetween(from: ISODate, to: ISODate): number {
  return epochDay(to) - epochDay(from);
}

export function addDays(value: ISODate, days: number): ISODate {
  const date = new Date((epochDay(value) + days) * MS_PER_DAY);
  return formatISODate({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  });
}

/**
 * Aggiunge mesi mantenendo il giorno quando possibile, altrimenti l'ultimo giorno del mese:
 * 31 gennaio + 1 mese = 28 (o 29) febbraio; 29 febbraio + 1 anno = 28 febbraio.
 */
export function addMonths(value: ISODate, months: number): ISODate {
  const d = parseISODate(value);
  if (!d) throw new RangeError(`Data non valida: ${value}`);
  const index = d.year * 12 + (d.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return formatISODate({ year, month, day: Math.min(d.day, daysInMonth(year, month)) });
}

export function addYears(value: ISODate, years: number): ISODate {
  return addMonths(value, years * 12);
}

/** Confronto per l'ordinamento: le stringhe ISO valide si ordinano già cronologicamente. */
export function compareISODate(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
