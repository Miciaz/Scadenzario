import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Icon, Text, type IconName } from '@/components/ui';
import { useAppTheme } from '@/theme';

/** Icona e chiave i18n di ciascuna tab, per nome di route. */
export const TAB_ITEMS: Record<
  string,
  { icon: IconName; labelKey: `tabs.${string}`; href: '/' | '/documents' | '/calendar' | '/settings' }
> = {
  index: { icon: 'home', labelKey: 'tabs.home', href: '/' },
  documents: { icon: 'file-text', labelKey: 'tabs.documents', href: '/documents' },
  calendar: { icon: 'calendar', labelKey: 'tabs.calendar', href: '/calendar' },
  settings: { icon: 'settings', labelKey: 'tabs.settings', href: '/settings' },
};

/**
 * Barra di navigazione inferiore: quattro sezioni e, al centro, il pulsante
 * per aggiungere una scadenza, raggiungibile con il pollice da ogni schermata.
 */
export function TabBar({ state, emitter }: BottomTabBarProps) {
  const { t } = useTranslation();
  const { colors, radius, spacing } = useAppTheme();
  const insets = useSafeAreaInsets();

  const tabs = state.routes.map((route, index) => {
    const item = TAB_ITEMS[route.name];
    if (!item) return null;
    const focused = state.index === index;
    const label = t(item.labelKey as 'tabs.home');

    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}
        testID={`tab-${route.name}`}
        onPress={() => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          // Navigazione per percorso: funziona anche per le tab non ancora visitate,
          // che nello stato del navigatore hanno solo una chiave provvisoria.
          if (!focused && !event.defaultPrevented) router.navigate(item.href);
        }}
        style={styles.tab}
      >
        <Icon name={item.icon} size={22} color={focused ? 'accent' : 'textTertiary'} />
        <Text
          variant="label"
          color={focused ? 'accent' : 'textTertiary'}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={{ fontSize: 11, lineHeight: 14 }}
        >
          {label}
        </Text>
      </Pressable>
    );
  });

  const addButton = (
    <View key="add" style={styles.tab}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('a11y.addButton')}
        testID="tab-add"
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
          router.push('/document/new');
        }}
        style={({ pressed }) => ({
          width: 52,
          height: 52,
          borderRadius: radius.lg,
          backgroundColor: pressed ? colors.accentPressed : colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: pressed ? 0.96 : 1 }],
        })}
      >
        <Icon name="plus" size={26} color="onAccent" />
      </Pressable>
    </View>
  );

  // Il pulsante "+" va al centro: due tab a sinistra, due a destra.
  const items = [...tabs.slice(0, 2), addButton, ...tabs.slice(2)];

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: spacing.sm,
        paddingBottom: Math.max(insets.bottom, spacing.sm),
        paddingHorizontal: spacing.sm,
        backgroundColor: colors.surface,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: colors.border,
      }}
    >
      {items}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
});
