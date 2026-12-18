import { createMemoryStorage } from '../../../test/memoryStorage';
import { createTestDatabase, type TestDatabase } from '../../../test/nodeSqlite';

import { configureConnection } from '@/data/db/client.shared';
import { migrate } from '@/data/db/migrations';
import { seedSystemCategories } from '@/data/db/seed';
import { createCategoryRepository } from '@/data/repositories/CategoryRepository';
import { createDocumentRepository } from '@/data/repositories/DocumentRepository';
import type { DocumentInput } from '@/domain/validation';

import { createDocumentService, type DocumentService, type PendingAttachment } from './DocumentService';

const input: DocumentInput = {
  title: 'Assicurazione auto',
  typeKey: 'car_insurance',
  categoryId: 'cat_vehicles',
  holderName: null,
  issueDate: null,
  expiryDate: '2027-03-01',
  notes: null,
  reminderOffsets: [30, 7],
};

let db: TestDatabase;
let storage: ReturnType<typeof createMemoryStorage>;
let service: DocumentService;
let seq = 0;

function pick(name: string, mimeType: string, size = 1000): PendingAttachment {
  const uri = `file:///cache/${name}`;
  storage.cache.set(uri, size);
  return { key: name, uri, name, mimeType, sizeBytes: size };
}

beforeEach(async () => {
  db = createTestDatabase();
  await configureConnection(db);
  await migrate(db);
  await seedSystemCategories(db);
  storage = createMemoryStorage();
  seq = 0;
  const newId = () => `id${++seq}`;
  service = createDocumentService({
    documents: createDocumentRepository(db, { newId, now: () => new Date() }),
    categories: createCategoryRepository(db),
    storage,
    newId,
  });
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(() => {
  db.close();
  jest.restoreAllMocks();
});

describe('DocumentService', () => {
  it('crea un documento e sposta gli allegati nella cartella privata', async () => {
    const { document, failedAttachments } = await service.create(input, [
      pick('polizza.pdf', 'application/pdf'),
      pick('foto.jpg', 'image/jpeg', 2000),
    ]);
    expect(failedAttachments).toBe(0);
    expect(document.attachments).toHaveLength(2);
    expect(document.attachments.map((a) => a.kind).sort()).toEqual(['image', 'pdf']);
    expect(document.attachmentCount).toBe(2);
    expect(storage.cache.size).toBe(0);
    expect([...storage.files.keys()].sort()).toEqual(
      document.attachments.map((a) => a.storedName).sort(),
    );
    // Il nome originale resta solo nel database cifrato, non nel nome del file.
    expect([...storage.files.keys()].some((n) => n.includes('polizza'))).toBe(false);
    expect(service.attachmentUri(document.attachments[0]!)).toMatch(/^file:\/\/\/private\//);
  });

  it('salva il documento anche se un allegato fallisce, senza lasciare file', async () => {
    storage.failNext = true;
    const { document, failedAttachments } = await service.create(input, [
      pick('a.pdf', 'application/pdf'),
      pick('b.zip', 'application/zip'),
      pick('c.jpg', 'image/jpeg'),
    ]);
    expect(failedAttachments).toBe(2);
    expect(document.attachments).toHaveLength(1);
    expect(storage.files.size).toBe(1);
    expect(storage.cache.size).toBe(0);
  });

  it('rifiuta allegati troppo grandi', async () => {
    const { failedAttachments } = await service.create(input, [
      pick('big.pdf', 'application/pdf', 21 * 1024 * 1024),
    ]);
    expect(failedAttachments).toBe(1);
    expect(storage.files.size).toBe(0);
  });

  it('limita il numero di allegati per documento', async () => {
    const many = Array.from({ length: 11 }, (_, i) => pick(`f${i}.jpg`, 'image/jpeg'));
    await expect(service.create(input, many)).rejects.toMatchObject({ code: 'VALIDATION' });
    expect(await service.count()).toBe(0);
  });

  it('in modifica aggiunge e rimuove allegati', async () => {
    const { document } = await service.create(input, [pick('a.pdf', 'application/pdf')]);
    const old = document.attachments[0]!;
    const { document: updated } = await service.update(document.id, { ...input, title: 'Polizza' }, {
      add: [pick('b.jpg', 'image/jpeg')],
      removeIds: [old.id],
    });
    expect(updated.title).toBe('Polizza');
    expect(updated.attachments).toHaveLength(1);
    expect(updated.attachments[0]?.kind).toBe('image');
    expect(storage.files.has(old.storedName)).toBe(false);
    expect(storage.files.size).toBe(1);
  });

  it('elimina definitivamente documento e file', async () => {
    const { document } = await service.create(input, [
      pick('a.pdf', 'application/pdf'),
      pick('b.jpg', 'image/jpeg'),
    ]);
    await service.remove(document.id);
    expect(await service.get(document.id)).toBeNull();
    expect(storage.files.size).toBe(0);
    const left = await db.getFirstAsync<{ n: number }>(
      'SELECT (SELECT count(*) FROM reminders) + (SELECT count(*) FROM attachments) AS n',
    );
    expect(left?.n).toBe(0);
  });

  it('pulisce i file orfani e scarta le copie temporanee', async () => {
    const { document } = await service.create(input, [pick('a.pdf', 'application/pdf')]);
    storage.files.set('orfano.jpg', 10);
    expect(await service.cleanupOrphanFiles()).toBe(1);
    expect([...storage.files.keys()]).toEqual([document.attachments[0]?.storedName]);

    const pending = [pick('x.jpg', 'image/jpeg')];
    await service.discardPending(pending);
    expect(storage.cache.size).toBe(0);
  });

  it('segnala la modifica di un documento inesistente', async () => {
    await expect(service.update('nope', input)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
