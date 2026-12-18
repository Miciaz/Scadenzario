import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Card, EmptyState, Screen } from '@/components/ui';

/** Fase 2: struttura e stato vuoto. Lista, ricerca e filtri arrivano nella Fase 3. */
export default function DocumentsTab() {
  const { t } = useTranslation();
  return (
    <Screen title={t('documents.title')}>
      <Card>
        <EmptyState
          icon="folder"
          title={t('documents.emptyTitle')}
          description={t('documents.emptyDescription')}
          actionLabel={t('documents.emptyAction')}
          onAction={() => router.push('/document/new')}
        />
      </Card>
    </Screen>
  );
}
