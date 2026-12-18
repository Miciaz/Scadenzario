import { migrate } from '@/data/db/migrations';
import { seedSystemCategories } from '@/data/db/seed';
import type { SqlDatabase } from '@/data/db/types';
import {
  createSettingsRepository,
  type SettingsRepository,
} from '@/data/repositories/SettingsRepository';
import { logger } from '@/services/errors';

export interface AppServices {
  db: SqlDatabase;
  settings: SettingsRepository;
}

/**
 * Sequenza di avvio: apertura archivio → migrazioni → dati iniziali → repository.
 * Riceve la funzione di apertura come parametro, così è testabile con un database in memoria.
 */
export async function bootstrapApp(openDatabase: () => Promise<SqlDatabase>): Promise<AppServices> {
  const startedAt = Date.now();
  const db = await openDatabase();
  const { from, to } = await migrate(db);
  await seedSystemCategories(db);
  const services: AppServices = { db, settings: createSettingsRepository(db) };
  logger.info('Avvio completato', { schemaFrom: from, schemaTo: to, ms: Date.now() - startedAt });
  return services;
}
