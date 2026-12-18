import { View } from 'react-native';

import { useAppTheme } from '@/theme';

import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface Props {
  icon: IconName;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Icona del pulsante (default: "plus", per le azioni di creazione). */
  actionIcon?: IconName;
  compact?: boolean;
}

export function EmptyState({ icon, title, description, actionLabel, onAction, actionIcon = 'plus', compact }: Props) {
  const { colors, spacing } = useAppTheme();
  return (
    <View
      style={{
        alignItems: 'center',
        paddingVertical: compact ? spacing.xxl : spacing.huge,
        paddingHorizontal: spacing.xxl,
        gap: spacing.md,
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.xs,
        }}
      >
        <Icon name={icon} size={28} color="accent" />
      </View>
      <Text variant="headline" align="center" accessibilityRole="header">
        {title}
      </Text>
      {description ? (
        <Text variant="callout" color="textSecondary" align="center" style={{ maxWidth: 300 }}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.sm }}>
          <Button label={actionLabel} icon={actionIcon} onPress={onAction} haptic />
        </View>
      ) : null}
    </View>
  );
}
