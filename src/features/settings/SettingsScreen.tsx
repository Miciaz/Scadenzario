import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, Chip, ListRow, Screen, SectionHeader, TextField } from '@/components/ui';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAppTheme, type ThemePreference } from '@/theme';

const THEME_OPTIONS: { value: ThemePreference; key: 'settings.themeSystem' | 'settings.themeLight' | 'settings.themeDark' }[] = [
  { value: 'system', key: 'settings.themeSystem' },
  { value: 'light', key: 'settings.themeLight' },
  { value: 'dark', key: 'settings.themeDark' },
];

function Divider() {
  const { colors } = useAppTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

function NameField({ initial }: { initial: string | null }) {
  const { t } = useTranslation();
  const update = useSettingsStore((s) => s.update);
  const [name, setName] = useState(initial ?? '');

  const save = () => {
    const trimmed = name.trim();
    const next = trimmed.length > 0 ? trimmed : null;
    if (next !== initial) void update('displayName', next);
  };

  return (
    <TextField
      label={t('settings.name')}
      placeholder={t('settings.nameUnset')}
      value={name}
      onChangeText={setName}
      onBlur={save}
      onSubmitEditing={save}
      maxLength={40}
      autoCapitalize="words"
      returnKeyType="done"
    />
  );
}

export function SettingsScreen() {
  const { t } = useTranslation();
  const { spacing } = useAppTheme();
  const settings = useSettingsStore((s) => s.settings);
  const update = useSettingsStore((s) => s.update);
  const version = Constants.expoConfig?.version ?? '—';

  return (
    <Screen title={t('settings.title')}>
      <View style={{ gap: spacing.xxl }}>
        <View>
          <SectionHeader title={t('settings.sectionGeneral')} />
          <Card style={{ gap: spacing.xl }}>
            {/* La key reimposta il campo se il nome cambia altrove (es. dall'introduzione). */}
            <NameField key={settings.displayName ?? ''} initial={settings.displayName} />
            <View style={{ gap: spacing.sm }}>
              <SectionHeader title={t('settings.theme')} />
              <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
                {THEME_OPTIONS.map((o) => (
                  <Chip
                    key={o.value}
                    label={t(o.key)}
                    selected={settings.themePreference === o.value}
                    onPress={() => void update('themePreference', o.value)}
                  />
                ))}
              </View>
            </View>
          </Card>
        </View>

        <View>
          <SectionHeader title={t('settings.sectionPrivacy')} />
          <Card padding="none">
            <ListRow icon="lock" title={t('settings.privacyInfo')} />
          </Card>
        </View>

        <View>
          <SectionHeader title={t('settings.sectionAbout')} />
          <Card padding="none" style={{ overflow: 'hidden' }}>
            <ListRow icon="info" title={t('common.appName')} subtitle={t('settings.version', { version })} />
            {__DEV__ ? (
              <>
                <Divider />
                <ListRow icon="grid" title={t('settings.devCatalog')} onPress={() => router.push('/dev/ui')} />
                <Divider />
                <ListRow
                  icon="rotate-ccw"
                  title={t('settings.replayOnboarding')}
                  onPress={() => void update('onboardingCompleted', false)}
                />
              </>
            ) : null}
          </Card>
        </View>
      </View>
    </Screen>
  );
}
