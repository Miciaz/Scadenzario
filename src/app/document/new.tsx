import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, EmptyState, IconButton, Screen } from '@/components/ui';

/** Fase 2: modale segnaposto. Il modulo di inserimento arriva nella Fase 3 (task 3.5). */
export default function NewDocumentScreen() {
  const { t } = useTranslation();
  return (
    <Screen
      title={t('documents.newTitle')}
      headerRight={
        <View style={{ marginBottom: -8 }}>
          <IconButton icon="x" accessibilityLabel={t('common.close')} onPress={() => router.back()} />
        </View>
      }
    >
      <Card>
        <EmptyState icon="edit-3" title={t('common.comingSoon')} description={t('documents.placeholderPhase3')} />
      </Card>
    </Screen>
  );
}
