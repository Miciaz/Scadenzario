import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';

import { DATABASE_KEY_STORE_ID, DATABASE_NAME } from '@/config/constants';
import { AppError, isAppError } from '@/services/errors';
import { getOrCreateDatabaseKey, sqlCipherKeyPragma } from '@/services/security/databaseKey';

import { configureConnection, fromExpoDatabase } from './client.shared';
import type { SqlDatabase } from './types';

export { configureConnection, fromExpoDatabase };

/**
 * Apre l'archivio cifrato con SQLCipher.
 * 1. `PRAGMA key` deve essere la prima istruzione sulla connessione.
 * 2. Si verifica che SQLCipher sia davvero attivo: senza il plugin la PRAGMA verrebbe
 *    ignorata in silenzio e i dati finirebbero in chiaro.
 * 3. Una lettura di prova verifica che la chiave sia corretta.
 */
export async function openAppDatabase(): Promise<SqlDatabase> {
  try {
    const key = await getOrCreateDatabaseKey(SecureStore, DATABASE_KEY_STORE_ID, (n) =>
      Crypto.getRandomBytes(n),
    );
    const native = await SQLite.openDatabaseAsync(DATABASE_NAME);
    await native.execAsync(sqlCipherKeyPragma(key));

    const cipher = await native.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
    if (!cipher?.cipher_version) {
      throw new AppError('DB_OPEN_FAILED', 'SQLCipher non attivo: controllare il plugin expo-sqlite');
    }

    await native.getFirstAsync('SELECT count(*) AS n FROM sqlite_master');

    const db = fromExpoDatabase(native);
    await configureConnection(db);
    return db;
  } catch (cause) {
    if (isAppError(cause)) throw cause;
    throw new AppError('DB_OPEN_FAILED', 'Apertura del database non riuscita', { cause });
  }
}
