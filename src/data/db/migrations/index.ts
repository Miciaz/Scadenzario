import { AppError } from '@/services/errors';

import type { SqlDatabase } from '../types';
import { migration001 } from './001_initial';

export interface Migration {
  version: number;
  name: string;
  up(db: SqlDatabase): Promise<void>;
}

/** Elenco ordinato delle migrazioni. Non modificare mai una migrazione già rilasciata: aggiungerne una nuova. */
export const MIGRATIONS: readonly Migration[] = [migration001];

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1]?.version ?? 0;

export async function getSchemaVersion(db: SqlDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

/**
 * Applica in ordine le migrazioni mancanti, ognuna in una propria transazione.
 * La versione dello schema è salvata in PRAGMA user_version.
 * Un database creato da una versione più recente dell'app viene rifiutato.
 */
export async function migrate(
  db: SqlDatabase,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<{ from: number; to: number }> {
  const from = await getSchemaVersion(db);
  const latest = migrations[migrations.length - 1]?.version ?? 0;

  if (from > latest) {
    throw new AppError('DB_MIGRATION_FAILED', `Schema ${from} più recente dell'app (${latest})`);
  }

  for (const migration of migrations) {
    if (migration.version <= from) continue;
    try {
      await db.withTransactionAsync(async () => {
        await migration.up(db);
        // PRAGMA non accetta parametri: il valore è un intero controllato.
        await db.execAsync(`PRAGMA user_version = ${Math.trunc(migration.version)}`);
      });
    } catch (cause) {
      throw new AppError('DB_MIGRATION_FAILED', `Migrazione ${migration.version} fallita`, {
        cause,
        details: { version: migration.version, name: migration.name },
      });
    }
  }

  return { from, to: Math.max(from, latest) };
}
