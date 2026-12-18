import { createTestDatabase, type TestDatabase } from '../../../test/nodeSqlite';

import { configureConnection } from '../db/client.shared';
import { migrate } from '../db/migrations';
import { createSettingsRepository, DEFAULT_SETTINGS } from './SettingsRepository';

let db: TestDatabase;

beforeEach(async () => {
  db = createTestDatabase();
  await configureConnection(db);
  await migrate(db);
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  db.close();
  jest.restoreAllMocks();
});

describe('SettingsRepository', () => {
  it('restituisce i valori predefiniti su un database nuovo', async () => {
    const repo = createSettingsRepository(db);
    expect(await repo.getAll()).toEqual(DEFAULT_SETTINGS);
  });

  it('salva e rilegge i valori', async () => {
    const repo = createSettingsRepository(db);
    await repo.set('onboardingCompleted', true);
    await repo.set('displayName', 'Giulia');
    await repo.set('defaultReminderOffsets', [15, 1]);
    await repo.set('displayName', 'Giulia R.');

    const settings = await repo.getAll();
    expect(settings.onboardingCompleted).toBe(true);
    expect(settings.displayName).toBe('Giulia R.');
    expect(settings.defaultReminderOffsets).toEqual([15, 1]);
  });

  it('rifiuta valori non validi in scrittura', async () => {
    const repo = createSettingsRepository(db);
    await expect(repo.set('reminderTime', '25:00')).rejects.toThrow();
    await expect(repo.set('defaultReminderOffsets', [-3])).rejects.toThrow();
  });

  it('ignora valori corrotti o chiavi sconosciute in lettura', async () => {
    await db.runAsync("INSERT INTO settings VALUES ('themePreference', '\"purple\"')");
    await db.runAsync("INSERT INTO settings VALUES ('reminderTime', 'not json')");
    await db.runAsync("INSERT INTO settings VALUES ('unknownKey', 'true')");

    const settings = await createSettingsRepository(db).getAll();
    expect(settings.themePreference).toBe(DEFAULT_SETTINGS.themePreference);
    expect(settings.reminderTime).toBe(DEFAULT_SETTINGS.reminderTime);
    expect(settings).not.toHaveProperty('unknownKey');
  });

  it('non condivide l’array predefinito tra letture', async () => {
    const repo = createSettingsRepository(db);
    const a = await repo.getAll();
    a.defaultReminderOffsets.push(99);
    const b = await repo.getAll();
    expect(b.defaultReminderOffsets).toEqual(DEFAULT_SETTINGS.defaultReminderOffsets);
  });
});
