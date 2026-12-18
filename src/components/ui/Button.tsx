import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { MIN_TOUCH_SIZE, useAppTheme, type ColorName } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

interface Props extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  icon?: IconName;
  loading?: boolean;
  fullWidth?: boolean;
  /** Feedback aptico leggero alla pressione (azioni principali). */
  haptic?: boolean;
}

const variantColors: Record<
  ButtonVariant,
  { bg: ColorName | 'transparent'; bgPressed: ColorName; fg: ColorName; border?: ColorName }
> = {
  primary: { bg: 'accent', bgPressed: 'accentPressed', fg: 'onAccent' },
  secondary: { bg: 'surface', bgPressed: 'surfaceMuted', fg: 'text', border: 'border' },
  ghost: { bg: 'transparent', bgPressed: 'accentSoft', fg: 'accent' },
  destructive: { bg: 'dangerSoft', bgPressed: 'dangerSoft', fg: 'danger' },
};

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  fullWidth = false,
  haptic = false,
  disabled,
  onPress,
  ...rest
}: Props) {
  const { colors, radius, spacing } = useAppTheme();
  const v = variantColors[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      accessibilityLabel={rest.accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={(e) => {
        if (haptic) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
        onPress?.(e);
      }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: size === 'lg' ? 52 : MIN_TOUCH_SIZE,
          paddingHorizontal: size === 'lg' ? spacing.xxl : spacing.xl,
          borderRadius: radius.md,
          backgroundColor:
            pressed && !isDisabled
              ? colors[v.bgPressed]
              : v.bg === 'transparent'
                ? 'transparent'
                : colors[v.bg],
          borderColor: v.border ? colors[v.border] : 'transparent',
          opacity: isDisabled ? 0.5 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={colors[v.fg]} />
        ) : icon ? (
          <Icon name={icon} size={18} color={v.fg} />
        ) : null}
        <Text variant="bodyStrong" color={v.fg} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
