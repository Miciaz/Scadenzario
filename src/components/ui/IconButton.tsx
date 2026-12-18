import { Pressable, type PressableProps } from 'react-native';

import { MIN_TOUCH_SIZE, useAppTheme, type ColorName } from '@/theme';

import { Icon, type IconName } from './Icon';

interface Props extends Omit<PressableProps, 'children' | 'style'> {
  icon: IconName;
  /** Obbligatoria: un pulsante con sola icona deve avere un nome leggibile da TalkBack. */
  accessibilityLabel: string;
  color?: ColorName;
  size?: number;
}

export function IconButton({ icon, color = 'text', size = 22, ...rest }: Props) {
  const { colors, radius } = useAppTheme();
  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      hitSlop={4}
      style={({ pressed }) => ({
        width: MIN_TOUCH_SIZE,
        height: MIN_TOUCH_SIZE,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
      })}
    >
      <Icon name={icon} size={size} color={color} />
    </Pressable>
  );
}
