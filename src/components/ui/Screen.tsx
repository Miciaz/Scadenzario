import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme';

import { IconButton } from './IconButton';
import { Text } from './Text';

interface Props {
  /** Titolo grande in testa al contenuto (stile Notion/Linear), letto come intestazione. */
  title?: string;
  /** Riga sopra il titolo (es. data o saluto secondario). */
  eyebrow?: string;
  headerRight?: ReactNode;
  /** Mostra il pulsante "indietro" in alto a sinistra (convenzione Android). */
  onBack?: () => void;
  backLabel?: string;
  scroll?: boolean;
  edges?: Edge[];
  contentPadding?: boolean;
  scrollProps?: Omit<ScrollViewProps, 'children'>;
}

/**
 * Contenitore di schermata: gestisce aree sicure (edge-to-edge di Android 15+),
 * sfondo e spaziature coerenti.
 */
export function Screen({
  children,
  title,
  eyebrow,
  headerRight,
  onBack,
  backLabel = 'Indietro',
  scroll = true,
  edges = ['top', 'left', 'right'],
  contentPadding = true,
  scrollProps,
}: PropsWithChildren<Props>) {
  const { colors, spacing } = useAppTheme();
  const padding = contentPadding ? spacing.xl : 0;

  const backRow = onBack ? (
    <View style={{ marginLeft: -spacing.md, marginTop: spacing.xs }}>
      <IconButton icon="arrow-left" accessibilityLabel={backLabel} onPress={onBack} />
    </View>
  ) : null;

  const header =
    title || eyebrow ? (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: spacing.md,
          paddingTop: onBack ? spacing.xs : spacing.lg,
          paddingBottom: spacing.xl,
        }}
      >
        <View style={{ flex: 1, gap: spacing.xs }}>
          {eyebrow ? (
            <Text variant="callout" color="textSecondary">
              {eyebrow}
            </Text>
          ) : null}
          {title ? (
            <Text variant="display" accessibilityRole="header">
              {title}
            </Text>
          ) : null}
        </View>
        {headerRight}
      </View>
    ) : null;

  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: colors.background }}>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          {...scrollProps}
          contentContainerStyle={[
            { paddingHorizontal: padding, paddingBottom: spacing.huge * 2 },
            scrollProps?.contentContainerStyle,
          ]}
        >
          {backRow}
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: padding }}>
          {backRow}
          {header}
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}
