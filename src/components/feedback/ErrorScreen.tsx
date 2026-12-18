import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';

import { Button, Icon, Text } from '@/components/ui';
import { useAppTheme } from '@/theme';

interface Props {
  title: string;
  message: string;
  retryLabel: string;
  onRetry: () => void;
}

/** Schermata di errore a tutto schermo, usata per errori bloccanti e dall'ErrorBoundary. */
export function ErrorScreen({ title, message, retryLabel, onRetry }: Props) {
  const { colors, spacing } = useAppTheme();

  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing.xxxl,
          gap: spacing.md,
        }}
      >
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: colors.dangerSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="alert-triangle" size={28} color="danger" />
        </View>
        <Text variant="title" align="center" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="callout" color="textSecondary" align="center">
          {message}
        </Text>
        <View style={{ marginTop: spacing.lg }}>
          <Button label={retryLabel} icon="refresh-cw" onPress={onRetry} />
        </View>
      </View>
    </SafeAreaView>
  );
}
