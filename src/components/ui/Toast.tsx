import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AccessibilityInfo, Animated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { errorMessageKey, subscribeToErrors } from '@/services/errors';
import { useAppTheme } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Tone = 'neutral' | 'success' | 'error';

interface ToastMessage {
  id: number;
  message: string;
  tone: Tone;
}

interface ToastApi {
  show(message: string, tone?: Tone): void;
}

const ToastContext = createContext<ToastApi>({ show: () => undefined });

export function useToast(): ToastApi {
  return useContext(ToastContext);
}

const DURATION_MS = 3500;
/** Spazio riservato alla barra di navigazione inferiore. */
const TAB_BAR_CLEARANCE = 84;

const toneIcon: Record<Tone, IconName> = {
  neutral: 'info',
  success: 'check-circle',
  error: 'alert-triangle',
};

/**
 * Messaggi temporanei non bloccanti. Ascolta anche reportError: ogni errore segnalato
 * mostra un messaggio localizzato in base al codice, mai il testo tecnico.
 */
export function ToastProvider({ children }: PropsWithChildren) {
  const { t } = useTranslation();
  const { colors, radius, spacing } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState<ToastMessage | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);

  const show = useCallback(
    (message: string, tone: Tone = 'neutral') => {
      if (timer.current) clearTimeout(timer.current);
      nextId.current += 1;
      setCurrent({ id: nextId.current, message, tone });
      AccessibilityInfo.announceForAccessibility(message);
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }).start(() =>
          setCurrent(null),
        );
      }, DURATION_MS);
    },
    [opacity],
  );

  useEffect(
    () => subscribeToErrors((error) => show(t(errorMessageKey[error.code]), 'error')),
    [show, t],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const api = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {current ? (
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={{
            position: 'absolute',
            left: spacing.lg,
            right: spacing.lg,
            bottom: insets.bottom + TAB_BAR_CLEARANCE,
            opacity,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
              borderRadius: radius.md,
              backgroundColor: colors.text,
            }}
          >
            <Icon name={toneIcon[current.tone]} size={18} color="background" />
            <Text variant="callout" color="background" style={{ flex: 1 }}>
              {current.message}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}
