import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme, type spacing as spacingTokens } from '@/theme';

interface Props {
  onPress?: () => void;
  padding?: keyof typeof spacingTokens;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

/** Superficie con bordo sottile e angoli arrotondati; diventa premibile se riceve onPress. */
export function Card({
  children,
  onPress,
  padding = 'lg',
  style,
  ...a11y
}: PropsWithChildren<Props>) {
  const { colors, radius, spacing } = useAppTheme();
  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.lg,
    padding: spacing[padding],
  };

  if (!onPress) {
    return (
      <View style={[base, style]} testID={a11y.testID}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      {...a11y}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        base,
        pressed && { backgroundColor: colors.surfaceMuted },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}
