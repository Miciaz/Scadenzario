import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { MIN_TOUCH_SIZE, useAppTheme } from '@/theme';

import { Icon } from './Icon';

interface Props {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  clearLabel: string;
  testID?: string;
}

/** Campo di ricerca con lente e pulsante per cancellare. */
export function SearchField({ value, onChangeText, placeholder, accessibilityLabel, clearLabel, testID }: Props) {
  const { colors, radius, spacing, typography } = useAppTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: MIN_TOUCH_SIZE,
        paddingLeft: spacing.md,
        borderRadius: radius.md,
        borderWidth: StyleSheet.hairlineWidth * 2,
        borderColor: colors.border,
        backgroundColor: colors.surface,
      }}
    >
      <Icon name="search" size={18} color="textTertiary" />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        accessibilityLabel={accessibilityLabel}
        placeholderTextColor={colors.textTertiary}
        selectionColor={colors.accent}
        cursorColor={colors.accent}
        returnKeyType="search"
        autoCorrect={false}
        maxFontSizeMultiplier={2}
        style={[typography.body, { flex: 1, color: colors.text, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm }]}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          style={{ width: MIN_TOUCH_SIZE, height: MIN_TOUCH_SIZE, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="x-circle" size={18} color="textTertiary" />
        </Pressable>
      ) : null}
    </View>
  );
}
