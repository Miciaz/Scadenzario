import { createTestDatabase, type TestDatabase } from '../../../test/nodeSqlite';

import type { DocumentInput } from '@/domain/validation';

import { configureConnection } from '../db/client.shared';
import { migrate } from '../db/migrations';
import { seedSystemCategories } from '../db/seed';
import { createCategoryRepository } from './CategoryRepository';
import { createDocumentRepository, type DocumentRepository } from './DocumentRepository';

let db: TestDatabase;
let repo: DocumentRepository;
let clock: number;
let seq: number;

const input: DocumentInput = {
  title: 'Passaporto',
  typeKey: 'passport',
  categoryId: 'cat_identity',
  holderName: 'Giulia',
  issueDate: '2020-05-01',
  expiryDate: '2030-05-01',
  notes: 'Rinnovo in questura',
  reminderOffsets: [30, 120, 60],
};

const pdf = (storedName: string) => ({
  kind: 'pdf' as const,
  storedName,
  originalName: 'scan.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 1234,
  encrypted: false,
});

const count = async (table: string) =>
  (await db.getFirstAsync<{ n: number }>(`SELECT count(*) AS n FROM ${table}`))?.n;

beforeEach(async () => {
  db = createTestDatabase();
  await configureConnection(db);
  await migrate(db);
  await seedSystemCategories(db);
  clock = Date.UTC(2026, 11, 18, 10);
  seq = 0;
  repo = createDocumentRepository(db, {
    newId: () => `id-${++seq}`,
    now: () => new Date((clock += 1000)),
  });
});
afterEach(() => db.close());

describe('DocumentRepository', () => {
  it('crea e rilegge un documento con promemoria e intestatario', async () => {
    const created = await repo.create(input);
    expect(created).toMatchObject({
      title: 'Passaporto',
      typeKey: 'passport',
      categoryId: 'cat_identity',
      holderName: 'Giulia',
      issueDate: '2020-05-01',
      expiryDate: '2030-05-01',
      notes: 'Rinnovo in questura',
      reminderOffsets: [120, 60, 30],
      attachmentCount: 0,
      attachments: [],
      recurrence: null,
    });
    expect(created.createdAt).toBe(created.updatedAt);
    expect(await repo.get(created.id)).toEqual(created);
    expect(await repo.count()).toBe(1);
  });

  it('non salva promemoria per documenti senza scadenza', async () => {
    const created = await repo.create({ ...input, expiryDate: null });
    expect(created.reminderOffsets).toEqual([]);
    expect(await count('reminders')).toBe(0);
  });

  it('riusa l’intestatario ignorando le maiuscole', async () => {
    await repo.create(input);
    await repo.create({ ...input, title: 'Patente', holderName: 'GIULIA' });
    expect(await count('holders')).toBe(1);
    expect(await repo.listHolderNames()).toEqual(['Giulia']);
  });

  it('aggiorna i dati sostituendo i promemoria', async () => {
    const created = await repo.create(input);
    const updated = await repo.update(created.id, {
      ...input,
      title: 'Passaporto Giulia',
      expiryDate: '2031-01-31',
      holderName: null,
      reminderOffsets: [7],
    });
    expect(updated).toMatchObject({
      title: 'Passaporto Giulia',
      expiryDate: '2031-01-31',
      holderId: null,
      holderName: null,
      reminderOffsets: [7],
    });
    expect(updated.updatedAt > created.updatedAt).toBe(true);
    expect(updated.createdAt).toBe(created.createdAt);
    expect(await count('reminders')).toBe(1);
    // L'intestatario non più usato viene rimosso.
    expect(await count('holders')).toBe(0);
  });

  it('elimina documento, promemoria, allegati e notifiche pianificate', async () => {
    const created = await repo.create(input);
    await repo.addAttachment(created.id, pdf('a.pdf'));
    await repo.addAttachment(created.id, { ...pdf('b.jpg'), kind: 'image', mimeType: 'image/jpeg' });
    await db.runAsync(
      "INSERT INTO scheduled_notifications (notification_id, document_id, offset_days, fire_at) VALUES ('n1', ?, 30, '2030-04-01T09:00')",
      [created.id],
    );
    const other = await repo.create({ ...input, title: 'Altro', holderName: null });

    const { storedNames } = await repo.remove(created.id);
    expect(storedNames.sort()).toEqual(['a.pdf', 'b.jpg']);
    expect(await repo.get(created.id)).toBeNull();
    expect(await count('reminders')).toBe(3); // solo quelli dell'altro documento
    expect(await count('attachments')).toBe(0);
    expect(await count('scheduled_notifications')).toBe(0);
    expect(await count('holders')).toBe(0);
    expect((await repo.list()).map((d) => d.id)).toEqual([other.id]);
  });

  it('segnala documenti inesistenti', async () => {
    await expect(repo.remove('nope')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(repo.update('nope', input)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await repo.get('nope')).toBeNull();
  });

  it('rifiuta categorie inesistenti senza scrivere nulla', async () => {
    await expect(repo.create({ ...input, categoryId: 'cat_missing' })).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    expect(await count('documents')).toBe(0);
    expect(await count('holders')).toBe(0);
  });

  it('annulla tutto se un passaggio della transazione fallisce', async () => {
    const created = await repo.create(input);
    // Il nuovo intestatario viene inserito, poi l'UPDATE viola il vincolo CHECK sul titolo vuoto.
    await expect(
      repo.update(created.id, { ...input, title: '   ', holderName: 'Marco', reminderOffsets: [7] }),
    ).rejects.toThrow();
    const after = await repo.get(created.id);
    expect(after?.title).toBe('Passaporto');
    expect(after?.reminderOffsets).toEqual([120, 60, 30]);
    expect(await repo.listHolderNames()).toEqual(['Giulia']);
  });

  it('gestisce gli allegati', async () => {
    const created = await repo.create(input);
    const a = await repo.addAttachment(created.id, pdf('x.pdf'));
    expect(a).toMatchObject({ documentId: created.id, storedName: 'x.pdf', encrypted: false });
    expect((await repo.get(created.id))?.attachments).toEqual([a]);
    expect((await repo.list())[0]?.attachmentCount).toBe(1);
    expect(await repo.listStoredNames()).toEqual(['x.pdf']);
    expect(await repo.removeAttachment(a.id)).toBe('x.pdf');
    expect(await repo.removeAttachment(a.id)).toBeNull();
  });

  it('elenca per scadenza con i documenti senza scadenza in fondo', async () => {
    await repo.create({ ...input, title: 'C', expiryDate: null });
    await repo.create({ ...input, title: 'B', expiryDate: '2027-01-01' });
    await repo.create({ ...input, title: 'A', expiryDate: '2026-12-31' });
    expect((await repo.list()).map((d) => d.title)).toEqual(['A', 'B', 'C']);
  });
});

describe('CategoryRepository', () => {
  it('elenca le categorie di sistema in ordine', async () => {
    const categories = await createCategoryRepository(db).list();
    expect(categories.map((c) => c.systemKey)).toEqual([
      'identity', 'vehicles', 'home', 'finance', 'health', 'work', 'subscriptions', 'other',
    ]);
    expect(categories.every((c) => c.isSystem)).toBe(true);
  });
});
