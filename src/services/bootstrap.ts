import { migrate } from '@/data/db/migrations';
import { seedSystemCategories } from '@/data/db/seed';
import type { SqlDatabase } from '@/data/db/types';
import { createCategoryRepository } from '@/data/repositories/CategoryRepository';
import { createDocumentRepository } from '@/data/repositories/DocumentRepository';
import {
  createSettingsRepository,
  type SettingsRepository,
} from '@/data/repositories/SettingsRepository';
import { logger } from '@/services/errors';

import type { AttachmentStorage } from './attachments/AttachmentStorage';
import { createDocumentService, type DocumentService } from './documents/DocumentService';

export interface AppServices {
  db: SqlDatabase;
  settings: SettingsRepository;
  documents: DocumentService;
}

export interface BootstrapDeps {
  /** Generatore di identificativi univoci (UUID v4 in app). */
  newId: () => string;
  storage: AttachmentStorage;
  now?: () => Date;
}

/**
 * Sequenza di avvio: apertura archivio → migrazioni → dati iniziali → repository e servizi.
 * Riceve le dipendenze native come parametri, così è testabile con un database in memoria.
 */
export async function bootstrapApp(
  openDatabase: () => Promise<SqlDatabase>,
  { newId, storage, now = () => new Date() }: BootstrapDeps,
): Promise<AppServices> {
  const startedAt = Date.now();
  const db = await openDatabase();
  const { from, to } = await migrate(db);
  await seedSystemCategories(db);
  const services: AppServices = {
    db,
    settings: createSettingsRepository(db),
    documents: createDocumentService({
      documents: createDocumentRepository(db, { newId, now }),
      categories: createCategoryRepository(db),
      storage,
      newId,
    }),
  };
  logger.info('Avvio completato', { schemaFrom: from, schemaTo: to, ms: Date.now() - startedAt });
  return services;
}
