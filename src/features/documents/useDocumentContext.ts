import { useMemo } from 'react';

import type { Category } from '@/domain/models';
import type { QueryContext } from '@/domain/documentQuery';
import { useToday } from '@/hooks/useToday';
import { useDocumentsStore } from '@/stores/documentsStore';
import { useSetting } from '@/stores/settingsStore';

/** Data di oggi e soglia "in scadenza": servono a calcolare gli stati in ogni schermata. */
export function useQueryContext(): QueryContext {
  const today = useToday();
  const thresholdDays = useSetting('expiringThresholdDays');
  return useMemo(() => ({ today, thresholdDays }), [today, thresholdDays]);
}

export function useCategoryMap(): Map<string, Category> {
  const categories = useDocumentsStore((s) => s.categories);
  return useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
}
