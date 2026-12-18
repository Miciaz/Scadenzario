import * as SQLite from 'expo-sqlite';

import { DATABASE_NAME } from '@/config/constants';
import { AppError } from '@/services/errors';

import { configureConnection, fromExpoDatabase } from './client.shared';
import type { SqlDatabase } from './types';

/**
 * Versione web, usata SOLO per anteprime di sviluppo: SQLCipher non esiste su web,
 * quindi qui l'archivio non è cifrato. L'app pubblicata è esclusivamente Android.
 */
export async function openAppDatabase(): Promise<SqlDatabase> {
  try {
    const native = await SQLite.openDatabaseAsync(DATABASE_NAME);
    const db = fromExpoDatabase(native);
    await configureConnection(db);
    return db;
  } catch (cause) {
    throw new AppError('DB_OPEN_FAILED', 'Apertura del database web non riuscita', { cause });
  }
}

export { configureConnection, fromExpoDatabase };
