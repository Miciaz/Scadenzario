import { SYSTEM_CATEGORIES } from '@/domain/categories';

import type { SqlDatabase } from './types';

/**
 * Inserisce le categorie predefinite mancanti. Idempotente: si può eseguire a ogni avvio,
 * così una nuova categoria di sistema aggiunta in un aggiornamento compare automaticamente.
 */
export async function seedSystemCategories(db: SqlDatabase, now: Date = new Date()): Promise<void> {
  const createdAt = now.toISOString();
  await db.withTransactionAsync(async () => {
    for (const c of SYSTEM_CATEGORIES) {
      await db.runAsync(
        `INSERT OR IGNORE INTO categories (id, system_key, name, icon, color, sort_order, created_at)
         VALUES (?, ?, NULL, ?, NULL, ?, ?)`,
        [c.id, c.key, c.icon, c.sortOrder, createdAt],
      );
    }
  });
}
