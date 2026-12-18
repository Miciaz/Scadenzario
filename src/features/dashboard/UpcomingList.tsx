import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, EmptyState, ListRow, Skeleton, StatusBadge } from '@/components/ui';
import { useAppTheme } from '@/theme';

import type { UpcomingItem } from './types';

interface Props {
  items: UpcomingItem[];
  loading?: boolean;
}

function SkeletonRow() {
  const { spacing } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg }}>
      <Skeleton width={36} height={36} radius={10} />
      <View style={{ flex: 1, gap: spacing.sm }}>
        <Skeleton width="60%" height={14} />
        <Skeleton width="35%" height={12} />
      </View>
    </View>
  );
}

export function UpcomingList({ items, loading }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  if (loading) {
    return (
      <Card padding="none" accessibilityLabel={t('a11y.loading')}>
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card>
        <EmptyState
          compact
          icon="inbox"
          title={t('home.emptyTitle')}
          description={t('home.emptyDescription')}
          actionLabel={t('home.emptyAction')}
          onAction={() => router.push('/document/new')}
        />
      </Card>
    );
  }

  return (
    <Card padding="none" style={{ overflow: 'hidden' }}>
      {items.map((item, i) => (
        <View
          key={item.id}
          style={
            i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }
          }
        >
          <ListRow
            icon={item.icon}
            title={item.title}
            subtitle={item.subtitle}
            trailing={<StatusBadge status={item.status} label={item.statusLabel} />}
            onPress={() => router.push({ pathname: '/document/[id]', params: { id: item.id } })}
          />
        </View>
      ))}
    </Card>
  );
}
