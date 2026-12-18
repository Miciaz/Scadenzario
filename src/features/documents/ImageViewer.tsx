import { Image, Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui';
import { useAppTheme } from '@/theme';

interface Props {
  uri: string | null;
  onClose: () => void;
}

/** Foto allegata a tutto schermo, dentro l'app: il file non viene condiviso con altre app. */
export function ImageViewer({ uri, onClose }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, radius } = useAppTheme();
  return (
    <Modal visible={uri !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} accessibilityViewIsModal>
        {uri ? (
          <Image
            source={{ uri }}
            resizeMode="contain"
            style={{ flex: 1, marginTop: insets.top, marginBottom: insets.bottom }}
            accessibilityLabel={t('attachments.viewerTitle')}
            accessibilityIgnoresInvertColors
          />
        ) : null}
        <View style={{ position: 'absolute', top: insets.top + 8, right: 8, backgroundColor: colors.surface, borderRadius: radius.pill }}>
          <IconButton icon="x" accessibilityLabel={t('common.close')} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
