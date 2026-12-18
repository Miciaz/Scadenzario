import { Pressable, StyleSheet } from 'react-native';

import { useAppTheme } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface Props {
  label: string;
  selected?: boolean;
  icon?: IconName;
  onPress?: () => void;
}

/** Filtro selezionabile. Altezza visiva 36, area tattile estesa a 48 con hitSlop. */
export function Chip({ label, selected = false, icon, onPress }: Props) {
  const { colors, radius, spacing } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        height: 36,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        borderWidth: selected ? 1 : StyleSheet.hairlineWidth * 2,
        borderColor: selected ? colors.accent : colors.border,
        backgroundColor: selected ? colors.accentSoft : pressed ? colors.surfaceMuted : colors.surface,
      })}
    >
      {icon ? <Icon name={icon} size={16} color={selected ? 'accent' : 'textSecondary'} /> : null}
      <Text variant="label" color={selected ? 'accent' : 'textSecondary'}>
        {label}
      </Text>
    </Pressable>
  );
}
