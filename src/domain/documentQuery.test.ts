import {
  DEFAULT_QUERY,
  countByStatus,
  matchesSearch,
  queryDocuments,
  upcomingDocuments,
} from './documentQuery';
import type { DocumentListItem } from './models';

const ctx = { today: '2026-12-18', thresholdDays: 30 };

function doc(id: string, title: string, expiryDate: string | null, extra: Partial<DocumentListItem> = {}): DocumentListItem {
  return {
    id,
    title,
    typeKey: 'custom',
    categoryId: 'cat_other',
    holderId: null,
    holderName: null,
    issueDate: null,
    expiryDate,
    recurrence: null,
    notes: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: `2026-01-${id.padStart(2, '0')}T00:00:00.000Z`,
    reminderOffsets: [],
    attachmentCount: 0,
    ...extra,
  };
}

const items = [
  doc('1', 'Passaporto', '2027-06-01', { categoryId: 'cat_identity', holderName: 'Giulia' }),
  doc('2', 'Assicurazione auto', '2026-12-25', { categoryId: 'cat_vehicles' }),
  doc('3', 'Garanzia lavatrice', null, { categoryId: 'cat_home' }),
  doc('4', 'Patente', '2026-11-30', { categoryId: 'cat_identity' }),
  doc('5', 'Bollo auto', '2026-12-18', { categoryId: 'cat_vehicles' }),
  doc('6', 'Carta d’identità vecchia', '2020-01-01', { categoryId: 'cat_identity' }),
];

const ids = (list: DocumentListItem[]) => list.map((d) => d.id);

describe('queryDocuments', () => {
  it('ordina per scadenza con i documenti senza scadenza in fondo', () => {
    expect(ids(queryDocuments(items, DEFAULT_QUERY, ctx))).toEqual(['6', '4', '5', '2', '1', '3']);
  });

  it('filtra per stato', () => {
    expect(ids(queryDocuments(items, { ...DEFAULT_QUERY, status: 'expired' }, ctx))).toEqual(['6', '4']);
    expect(ids(queryDocuments(items, { ...DEFAULT_QUERY, status: 'expiring' }, ctx))).toEqual(['5', '2']);
  });

  it('filtra per categoria e combina i filtri', () => {
    expect(
      ids(queryDocuments(items, { ...DEFAULT_QUERY, categoryId: 'cat_identity', status: 'expired' }, ctx)),
    ).toEqual(['6', '4']);
  });

  it('cerca ignorando maiuscole e accenti, anche nell’intestatario', () => {
    expect(ids(queryDocuments(items, { ...DEFAULT_QUERY, search: 'AUTO' }, ctx))).toEqual(['5', '2']);
    expect(ids(queryDocuments(items, { ...DEFAULT_QUERY, search: 'identita' }, ctx))).toEqual(['6']);
    expect(ids(queryDocuments(items, { ...DEFAULT_QUERY, search: 'giulia pass' }, ctx))).toEqual(['1']);
    expect(queryDocuments(items, { ...DEFAULT_QUERY, search: 'zzz' }, ctx)).toEqual([]);
  });

  it('ordina per titolo e per modifica più recente', () => {
    expect(ids(queryDocuments(items, { ...DEFAULT_QUERY, sort: 'title' }, ctx))).toEqual([
      '2', '5', '6', '3', '1', '4',
    ]);
    expect(ids(queryDocuments(items, { ...DEFAULT_QUERY, sort: 'recent' }, ctx))).toEqual([
      '6', '5', '4', '3', '2', '1',
    ]);
  });

  it('non modifica l’elenco di partenza', () => {
    const copy = [...items];
    queryDocuments(items, { ...DEFAULT_QUERY, sort: 'title' }, ctx);
    expect(items).toEqual(copy);
  });
});

it('matchesSearch con testo vuoto accetta tutto', () => {
  expect(matchesSearch({ title: 'X', holderName: null }, '   ')).toBe(true);
});

it('countByStatus', () => {
  expect(countByStatus(items, ctx)).toEqual({ total: 6, expired: 2, expiring: 2 });
});

describe('upcomingDocuments', () => {
  it('esclude i documenti senza scadenza e gli scaduti da oltre un anno', () => {
    expect(ids(upcomingDocuments(items, ctx, { limit: 10 }))).toEqual(['4', '5', '2', '1']);
  });

  it('rispetta il limite', () => {
    expect(ids(upcomingDocuments(items, ctx, { limit: 2 }))).toEqual(['4', '5']);
  });
});
