import type { SystemCategoryKey } from './models';

export interface SystemCategoryDefinition {
  key: SystemCategoryKey;
  /** Id stabile: permette riferimenti sicuri tra versioni e future sincronizzazioni. */
  id: string;
  /** Nome di un'icona Feather (@expo/vector-icons). */
  icon: string;
  sortOrder: number;
}

export const SYSTEM_CATEGORIES: readonly SystemCategoryDefinition[] = [
  { key: 'identity', id: 'cat_identity', icon: 'user', sortOrder: 10 },
  { key: 'vehicles', id: 'cat_vehicles', icon: 'truck', sortOrder: 20 },
  { key: 'home', id: 'cat_home', icon: 'home', sortOrder: 30 },
  { key: 'finance', id: 'cat_finance', icon: 'credit-card', sortOrder: 40 },
  { key: 'health', id: 'cat_health', icon: 'heart', sortOrder: 50 },
  { key: 'work', id: 'cat_work', icon: 'briefcase', sortOrder: 60 },
  { key: 'subscriptions', id: 'cat_subscriptions', icon: 'repeat', sortOrder: 70 },
  { key: 'other', id: 'cat_other', icon: 'folder', sortOrder: 80 },
];
