import type { Category, SystemCategoryKey } from '@/domain/models';

import type { SqlDatabase } from '../db/types';

export interface CategoryRepository {
  list(): Promise<Category[]>;
}

interface CategoryRow {
  id: string;
  system_key: SystemCategoryKey | null;
  name: string | null;
  icon: string;
  color: string | null;
  sort_order: number;
}

/**
 * Sola lettura per ora: le categorie personalizzate sono previste in futuro
 * (lo schema le supporta già tramite `name`).
 */
export function createCategoryRepository(db: SqlDatabase): CategoryRepository {
  return {
    async list() {
      const rows = await db.getAllAsync<CategoryRow>(
        'SELECT id, system_key, name, icon, color, sort_order FROM categories ORDER BY sort_order, id',
      );
      return rows.map((r) => ({
        id: r.id,
        systemKey: r.system_key,
        name: r.name,
        icon: r.icon,
        color: r.color,
        sortOrder: r.sort_order,
        isSystem: r.system_key !== null,
      }));
    },
  };
}
