import { Switch, View } from 'react-native';

import { MIN_TOUCH_SIZE, useAppTheme } from '@/theme';

import { Text } from './Text';

interface Props {
  label: string;
  helper?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  testID?: string;
}

export function SwitchRow({ label, helper, value, onValueChange, testID }: Props) {
  const { colors, spacing } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: MIN_TOUCH_SIZE }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{label}</Text>
        {helper ? (
          <Text variant="caption" color="textSecondary">
            {helper}
          </Text>
        ) : null}
      </View>
      <Switch
        testID={testID}
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        trackColor={{ false: colors.borderStrong, true: colors.accent }}
        thumbColor={colors.surface}
      />
    </View>
  );
}
