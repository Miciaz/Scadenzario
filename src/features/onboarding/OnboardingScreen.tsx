import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button, Icon, Text, TextField, type IconName } from '@/components/ui';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAppTheme } from '@/theme';

const STEPS = ['welcome', 'privacy', 'name'] as const;
type Step = (typeof STEPS)[number];

const MAX_NAME_LENGTH = 40;

function Hero({ icon }: { icon: IconName }) {
  const { colors, radius } = useAppTheme();
  return (
    <View
      style={{
        width: 72,
        height: 72,
        borderRadius: radius.xl,
        backgroundColor: colors.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={32} color="accent" />
    </View>
  );
}

function PrivacyPoint({ icon, text }: { icon: IconName; text: string }) {
  const { spacing } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <Icon name={icon} size={18} color="success" />
      <Text variant="bodyStrong" style={{ flex: 1 }}>
        {text}
      </Text>
    </View>
  );
}

function Progress({ index }: { index: number }) {
  const { t } = useTranslation();
  const { colors, spacing } = useAppTheme();
  return (
    <View
      accessible
      accessibilityLabel={t('onboarding.step', { current: index + 1, total: STEPS.length })}
      style={{ flexDirection: 'row', gap: spacing.xs }}
    >
      {STEPS.map((s, i) => (
        <View
          key={s}
          style={{
            height: 4,
            width: i === index ? 24 : 12,
            borderRadius: 2,
            backgroundColor: i <= index ? colors.accent : colors.border,
          }}
        />
      ))}
    </View>
  );
}

/**
 * Introduzione in tre passi. Completandola (o saltandola) si salva `onboardingCompleted`:
 * la guardia di navigazione del layout radice porta allora alla Home.
 * Il permesso per le notifiche sarà chiesto qui, con spiegazione, nella Fase 4.
 */
export function OnboardingScreen() {
  const { t } = useTranslation();
  const { colors, spacing } = useAppTheme();
  const update = useSettingsStore((s) => s.update);
  const [index, setIndex] = useState(0);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const step: Step = STEPS[index] ?? 'welcome';
  const isLast = index === STEPS.length - 1;

  const finish = async () => {
    setSaving(true);
    const trimmed = name.trim().slice(0, MAX_NAME_LENGTH);
    if (trimmed) await update('displayName', trimmed);
    const ok = await update('onboardingCompleted', true);
    if (!ok) setSaving(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView behavior="height" style={{ flex: 1 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: spacing.xl,
            minHeight: 56,
          }}
        >
          {index > 0 ? (
            <Pressable
              onPress={() => setIndex((i) => i - 1)}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              hitSlop={12}
            >
              <Icon name="arrow-left" size={22} color="textSecondary" />
            </Pressable>
          ) : (
            <View />
          )}
          {!isLast ? (
            <Pressable
              onPress={() => setIndex(STEPS.length - 1)}
              accessibilityRole="button"
              hitSlop={12}
              testID="onboarding-skip"
            >
              <Text variant="label" color="textSecondary">
                {t('common.skip')}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View style={{ flex: 1, paddingHorizontal: spacing.xxl, justifyContent: 'center', gap: spacing.xl }}>
          {step === 'welcome' ? (
            <>
              <Hero icon="calendar" />
              <Text variant="display" accessibilityRole="header">
                {t('onboarding.welcomeTitle')}
              </Text>
              <Text variant="body" color="textSecondary">
                {t('onboarding.welcomeBody')}
              </Text>
            </>
          ) : null}

          {step === 'privacy' ? (
            <>
              <Hero icon="shield" />
              <Text variant="display" accessibilityRole="header">
                {t('onboarding.privacyTitle')}
              </Text>
              <Text variant="body" color="textSecondary">
                {t('onboarding.privacyBody')}
              </Text>
              <View style={{ gap: spacing.md, marginTop: spacing.sm }}>
                <PrivacyPoint icon="user-x" text={t('onboarding.privacyPoint1')} />
                <PrivacyPoint icon="wifi-off" text={t('onboarding.privacyPoint2')} />
                <PrivacyPoint icon="lock" text={t('onboarding.privacyPoint3')} />
              </View>
            </>
          ) : null}

          {step === 'name' ? (
            <>
              <Hero icon="smile" />
              <Text variant="display" accessibilityRole="header">
                {t('onboarding.nameTitle')}
              </Text>
              <Text variant="body" color="textSecondary">
                {t('onboarding.nameBody')}
              </Text>
              <TextField
                label={t('onboarding.nameLabel')}
                placeholder={t('onboarding.namePlaceholder')}
                value={name}
                onChangeText={setName}
                maxLength={MAX_NAME_LENGTH}
                autoCapitalize="words"
                autoComplete="given-name"
                returnKeyType="done"
                onSubmitEditing={() => void finish()}
                testID="onboarding-name"
              />
            </>
          ) : null}
        </View>

        <View style={{ paddingHorizontal: spacing.xxl, paddingBottom: spacing.xxl, gap: spacing.xl }}>
          <Progress index={index} />
          <Button
            label={isLast ? t('onboarding.start') : t('common.continue')}
            size="lg"
            fullWidth
            haptic
            loading={saving}
            onPress={() => (isLast ? void finish() : setIndex((i) => i + 1))}
            testID="onboarding-next"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
