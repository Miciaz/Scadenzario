import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon, Text } from '@/components/ui';
import { toISODate, toLocalDate } from '@/domain/dates';
import type { ISODate } from '@/domain/models';
import { formatFullDate } from '@/i18n/format';
import { MIN_TOUCH_SIZE, useAppTheme } from '@/theme';

export interface DateFieldProps {
  label: string;
  value: ISODate | null;
  onChange: (value: ISODate | null) => void;
  /** Data proposta all'apertura del calendario se il campo è vuoto. */
  initialDate: ISODate;
  error?: string | null;
  clearable?: boolean;
  testID?: string;
}

/** Campo data: apre il calendario nativo di Android. Salva solo la data di calendario. */
export function DateField({ label, value, onChange, initialDate, error, clearable, testID }: DateFieldProps) {
  const { t, i18n } = useTranslation();
  const { colors, radius, spacing } = useAppTheme();
  const display = value ? formatFullDate(toLocalDate(value), i18n.language) : t('form.selectDate');

  const open = () => {
    DateTimePickerAndroid.open({
      value: toLocalDate(value ?? initialDate),
      mode: 'date',
      onChange: (event, date) => {
        if (event.type === 'set' && date) onChange(toISODate(date));
      },
    });
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="label" color="textSecondary">
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: MIN_TOUCH_SIZE,
          borderRadius: radius.md,
          borderWidth: error ? 1.5 : StyleSheet.hairlineWidth * 2,
          borderColor: error ? colors.danger : colors.borderStrong,
          backgroundColor: colors.surface,
        }}
      >
        <Pressable
          onPress={open}
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${display}`}
          accessibilityHint={error ?? undefined}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH_SIZE, paddingHorizontal: spacing.md }}
        >
          <Icon name="calendar" size={18} color="textSecondary" />
          <Text variant="body" color={value ? 'text' : 'textTertiary'}>
            {display}
          </Text>
        </Pressable>
        {clearable && value ? (
          <Pressable
            onPress={() => onChange(null)}
            accessibilityRole="button"
            accessibilityLabel={`${t('form.clearDate')}: ${label}`}
            style={{ width: MIN_TOUCH_SIZE, height: MIN_TOUCH_SIZE, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="x" size={18} color="textTertiary" />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
