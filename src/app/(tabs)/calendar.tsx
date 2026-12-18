import { useTranslation } from 'react-i18next';

import { Card, EmptyState, Screen } from '@/components/ui';

/** Fase 2: segnaposto. Il calendario mensile arriva nella Fase 5. */
export default function CalendarTab() {
  const { t } = useTranslation();
  return (
    <Screen title={t('calendar.title')}>
      <Card>
        <EmptyState icon="calendar" title={t('common.comingSoon')} description={t('calendar.placeholder')} />
      </Card>
    </Screen>
  );
}
