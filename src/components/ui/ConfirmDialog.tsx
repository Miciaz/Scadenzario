import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/theme';

import { Button } from './Button';
import { Text } from './Text';

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  /** Operazione distruttiva: pulsante di conferma in rosso. */
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useTranslation();
  const { colors, radius, spacing } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: colors.overlay }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel={t('a11y.closeDialog')}
        />
        <View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={{
            width: '86%',
            maxWidth: 400,
            backgroundColor: colors.surface,
            borderRadius: radius.xl,
            padding: spacing.xxl,
            gap: spacing.md,
          }}
        >
          <Text variant="headline" accessibilityRole="header">
            {title}
          </Text>
          {message ? (
            <Text variant="callout" color="textSecondary">
              {message}
            </Text>
          ) : null}
          <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.sm }]}>
            <Button label={t('common.cancel')} variant="ghost" onPress={onCancel} />
            <Button
              label={confirmLabel}
              variant={destructive ? 'destructive' : 'primary'}
              loading={loading}
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap' },
});
