import { useEffect } from 'react';
import type { ErrorBoundaryProps } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { reportError } from '@/services/errors';

import { ErrorScreen } from './ErrorScreen';

/**
 * Error boundary delle route (esportato dai layout come `ErrorBoundary`).
 * Un errore di rendering mostra una schermata di recupero invece di chiudere l'app.
 */
export function RouteErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { t } = useTranslation();

  useEffect(() => {
    reportError(error, 'render');
  }, [error]);

  return (
    <ErrorScreen
      title={t('errors.genericTitle')}
      message={t('errors.genericBody')}
      retryLabel={t('common.retry')}
      onRetry={() => void retry()}
    />
  );
}
