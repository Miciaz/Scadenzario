import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { MIN_TOUCH_SIZE, useAppTheme } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface Props {
  title: string;
  subtitle?: string;
  icon?: IconName;
  trailing?: ReactNode;
  onPress?: () => void;
  /** Mostra la freccia a destra (default: se premibile e senza trailing). */
  chevron?: boolean;
  accessibilityHint?: string;
}

export function ListRow({ title, subtitle, icon, trailing, onPress, chevron, accessibilityHint }: Props) {
  const { colors, radius, spacing } = useAppTheme();
  const showChevron = chevron ?? (!!onPress && !trailing);

  const content = (pressed: boolean) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: MIN_TOUCH_SIZE + 8,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
        backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
      }}
    >
      {icon ? (
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: radius.sm + 2,
            backgroundColor: colors.surfaceMuted,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={icon} size={18} color="textSecondary" />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {showChevron ? <Icon name="chevron-right" size={18} color="textTertiary" /> : null}
    </View>
  );

  if (!onPress) return content(false);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityHint={accessibilityHint}
    >
      {({ pressed }) => content(pressed)}
    </Pressable>
  );
}
