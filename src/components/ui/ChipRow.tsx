import type { PropsWithChildren } from 'react';
import { ScrollView } from 'react-native';

import { useAppTheme } from '@/theme';

/** Fila di chip scorrevole in orizzontale, che arriva ai bordi dello schermo. */
export function ChipRow({ children, accessibilityLabel }: PropsWithChildren<{ accessibilityLabel?: string }>) {
  const { spacing } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={accessibilityLabel}
      keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -spacing.xl, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.xs + 2, gap: spacing.sm }}
    >
      {children}
    </ScrollView>
  );
}
