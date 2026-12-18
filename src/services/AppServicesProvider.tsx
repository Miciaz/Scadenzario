import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { openAppDatabase } from '@/data/db/client';
import { useSettingsStore } from '@/stores/settingsStore';

import { bootstrapApp, type AppServices } from './bootstrap';
import { reportError, toAppError, type AppError } from './errors';

type BootState =
  | { status: 'loading' }
  | { status: 'ready'; services: AppServices }
  | { status: 'error'; error: AppError };

const ServicesContext = createContext<AppServices | null>(null);

export function useAppServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useAppServices usato fuori da AppServicesProvider');
  return services;
}

interface Props {
  /** Schermata mostrata durante l'avvio (di norma resta visibile lo splash nativo). */
  loading: ReactNode;
  /** Schermata di errore bloccante con possibilità di riprovare. */
  renderError: (error: AppError, retry: () => void) => ReactNode;
  children: ReactNode;
  /** Iniettabile nei test. */
  openDatabase?: typeof openAppDatabase;
}

export function AppServicesProvider({ loading, renderError, children, openDatabase }: Props) {
  const [state, setState] = useState<BootState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const services = await bootstrapApp(openDatabase ?? openAppDatabase);
        await useSettingsStore.getState().hydrate(services.settings);
        if (!cancelled) setState({ status: 'ready', services });
      } catch (e) {
        const error = reportError(toAppError(e, 'DB_OPEN_FAILED'), 'bootstrap');
        if (!cancelled) setState({ status: 'error', error });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt, openDatabase]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  if (state.status === 'loading') return <>{loading}</>;
  if (state.status === 'error') return <>{renderError(state.error, retry)}</>;
  return <ServicesContext.Provider value={state.services}>{children}</ServicesContext.Provider>;
}
