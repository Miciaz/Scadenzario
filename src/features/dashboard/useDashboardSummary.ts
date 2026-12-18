import { useMemo } from 'react';

import { countByStatus, upcomingDocuments, type QueryContext } from '@/domain/documentQuery';
import { useQueryContext } from '@/features/documents/useDocumentContext';
import { useDocumentsStore } from '@/stores/documentsStore';

import type { DashboardSummary } from './types';

/** Numero massimo di scadenze mostrate in Home: il resto è nella sezione Documenti. */
export const UPCOMING_LIMIT = 5;

export function useDashboardSummary(): { loading: boolean; summary: DashboardSummary; context: QueryContext } {
  const items = useDocumentsStore((s) => s.items);
  const loaded = useDocumentsStore((s) => s.loaded);
  const context = useQueryContext();

  const summary = useMemo(
    () => ({ ...countByStatus(items, context), upcoming: upcomingDocuments(items, context, { limit: UPCOMING_LIMIT }) }),
    [items, context],
  );
  return { loading: !loaded, summary, context };
}
