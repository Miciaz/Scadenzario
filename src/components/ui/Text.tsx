import { Text as RNText, type TextProps } from 'react-native';

import { useAppTheme, type ColorName, type TypographyVariant } from '@/theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorName;
  align?: 'left' | 'center' | 'right';
}

/** Testo tipografico del design system. Il ridimensionamento di sistema è consentito fino al 200%. */
export function Text({
  variant = 'body',
  color = 'text',
  align,
  style,
  maxFontSizeMultiplier = 2,
  ...rest
}: AppTextProps) {
  const { colors, typography } = useAppTheme();
  return (
    <RNText
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[typography[variant], { color: colors[color] }, align && { textAlign: align }, style]}
    />
  );
}
