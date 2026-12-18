import { createTestDatabase } from '../../test/nodeSqlite';
import { configureConnection } from '@/data/db/client.shared';
import { LATEST_SCHEMA_VERSION } from '@/data/db/migrations';

import { bootstrapApp } from './bootstrap';

const deps = {
  newId: () => Math.random().toString(36).slice(2),
  storage: {
    available: false,
    importFile: jest.fn(),
    remove: jest.fn(),
    discardTemporary: jest.fn(),
    listStoredNames: jest.fn(async () => []),
    uriFor: () => '',
  },
};

describe('bootstrapApp', () => {
  beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('prepara database, categorie e impostazioni', async () => {
    const db = createTestDatabase();
    const services = await bootstrapApp(async () => {
      await configureConnection(db);
      return db;
    }, deps);

    const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(version?.user_version).toBe(LATEST_SCHEMA_VERSION);
    const categories = await db.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM categories');
    expect(categories?.n).toBeGreaterThan(0);
    expect((await services.settings.getAll()).onboardingCompleted).toBe(false);
    expect(await services.documents.list()).toEqual([]);
    expect(await services.documents.listCategories()).toHaveLength(8);
    db.close();
  });

  it('propaga l’errore di apertura', async () => {
    await expect(
      bootstrapApp(async () => {
        throw new Error('locked');
      }, deps),
    ).rejects.toThrow('locked');
  });
});
