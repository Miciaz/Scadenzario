import type { IconName } from '@/components/ui';
import type { DocumentStatus } from '@/domain/models';

export interface UpcomingItem {
  id: string;
  title: string;
  subtitle: string;
  icon: IconName;
  status: DocumentStatus;
  /** Testo breve dello stato, es. "Tra 12 giorni". */
  statusLabel: string;
}

export interface DashboardSummary {
  expired: number;
  expiring: number;
  total: number;
  upcoming: UpcomingItem[];
}
