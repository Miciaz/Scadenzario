import type { SqlDatabase, SqlValue } from '@/data/db/types';

/**
 * Implementazione di SqlDatabase su node:sqlite (incluso in Node 22), solo per i test.
 * Si carica con process.getBuiltinModule per non passare dal risolutore di moduli di Jest.
 */
interface StatementSync {
  run(...params: SqlValue[]): { changes: number | bigint; lastInsertRowid: number | bigint };
  get(...params: SqlValue[]): unknown;
  all(...params: SqlValue[]): unknown[];
}
interface DatabaseSync {
  exec(sql: string): void;
  prepare(sql: string): StatementSync;
  close(): void;
}
type NodeSqlite = { DatabaseSync: new (path: string) => DatabaseSync };

function loadNodeSqlite(): NodeSqlite {
  const getBuiltin = (process as unknown as { getBuiltinModule?: (id: string) => unknown })
    .getBuiltinModule;
  if (!getBuiltin) throw new Error('Serve Node >= 22.3 per node:sqlite');
  return getBuiltin('node:sqlite') as NodeSqlite;
}

export interface TestDatabase extends SqlDatabase {
  close(): void;
}

export function createTestDatabase(): TestDatabase {
  const { DatabaseSync } = loadNodeSqlite();
  const db = new DatabaseSync(':memory:');
  let depth = 0;

  return {
    async execAsync(sql) {
      db.exec(sql);
    },
    async runAsync(sql, params = []) {
      const r = db.prepare(sql).run(...params);
      return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) };
    },
    async getFirstAsync<T>(sql: string, params: readonly SqlValue[] = []) {
      return (db.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async getAllAsync<T>(sql: string, params: readonly SqlValue[] = []) {
      return db.prepare(sql).all(...params) as T[];
    },
    async withTransactionAsync(task) {
      // Transazioni annidate tramite SAVEPOINT, come farebbe un client reale.
      const name = `sp_${depth}`;
      db.exec(depth === 0 ? 'BEGIN' : `SAVEPOINT ${name}`);
      depth += 1;
      try {
        await task();
        depth -= 1;
        db.exec(depth === 0 ? 'COMMIT' : `RELEASE ${name}`);
      } catch (e) {
        depth -= 1;
        db.exec(depth === 0 ? 'ROLLBACK' : `ROLLBACK TO ${name}`);
        throw e;
      }
    },
    close: () => db.close(),
  };
}
