/**
 * Interfaccia minima del database usata da migrazioni e repository.
 * In app è implementata da expo-sqlite (client.ts); nei test da node:sqlite.
 * Così la logica di persistenza è testabile senza dispositivo.
 */
export type SqlValue = string | number | null;

export interface SqlRunResult {
  changes: number;
  lastInsertRowId: number;
}

export interface SqlDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: readonly SqlValue[]): Promise<SqlRunResult>;
  getFirstAsync<T>(sql: string, params?: readonly SqlValue[]): Promise<T | null>;
  getAllAsync<T>(sql: string, params?: readonly SqlValue[]): Promise<T[]>;
  /** Esegue `task` in una transazione: commit se termina, rollback se lancia. */
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
