import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, Icon, Skeleton, Text, type IconName } from '@/components/ui';
import { useAppTheme, type ColorName } from '@/theme';

interface StatProps {
  label: string;
  value: number;
  icon: IconName;
  /** Colore usato solo quando il valore richiede attenzione (> 0). */
  tone: ColorName;
  loading?: boolean;
}

function Stat({ label, value, icon, tone, loading }: StatProps) {
  const { spacing } = useAppTheme();
  const highlighted = value > 0 && tone !== 'text';
  return (
    <Card
      padding="md"
      style={{ flex: 1, minHeight: 96, justifyContent: 'space-between', gap: spacing.sm }}
    >
      <View accessible accessibilityLabel={`${label}: ${value}`} style={{ gap: spacing.sm }}>
        <Icon name={icon} size={16} color={highlighted ? tone : 'textTertiary'} />
        {loading ? (
          <Skeleton width={36} height={28} />
        ) : (
          <Text variant="number" color={highlighted ? tone : 'text'}>
            {value}
          </Text>
        )}
        <Text variant="caption" color="textSecondary" numberOfLines={2}>
          {label}
        </Text>
      </View>
    </Card>
  );
}

interface Props {
  expired: number;
  expiring: number;
  total: number;
  loading?: boolean;
}

export function SummaryStats({ expired, expiring, total, loading }: Props) {
  const { t } = useTranslation();
  const { spacing } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
      <Stat label={t('home.statExpired')} value={expired} icon="alert-circle" tone="danger" loading={loading} />
      <Stat label={t('home.statExpiring')} value={expiring} icon="clock" tone="warning" loading={loading} />
      <Stat label={t('home.statTotal')} value={total} icon="layers" tone="text" loading={loading} />
    </View>
  );
}
