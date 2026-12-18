import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createTestDatabase, type TestDatabase } from '../../test/nodeSqlite';
import { configureConnection } from '@/data/db/client.shared';
import { migrate } from '@/data/db/migrations';
import { createSettingsRepository, DEFAULT_SETTINGS } from '@/data/repositories/SettingsRepository';
import { useSettingsStore } from '@/stores/settingsStore';

/**
 * Test di navigazione sulle route reali (src/app) con un database SQLite in memoria
 * al posto dell'archivio cifrato, che esiste solo su dispositivo.
 */
let db: TestDatabase;
const mockOpen = jest.fn<Promise<TestDatabase>, []>();

jest.mock('@/data/db/client', () => ({
  openAppDatabase: () => mockOpen(),
}));

beforeEach(() => {
  db = createTestDatabase();
  mockOpen.mockImplementation(async () => {
    await configureConnection(db);
    return db;
  });
  useSettingsStore.setState({ settings: DEFAULT_SETTINGS, hydrated: false, repository: null });
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  db.close();
  jest.restoreAllMocks();
});

async function completeOnboardingInDb(name: string | null = null) {
  await configureConnection(db);
  await migrate(db);
  const repo = createSettingsRepository(db);
  await repo.set('onboardingCompleted', true);
  if (name) await repo.set('displayName', name);
}

describe('primo avvio', () => {
  it('mostra l’introduzione e, al termine, la Home con il nome', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });

    expect(await screen.findByText('Tutte le tue scadenze, sotto controllo')).toBeVisible();

    await fireEvent.press(screen.getByTestId('onboarding-next'));
    expect(await screen.findByText('I tuoi dati restano tuoi')).toBeVisible();

    await fireEvent.press(screen.getByTestId('onboarding-next'));
    await fireEvent.changeText(await screen.findByTestId('onboarding-name'), '  Giulia  ');
    await fireEvent.press(screen.getByTestId('onboarding-next'));

    expect(await screen.findByText(/, Giulia$/)).toBeVisible();
    expect(screen).toHavePathname('/');

    const saved = await createSettingsRepository(db).getAll();
    expect(saved.onboardingCompleted).toBe(true);
    expect(saved.displayName).toBe('Giulia');
  });

  it('"Salta" porta all’ultimo passo e si può concludere senza nome', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await fireEvent.press(await screen.findByTestId('onboarding-skip'));
    expect(await screen.findByText('Come ti chiami?')).toBeVisible();
    await fireEvent.press(screen.getByTestId('onboarding-next'));
    expect(await screen.findByText('Riepilogo')).toBeVisible();
  });
});

describe('navigazione principale', () => {
  beforeEach(async () => {
    await completeOnboardingInDb('Luca');
  });

  it('apre direttamente la Home se l’introduzione è già stata completata', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByText(/, Luca$/)).toBeVisible();
    expect(screen.queryByText('Tutte le tue scadenze, sotto controllo')).toBeNull();
    expect(screen.getByText('Nessuna scadenza, per ora')).toBeVisible();
  });

  it('passa tra le quattro sezioni dalla barra inferiore', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByText('Riepilogo');

    await fireEvent.press(screen.getByTestId('tab-documents'));
    expect(await screen.findByText('Il tuo archivio è vuoto')).toBeVisible();
    expect(screen).toHavePathname('/documents');

    await fireEvent.press(screen.getByTestId('tab-calendar'));
    await waitFor(() => expect(screen).toHavePathname('/calendar'));

    await fireEvent.press(screen.getByTestId('tab-settings'));
    expect(await screen.findByText('Privacy e dati')).toBeVisible();
    expect(screen).toHavePathname('/settings');

    await fireEvent.press(screen.getByTestId('tab-index'));
    await waitFor(() => expect(screen).toHavePathname('/'));
  });

  it('il pulsante "+" apre il modale di nuovo documento', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByText('Riepilogo');
    await fireEvent.press(screen.getByLabelText('Aggiungi una nuova scadenza'));
    await waitFor(() => expect(screen).toHavePathname('/document/new'));
    expect(await screen.findByText('Nuovo documento')).toBeVisible();
  });

  it('il tema scelto nelle impostazioni viene salvato', async () => {
    await renderRouter('./src/app', { initialUrl: '/settings' });
    const dark = await screen.findByLabelText('Scuro');
    await fireEvent.press(dark);
    await waitFor(() => expect(screen.getByLabelText('Scuro')).toBeSelected());
    expect((await createSettingsRepository(db).getAll()).themePreference).toBe('dark');
  });

  it('non permette di tornare all’introduzione dopo averla completata', async () => {
    await renderRouter('./src/app', { initialUrl: '/onboarding' });
    expect(await screen.findByText('Riepilogo')).toBeVisible();
    expect(screen.queryByTestId('onboarding-next')).toBeNull();
  });
});

describe('errori di avvio', () => {
  it('mostra una schermata di errore e permette di riprovare', async () => {
    mockOpen.mockRejectedValueOnce(new Error('file is not a database'));
    await renderRouter('./src/app', { initialUrl: '/' });

    expect(await screen.findByText('Impossibile aprire l’archivio')).toBeVisible();

    await fireEvent.press(screen.getByText('Riprova'));
    expect(await screen.findByText('Tutte le tue scadenze, sotto controllo')).toBeVisible();
  });
});
