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
  onPress?: () => void;
}

function Stat({ label, value, icon, tone, loading, onPress }: StatProps) {
  const { spacing } = useAppTheme();
  const highlighted = value > 0 && tone !== 'text';
  return (
    <Card
      padding="md"
      onPress={onPress}
      accessibilityLabel={`${label}: ${value}`}
      style={{ flex: 1, minHeight: 96, justifyContent: 'space-between', gap: spacing.sm }}
    >
      <View
        accessible={!onPress}
        accessibilityLabel={onPress ? undefined : `${label}: ${value}`}
        style={{ gap: spacing.sm }}
      >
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
  thresholdDays: number;
  loading?: boolean;
  /** Apre l'elenco documenti filtrato per lo stato scelto. */
  onSelect?: (status: 'all' | 'expired' | 'expiring') => void;
}

export function SummaryStats({ expired, expiring, total, thresholdDays, loading, onSelect }: Props) {
  const { t } = useTranslation();
  const { spacing } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
      <Stat label={t('home.statExpired')} value={expired} icon="alert-circle" tone="danger" loading={loading} onPress={onSelect && (() => onSelect('expired'))} />
      <Stat label={t('home.statExpiring', { count: thresholdDays })} value={expiring} icon="clock" tone="warning" loading={loading} onPress={onSelect && (() => onSelect('expiring'))} />
      <Stat label={t('home.statTotal')} value={total} icon="layers" tone="text" loading={loading} onPress={onSelect && (() => onSelect('all'))} />
    </View>
  );
}
