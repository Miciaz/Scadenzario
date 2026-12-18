/**
 * Design token di Scadenzario.
 *
 * Principi: palette neutra con un solo colore d'accento, colori semantici
 * usati solo per lo stato delle scadenze, bordi sottili invece di ombre.
 * Tutti i testi rispettano il contrasto WCAG AA (verificato in tokens.test.ts).
 */

export const palette = {
  light: {
    background: '#F6F6F8',
    surface: '#FFFFFF',
    surfaceMuted: '#F0F0F3',
    border: '#E4E4E9',
    borderStrong: '#CFCFD6',
    text: '#16171D',
    textSecondary: '#5B5D6B',
    textTertiary: '#6E7080',
    accent: '#4353C9',
    accentPressed: '#3644AE',
    accentSoft: '#ECEEFB',
    onAccent: '#FFFFFF',
    danger: '#C2321C',
    dangerSoft: '#FCEDEA',
    warning: '#A35E00',
    warningSoft: '#FDF3E3',
    success: '#1D7A51',
    successSoft: '#E7F5EE',
    overlay: 'rgba(14, 15, 18, 0.45)',
  },
  dark: {
    background: '#0E0F12',
    surface: '#17181D',
    surfaceMuted: '#1F2026',
    border: '#2A2B33',
    borderStrong: '#3A3B45',
    text: '#EDEDF1',
    textSecondary: '#A6A8B5',
    textTertiary: '#8F91A0',
    accent: '#8B98F5',
    accentPressed: '#A5AFF8',
    accentSoft: '#23264A',
    onAccent: '#0E0F12',
    danger: '#F2846F',
    dangerSoft: '#3A1D18',
    warning: '#F0B35A',
    warningSoft: '#352812',
    success: '#5CC795',
    successSoft: '#14301F',
    overlay: 'rgba(0, 0, 0, 0.6)',
  },
} as const;

export type ColorName = keyof typeof palette.light;
export type Colors = Record<ColorName, string>;

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Famiglie Inter caricate in fontLoader.ts. Su Android il peso va indicato tramite famiglia. */
export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const typography = {
  display: { fontFamily: fontFamily.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  title: { fontFamily: fontFamily.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  headline: { fontFamily: fontFamily.semibold, fontSize: 17, lineHeight: 24, letterSpacing: -0.1 },
  body: { fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 22, letterSpacing: 0 },
  bodyStrong: { fontFamily: fontFamily.medium, fontSize: 15, lineHeight: 22, letterSpacing: 0 },
  callout: { fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  caption: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  label: { fontFamily: fontFamily.medium, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  overline: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
  number: { fontFamily: fontFamily.semibold, fontSize: 26, lineHeight: 32, letterSpacing: -0.6 },
} as const;

export type TypographyVariant = keyof typeof typography;

/** Area tattile minima (Material: 48dp). */
export const MIN_TOUCH_SIZE = 48;

export const motion = {
  fast: 120,
  normal: 200,
  slow: 320,
} as const;
