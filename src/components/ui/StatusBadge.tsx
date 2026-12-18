import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { DocumentStatus } from '@/domain/models';
import { useAppTheme, type ColorName } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

const config: Record<DocumentStatus, { icon: IconName; fg: ColorName; bg: ColorName }> = {
  expired: { icon: 'alert-circle', fg: 'danger', bg: 'dangerSoft' },
  expiring: { icon: 'clock', fg: 'warning', bg: 'warningSoft' },
  valid: { icon: 'check-circle', fg: 'success', bg: 'successSoft' },
  noExpiry: { icon: 'minus-circle', fg: 'textSecondary', bg: 'surfaceMuted' },
};

interface Props {
  status: DocumentStatus;
  /** Testo alternativo, es. "Tra 12 giorni". Se assente si usa il nome dello stato. */
  label?: string;
}

/** Stato di una scadenza: colore SEMPRE accompagnato da icona e testo (non solo colore). */
export function StatusBadge({ status, label }: Props) {
  const { t } = useTranslation();
  const { colors, radius, spacing } = useAppTheme();
  const c = config[status];
  const text = label ?? t(`status.${status}`);

  return (
    <View
      accessible
      accessibilityLabel={t('a11y.statusBadge', { status: text })}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs + 1,
        borderRadius: radius.pill,
        backgroundColor: colors[c.bg],
      }}
    >
      <Icon name={c.icon} size={13} color={c.fg} />
      <Text variant="label" color={c.fg}>
        {text}
      </Text>
    </View>
  );
}
