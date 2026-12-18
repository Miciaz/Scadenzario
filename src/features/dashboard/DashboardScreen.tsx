import { useMemo } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen, SectionHeader } from '@/components/ui';
import { greetingKeyFor } from '@/domain/greeting';
import { formatLongDate } from '@/i18n/format';
import { useSetting } from '@/stores/settingsStore';
import { useAppTheme } from '@/theme';

import { SummaryStats } from './SummaryStats';
import { UpcomingList } from './UpcomingList';
import { useDashboardSummary } from './useDashboardSummary';

export function DashboardScreen() {
  const { t, i18n } = useTranslation();
  const { spacing } = useAppTheme();
  const displayName = useSetting('displayName');
  const { loading, summary, context } = useDashboardSummary();

  const now = useMemo(() => new Date(), []);
  const greeting = t(`greeting.${greetingKeyFor(now)}`);
  const title = displayName ? t('greeting.withName', { greeting, name: displayName }) : greeting;
  const hasDocuments = summary.total > 0;

  return (
    <Screen eyebrow={formatLongDate(now, i18n.language)} title={title}>
      <View style={{ gap: spacing.xxl }}>
        <View>
          <SectionHeader title={t('home.summaryTitle')} />
          <SummaryStats
            expired={summary.expired}
            expiring={summary.expiring}
            total={summary.total}
            thresholdDays={context.thresholdDays}
            loading={loading}
            onSelect={
              hasDocuments
                ? (status) => router.navigate({ pathname: '/documents', params: { status } })
                : undefined
            }
          />
        </View>

        <View>
          <SectionHeader
            title={t('home.upcomingTitle')}
            actionLabel={hasDocuments ? t('home.seeAll') : undefined}
            onAction={hasDocuments ? () => router.navigate('/documents') : undefined}
          />
          <UpcomingList items={summary.upcoming} context={context} loading={loading} hasDocuments={hasDocuments} />
        </View>
      </View>
    </Screen>
  );
}
