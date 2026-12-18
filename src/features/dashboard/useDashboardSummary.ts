import type { DashboardSummary } from './types';

const EMPTY: DashboardSummary = { expired: 0, expiring: 0, total: 0, upcoming: [] };

/**
 * Dati della dashboard.
 * Fase 2: archivio documenti non ancora disponibile, restituisce un riepilogo vuoto.
 * Fase 3 (task 3.9): verrà collegato allo store dei documenti.
 */
export function useDashboardSummary(): { loading: boolean; summary: DashboardSummary } {
  return { loading: false, summary: EMPTY };
}
