import type { DocumentListItem } from '@/domain/models';

export interface DashboardSummary {
  expired: number;
  expiring: number;
  total: number;
  /** Documenti con scadenza, dal più urgente. */
  upcoming: DocumentListItem[];
}
