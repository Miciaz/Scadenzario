import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Card, EmptyState, Screen } from '@/components/ui';

/** Fase 2: segnaposto del dettaglio documento (Fase 3, task 3.6). */
export default function DocumentDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <Screen
      title={t('documents.detailTitle')}
      onBack={() => router.back()}
      backLabel={t('common.back')}
    >
      <Card>
        <EmptyState icon="file-text" title={t('common.comingSoon')} description={id} />
      </Card>
    </Screen>
  );
}
