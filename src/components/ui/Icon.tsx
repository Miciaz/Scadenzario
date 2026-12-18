import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';

import { useAppTheme, type ColorName } from '@/theme';

export type IconName = ComponentProps<typeof Feather>['name'];

interface Props {
  name: IconName;
  size?: number;
  color?: ColorName;
}

/** Icona lineare (set Feather). Decorativa per default: il significato va espresso nel testo vicino. */
export function Icon({ name, size = 20, color = 'text' }: Props) {
  const { colors } = useAppTheme();
  return (
    <Feather
      name={name}
      size={size}
      color={colors[color]}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
