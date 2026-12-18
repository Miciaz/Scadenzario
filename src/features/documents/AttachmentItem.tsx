import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon, IconButton, Text } from '@/components/ui';
import { formatFileSize } from '@/domain/attachments';
import { MIN_TOUCH_SIZE, useAppTheme } from '@/theme';

interface Props {
  kind: 'image' | 'pdf';
  uri: string;
  name: string | null;
  sizeBytes: number | null;
  pending?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
  testID?: string;
}

/** Allegato: miniatura per le foto, icona per i PDF. */
export function AttachmentItem({ kind, uri, name, sizeBytes, pending, onPress, onRemove, testID }: Props) {
  const { t, i18n } = useTranslation();
  const { colors, radius, spacing } = useAppTheme();
  const label = name ?? (kind === 'pdf' ? t('attachments.pdfLabel') : t('attachments.image'));
  const meta = [
    kind === 'pdf' ? t('attachments.pdfLabel') : t('attachments.image'),
    sizeBytes !== null ? formatFileSize(sizeBytes, i18n.language) : null,
    pending ? t('attachments.pending') : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const body = (
    <>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.sm,
          overflow: 'hidden',
          backgroundColor: colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {kind === 'image' && uri ? (
          <Image source={{ uri }} style={{ width: 44, height: 44 }} accessibilityIgnoresInvertColors />
        ) : (
          <Icon name="file-text" size={20} color="textSecondary" />
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {label}
        </Text>
        <Text variant="caption" color="textSecondary" numberOfLines={1}>
          {meta}
        </Text>
      </View>
    </>
  );

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH_SIZE + 8 }}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={t('attachments.open', { name: label })}
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            borderRadius: radius.md,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          {body}
        </Pressable>
      ) : (
        <View testID={testID} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          {body}
        </View>
      )}
      {onRemove ? (
        <IconButton icon="trash-2" accessibilityLabel={t('attachments.remove', { name: label })} onPress={onRemove} />
      ) : null}
    </View>
  );
}
