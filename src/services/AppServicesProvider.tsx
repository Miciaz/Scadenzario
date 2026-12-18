import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import * as Crypto from 'expo-crypto';

import { openAppDatabase } from '@/data/db/client';
import { useDocumentsStore } from '@/stores/documentsStore';
import { useSettingsStore } from '@/stores/settingsStore';

import { expoAttachmentStorage } from './attachments/expoAttachmentStorage';
import type { AttachmentStorage } from './attachments/AttachmentStorage';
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
  /** Iniettabili nei test. */
  openDatabase?: typeof openAppDatabase;
  storage?: AttachmentStorage;
}

export function AppServicesProvider({ loading, renderError, children, openDatabase, storage }: Props) {
  const [state, setState] = useState<BootState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const services = await bootstrapApp(openDatabase ?? openAppDatabase, {
          newId: Crypto.randomUUID,
          storage: storage ?? expoAttachmentStorage,
        });
        await useSettingsStore.getState().hydrate(services.settings);
        await useDocumentsStore.getState().hydrate(services.documents);
        if (!cancelled) setState({ status: 'ready', services });
        // In background: non rallenta l'avvio.
        services.documents.cleanupOrphanFiles().catch((e) => reportError(e, 'cleanupOrphanFiles'));
      } catch (e) {
        const error = reportError(toAppError(e, 'DB_OPEN_FAILED'), 'bootstrap');
        if (!cancelled) setState({ status: 'error', error });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt, openDatabase, storage]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  if (state.status === 'loading') return <>{loading}</>;
  if (state.status === 'error') return <>{renderError(state.error, retry)}</>;
  return <ServicesContext.Provider value={state.services}>{children}</ServicesContext.Provider>;
}
