import type { SQLiteDatabase } from 'expo-sqlite';

import type { SqlDatabase } from './types';

/** Adatta expo-sqlite all'interfaccia SqlDatabase. */
export function fromExpoDatabase(db: SQLiteDatabase): SqlDatabase {
  return {
    execAsync: (sql) => db.execAsync(sql),
    runAsync: async (sql, params = []) => {
      const r = await db.runAsync(sql, [...params]);
      return { changes: r.changes, lastInsertRowId: r.lastInsertRowId };
    },
    getFirstAsync: (sql, params = []) => db.getFirstAsync(sql, [...params]),
    getAllAsync: (sql, params = []) => db.getAllAsync(sql, [...params]),
    withTransactionAsync: (task) => db.withTransactionAsync(task),
  };
}

/** Impostazioni di connessione comuni a tutte le piattaforme e ai test. */
export async function configureConnection(db: SqlDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA journal_mode = WAL;');
}
