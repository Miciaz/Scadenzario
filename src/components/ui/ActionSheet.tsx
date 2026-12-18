import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { MIN_TOUCH_SIZE, useAppTheme } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ActionSheetOption {
  key: string;
  label: string;
  icon: IconName;
}

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  options: ActionSheetOption[];
  onSelect: (key: string) => void;
  onCancel: () => void;
}

/** Pannello dal basso con poche azioni alternative (es. origine di un allegato). */
export function ActionSheet({ visible, title, message, options, onSelect, onCancel }: Props) {
  const { t } = useTranslation();
  const { colors, radius, spacing } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', backgroundColor: colors.overlay }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel={t('a11y.closeDialog')}
        />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            paddingTop: spacing.xl,
            paddingBottom: spacing.lg + insets.bottom,
            paddingHorizontal: spacing.md,
          }}
        >
          <View style={{ paddingHorizontal: spacing.md, gap: spacing.xs, marginBottom: spacing.sm }}>
            <Text variant="headline" accessibilityRole="header">
              {title}
            </Text>
            {message ? (
              <Text variant="caption" color="textSecondary">
                {message}
              </Text>
            ) : null}
          </View>
          {options.map((o) => (
            <Pressable
              key={o.key}
              onPress={() => onSelect(o.key)}
              accessibilityRole="button"
              accessibilityLabel={o.label}
              testID={`action-${o.key}`}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.lg,
                minHeight: MIN_TOUCH_SIZE + 8,
                paddingHorizontal: spacing.md,
                borderRadius: radius.md,
                backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
              })}
            >
              <Icon name={o.icon} size={20} color="textSecondary" />
              <Text variant="bodyStrong">{o.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}
