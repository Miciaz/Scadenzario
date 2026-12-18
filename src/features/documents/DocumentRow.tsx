import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon, StatusBadge, Text } from '@/components/ui';
import type { Category, DocumentListItem } from '@/domain/models';
import type { QueryContext } from '@/domain/documentQuery';
import { getExpiryInfo } from '@/domain/status';
import { MIN_TOUCH_SIZE, useAppTheme } from '@/theme';

import { categoryLabel, documentTypeIcon, expiryDateLabel, expiryLabel } from './presentation';

interface Props {
  item: DocumentListItem;
  category: Category | undefined;
  context: QueryContext;
  onPress: (id: string) => void;
}

/**
 * Riga di un documento. Lo stato sta sotto il titolo (non a destra), così i titoli lunghi
 * restano leggibili anche su schermi stretti e con caratteri ingranditi.
 */
export const DocumentRow = memo(function DocumentRow({ item, category, context, onPress }: Props) {
  const { t, i18n } = useTranslation();
  const { colors, radius, spacing } = useAppTheme();
  const info = getExpiryInfo(item.expiryDate, context.today, context.thresholdDays);
  const status = expiryLabel(t, info);
  const date = item.expiryDate ? expiryDateLabel(t, item.expiryDate, info.status === 'expired', i18n.language) : null;
  const meta = [categoryLabel(t, category), item.holderName].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={() => onPress(item.id)}
      accessibilityRole="button"
      accessibilityLabel={[item.title, status, date, meta].filter(Boolean).join(', ')}
      testID={`document-row-${item.id}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: spacing.md,
        minHeight: MIN_TOUCH_SIZE + 24,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: radius.sm + 2,
          backgroundColor: colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={documentTypeIcon(item.typeKey)} size={18} color="textSecondary" />
      </View>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <View style={{ gap: 2 }}>
          <Text variant="bodyStrong" numberOfLines={2}>
            {item.title}
          </Text>
          <Text variant="caption" color="textSecondary" numberOfLines={1}>
            {meta}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm }}>
          <StatusBadge status={info.status} label={status} />
          {date ? (
            <Text variant="caption" color="textTertiary">
              {date}
            </Text>
          ) : null}
          {item.attachmentCount > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Icon name="paperclip" size={12} color="textTertiary" />
              <Text variant="caption" color="textTertiary">
                {item.attachmentCount}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
});
