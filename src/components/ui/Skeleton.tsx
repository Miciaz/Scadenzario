import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, type DimensionValue } from 'react-native';

import { useAppTheme } from '@/theme';

interface Props {
  width?: DimensionValue;
  height?: number;
  radius?: number;
}

/** Segnaposto di caricamento con pulsazione leggera; statico se "Riduci animazioni" è attivo. */
export function Skeleton({ width = '100%', height = 16, radius }: Props) {
  const theme = useAppTheme();
  // Valore animato creato una sola volta (inizializzatore pigro di useState).
  const [opacity] = useState(() => new Animated.Value(0.55));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduceMotion]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        borderRadius: radius ?? theme.radius.sm,
        backgroundColor: theme.colors.surfaceMuted,
        opacity,
      }}
    />
  );
}
