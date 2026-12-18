import { compareISODate } from './dates';
import type { DocumentListItem, DocumentStatus, ISODate } from './models';
import { getExpiryInfo } from './status';

export type StatusFilter = 'all' | 'expiring' | 'expired';
export type SortOrder = 'expiry' | 'title' | 'recent';

export interface DocumentQuery {
  search: string;
  status: StatusFilter;
  /** null = tutte le categorie. */
  categoryId: string | null;
  sort: SortOrder;
}

export const DEFAULT_QUERY: DocumentQuery = { search: '', status: 'all', categoryId: null, sort: 'expiry' };

export interface QueryContext {
  today: ISODate;
  thresholdDays: number;
}

/** Minuscole e senza accenti: "Pàtente" trova "patente". */
export function normalizeForSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Ogni parola cercata deve comparire nel titolo o nell'intestatario. */
export function matchesSearch(item: Pick<DocumentListItem, 'title' | 'holderName'>, search: string): boolean {
  const terms = normalizeForSearch(search).split(' ').filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = normalizeForSearch(`${item.title} ${item.holderName ?? ''}`);
  return terms.every((term) => haystack.includes(term));
}

function matchesStatus(status: DocumentStatus, filter: StatusFilter): boolean {
  return filter === 'all' || status === filter;
}

const collator = new Intl.Collator('it', { sensitivity: 'base', numeric: true });

/**
 * Ordine per scadenza: prima le date più vicine (gli scaduti, che sono nel passato, in cima),
 * i documenti senza scadenza in fondo. A parità si ordina per titolo.
 */
export function compareByExpiry(a: DocumentListItem, b: DocumentListItem): number {
  if (a.expiryDate && b.expiryDate) {
    return compareISODate(a.expiryDate, b.expiryDate) || collator.compare(a.title, b.title);
  }
  if (a.expiryDate) return -1;
  if (b.expiryDate) return 1;
  return collator.compare(a.title, b.title);
}

const comparators: Record<SortOrder, (a: DocumentListItem, b: DocumentListItem) => number> = {
  expiry: compareByExpiry,
  title: (a, b) => collator.compare(a.title, b.title) || compareByExpiry(a, b),
  recent: (a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0),
};

export function queryDocuments(
  items: readonly DocumentListItem[],
  query: DocumentQuery,
  { today, thresholdDays }: QueryContext,
): DocumentListItem[] {
  return items
    .filter(
      (item) =>
        (query.categoryId === null || item.categoryId === query.categoryId) &&
        matchesStatus(getExpiryInfo(item.expiryDate, today, thresholdDays).status, query.status) &&
        matchesSearch(item, query.search),
    )
    .sort(comparators[query.sort]);
}

export interface DocumentCounts {
  total: number;
  expired: number;
  expiring: number;
}

export function countByStatus(items: readonly DocumentListItem[], { today, thresholdDays }: QueryContext): DocumentCounts {
  const counts: DocumentCounts = { total: items.length, expired: 0, expiring: 0 };
  for (const item of items) {
    const { status } = getExpiryInfo(item.expiryDate, today, thresholdDays);
    if (status === 'expired') counts.expired += 1;
    else if (status === 'expiring') counts.expiring += 1;
  }
  return counts;
}

/**
 * Scadenze da mostrare in Home: scaduti e documenti con scadenza, dal più urgente.
 * Gli scaduti da più di `expiredWindowDays` giorni non vengono riproposti in Home.
 */
export function upcomingDocuments(
  items: readonly DocumentListItem[],
  { today, thresholdDays }: QueryContext,
  { limit, expiredWindowDays = 365 }: { limit: number; expiredWindowDays?: number },
): DocumentListItem[] {
  return items
    .filter((item) => {
      const { daysLeft } = getExpiryInfo(item.expiryDate, today, thresholdDays);
      return daysLeft !== null && daysLeft >= -expiredWindowDays;
    })
    .sort(compareByExpiry)
    .slice(0, limit);
}
