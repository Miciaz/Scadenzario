import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import '@/i18n';
import { ErrorScreen } from '@/components/feedback/ErrorScreen';
import { ToastProvider } from '@/components/ui';
import { AppServicesProvider } from '@/services/AppServicesProvider';
import { errorMessageKey } from '@/services/errors';
import { useSetting } from '@/stores/settingsStore';
import { AppThemeProvider, useAppTheme } from '@/theme';

export { RouteErrorBoundary as ErrorBoundary } from '@/components/feedback/RouteErrorBoundary';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  // In caso di errore di caricamento dei font si prosegue con il font di sistema.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ThemedApp />
    </SafeAreaProvider>
  );
}

function ThemedApp() {
  const preference = useSetting('themePreference');
  return (
    <AppThemeProvider preference={preference}>
      <NavigationTheme>
        <ToastProvider>
          <Bootstrapped />
        </ToastProvider>
      </NavigationTheme>
    </AppThemeProvider>
  );
}

/** Allinea i colori di React Navigation al tema, evitando lampi bianchi nelle transizioni. */
function NavigationTheme({ children }: { children: React.ReactNode }) {
  const { scheme, colors } = useAppTheme();
  const navTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.surface,
        border: colors.border,
        text: colors.text,
        primary: colors.accent,
      },
    };
  }, [scheme, colors]);

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {children}
    </ThemeProvider>
  );
}

function Bootstrapped() {
  const { t } = useTranslation();
  return (
    <AppServicesProvider
      loading={null}
      renderError={(error, retry) => (
        <ErrorScreen
          title={t('errors.dbOpenTitle')}
          message={t(errorMessageKey[error.code])}
          retryLabel={t('common.retry')}
          onRetry={retry}
        />
      )}
    >
      <RootNavigator />
    </AppServicesProvider>
  );
}

function RootNavigator() {
  const onboardingCompleted = useSetting('onboardingCompleted');
  const { colors } = useAppTheme();

  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'fade_from_bottom',
      }}
    >
      <Stack.Protected guard={!onboardingCompleted} redirectTo="(tabs)">
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={onboardingCompleted} redirectTo="onboarding">
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="document/new"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="document/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen
          name="document/edit/[id]"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack.Protected>

      <Stack.Protected guard={__DEV__ && onboardingCompleted} redirectTo="onboarding">
        <Stack.Screen name="dev/ui" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
    </Stack>
  );
}
