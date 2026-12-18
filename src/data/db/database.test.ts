import { createTestDatabase, type TestDatabase } from '../../../test/nodeSqlite';
import { SYSTEM_CATEGORIES } from '@/domain/categories';

import { configureConnection } from './client.shared';
import { getSchemaVersion, LATEST_SCHEMA_VERSION, migrate, type Migration } from './migrations';
import { seedSystemCategories } from './seed';

let db: TestDatabase;

beforeEach(async () => {
  db = createTestDatabase();
  await configureConnection(db);
});
afterEach(() => db.close());

const NOW = '2026-01-01T00:00:00.000Z';

async function insertDocument(id: string, overrides: Record<string, string | null> = {}) {
  const row = {
    id,
    title: 'Carta d’identità',
    type_key: 'id_card',
    category_id: 'cat_identity',
    expiry_date: '2030-05-12',
    ...overrides,
  };
  await db.runAsync(
    `INSERT INTO documents (id, title, type_key, category_id, expiry_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [row.id, row.title, row.type_key, row.category_id, row.expiry_date, NOW, NOW],
  );
}

describe('migrazioni', () => {
  it('portano un database vuoto all’ultima versione', async () => {
    expect(await getSchemaVersion(db)).toBe(0);
    const result = await migrate(db);
    expect(result).toEqual({ from: 0, to: LATEST_SCHEMA_VERSION });
    expect(await getSchemaVersion(db)).toBe(LATEST_SCHEMA_VERSION);
  });

  it('sono idempotenti', async () => {
    await migrate(db);
    const second = await migrate(db);
    expect(second.from).toBe(second.to);
  });

  it('creano tutte le tabelle previste', async () => {
    await migrate(db);
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    );
    expect(tables.map((t) => t.name)).toEqual([
      'attachments',
      'categories',
      'documents',
      'holders',
      'reminders',
      'scheduled_notifications',
      'settings',
    ]);
  });

  it('annullano tutto se una migrazione fallisce', async () => {
    const broken: Migration[] = [
      { version: 1, name: 'ok', up: (d) => d.execAsync('CREATE TABLE a (x INTEGER)') },
      {
        version: 2,
        name: 'broken',
        up: async (d) => {
          await d.execAsync('CREATE TABLE b (x INTEGER)');
          await d.execAsync('THIS IS NOT SQL');
        },
      },
    ];
    await expect(migrate(db, broken)).rejects.toMatchObject({ code: 'DB_MIGRATION_FAILED' });
    expect(await getSchemaVersion(db)).toBe(1);
    const b = await db.getFirstAsync("SELECT name FROM sqlite_master WHERE name = 'b'");
    expect(b).toBeNull();
  });

  it('rifiutano un database creato da una versione più recente', async () => {
    await db.execAsync('PRAGMA user_version = 999');
    await expect(migrate(db)).rejects.toMatchObject({ code: 'DB_MIGRATION_FAILED' });
  });
});

describe('seed delle categorie', () => {
  beforeEach(async () => {
    await migrate(db);
  });

  it('inserisce le categorie di sistema una sola volta', async () => {
    await seedSystemCategories(db);
    await seedSystemCategories(db);
    const rows = await db.getAllAsync<{ system_key: string }>(
      'SELECT system_key FROM categories ORDER BY sort_order',
    );
    expect(rows.map((r) => r.system_key)).toEqual(SYSTEM_CATEGORIES.map((c) => c.key));
  });
});

describe('vincoli dello schema', () => {
  beforeEach(async () => {
    await migrate(db);
    await seedSystemCategories(db);
  });

  it('eliminare un documento elimina promemoria, allegati e notifiche mappate', async () => {
    await insertDocument('doc1');
    await db.runAsync("INSERT INTO reminders (id, document_id, offset_days) VALUES ('r1', 'doc1', 30)");
    await db.runAsync(
      `INSERT INTO attachments (id, document_id, kind, stored_name, mime_type, size_bytes, created_at)
       VALUES ('a1', 'doc1', 'image', 'f1.jpg', 'image/jpeg', 10, ?)`,
      [NOW],
    );
    await db.runAsync(
      "INSERT INTO scheduled_notifications VALUES ('n1', 'doc1', 30, '2030-04-12T07:00:00.000Z')",
    );

    await db.runAsync("DELETE FROM documents WHERE id = 'doc1'");

    for (const table of ['reminders', 'attachments', 'scheduled_notifications']) {
      const row = await db.getFirstAsync<{ n: number }>(`SELECT count(*) AS n FROM ${table}`);
      expect([table, row?.n]).toEqual([table, 0]);
    }
  });

  it('non permette di eliminare una categoria in uso', async () => {
    await insertDocument('doc1');
    await expect(db.runAsync("DELETE FROM categories WHERE id = 'cat_identity'")).rejects.toThrow();
  });

  it('rifiuta date in formato non valido', async () => {
    await expect(insertDocument('bad', { expiry_date: '12/05/2030' })).rejects.toThrow();
  });

  it('accetta documenti senza scadenza', async () => {
    await insertDocument('noexp', { expiry_date: null });
    const row = await db.getFirstAsync<{ expiry_date: string | null }>(
      "SELECT expiry_date FROM documents WHERE id = 'noexp'",
    );
    expect(row?.expiry_date).toBeNull();
  });

  it('rifiuta titoli vuoti', async () => {
    await expect(insertDocument('empty', { title: '   ' })).rejects.toThrow();
  });

  it('rifiuta promemoria duplicati o fuori intervallo', async () => {
    await insertDocument('doc1');
    await db.runAsync("INSERT INTO reminders VALUES ('r1', 'doc1', 7)");
    await expect(db.runAsync("INSERT INTO reminders VALUES ('r2', 'doc1', 7)")).rejects.toThrow();
    await expect(db.runAsync("INSERT INTO reminders VALUES ('r3', 'doc1', -1)")).rejects.toThrow();
    await expect(db.runAsync("INSERT INTO reminders VALUES ('r4', 'doc1', 400)")).rejects.toThrow();
  });

  it('richiede unità e intervallo di ricorrenza insieme', async () => {
    await expect(
      db.runAsync(
        `INSERT INTO documents (id, title, type_key, category_id, recurrence_unit, created_at, updated_at)
         VALUES ('r', 'Bolletta', 'bill', 'cat_home', 'month', ?, ?)`,
        [NOW, NOW],
      ),
    ).rejects.toThrow();
  });
});
