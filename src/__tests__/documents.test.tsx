import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { createMemoryStorage } from '../../test/memoryStorage';
import { createTestDatabase, type TestDatabase } from '../../test/nodeSqlite';
import { configureConnection } from '@/data/db/client.shared';
import { migrate } from '@/data/db/migrations';
import { seedSystemCategories } from '@/data/db/seed';
import { createDocumentRepository } from '@/data/repositories/DocumentRepository';
import { createSettingsRepository, DEFAULT_SETTINGS } from '@/data/repositories/SettingsRepository';
import { addDays, toISODate, toLocalDate } from '@/domain/dates';
import type { DocumentInput } from '@/domain/validation';
import { expoAttachmentStorage } from '@/services/attachments/expoAttachmentStorage';
import { useDocumentsStore } from '@/stores/documentsStore';
import { useSettingsStore } from '@/stores/settingsStore';

/**
 * Flussi completi della gestione documenti sulle route reali, con SQLite in memoria
 * e archivio allegati in memoria (vedi test/setup-ui.ts).
 */
let db: TestDatabase;
const mockOpen = jest.fn<Promise<TestDatabase>, []>();
jest.mock('@/data/db/client', () => ({ openAppDatabase: () => mockOpen() }));

const storage = expoAttachmentStorage as ReturnType<typeof createMemoryStorage>;
const openPicker = DateTimePickerAndroid.open as jest.Mock;

const today = toISODate(new Date());
const inDays = (n: number) => addDays(today, n);

let seq = 0;
const repo = () => createDocumentRepository(db, { newId: () => `seed-${++seq}`, now: () => new Date() });

function doc(title: string, expiryDate: string | null, extra: Partial<DocumentInput> = {}): DocumentInput {
  return {
    title,
    typeKey: 'custom',
    categoryId: 'cat_other',
    holderName: null,
    issueDate: null,
    expiryDate,
    notes: null,
    reminderOffsets: expiryDate ? [7] : [],
    ...extra,
  };
}

/** Il calendario nativo "restituisce" la data indicata. */
function pickDate(value: string) {
  openPicker.mockImplementationOnce(({ onChange }) => onChange({ type: 'set' }, toLocalDate(value)));
}

const count = async (table: string) =>
  (await db.getFirstAsync<{ n: number }>(`SELECT count(*) AS n FROM ${table}`))?.n;

beforeEach(async () => {
  db = createTestDatabase();
  await configureConnection(db);
  await migrate(db);
  await seedSystemCategories(db);
  await createSettingsRepository(db).set('onboardingCompleted', true);
  mockOpen.mockImplementation(async () => db);
  storage.reset();
  openPicker.mockReset();
  useSettingsStore.setState({ settings: DEFAULT_SETTINGS, hydrated: false, repository: null });
  useDocumentsStore.setState({ items: [], categories: [], holderNames: [], loaded: false, service: null });
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  jest.spyOn(console, 'info').mockImplementation(() => undefined);
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  db.close();
  jest.restoreAllMocks();
});

describe('nuovo documento', () => {
  it('compila con le proposte del tipo, salva e lo mostra in Home', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByText('Riepilogo');
    await fireEvent.press(screen.getByLabelText('Aggiungi una nuova scadenza'));
    expect(await screen.findByText('Nuovo documento')).toBeVisible();

    await fireEvent.press(screen.getByLabelText('Passaporto'));
    expect(screen.getByTestId('form-title').props.value).toBe('Passaporto');
    expect(screen.getByLabelText('120 giorni prima')).toBeSelected();

    await fireEvent.changeText(screen.getByTestId('form-holder'), 'Giulia');
    pickDate(inDays(20));
    await fireEvent.press(screen.getByTestId('form-expiry-date'));
    await fireEvent.press(screen.getByTestId('form-save'));

    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(await screen.findByText('Passaporto')).toBeVisible();
    expect(screen.getByText('Tra 20 giorni')).toBeVisible();

    const [saved] = await repo().list();
    expect(saved).toMatchObject({
      title: 'Passaporto',
      typeKey: 'passport',
      categoryId: 'cat_identity',
      holderName: 'Giulia',
      expiryDate: inDays(20),
      reminderOffsets: [120, 60, 30],
    });
  });

  it('segnala i campi mancanti e non salva', async () => {
    await renderRouter('./src/app', { initialUrl: '/document/new' });
    await fireEvent.press(await screen.findByTestId('form-save'));
    expect(await screen.findAllByText('Campo obbligatorio')).toHaveLength(2); // titolo e scadenza
    expect(await count('documents')).toBe(0);
  });

  it('salva un documento senza scadenza e senza promemoria', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByText('Riepilogo');
    await fireEvent.press(screen.getByLabelText('Aggiungi una nuova scadenza'));
    await fireEvent.changeText(await screen.findByTestId('form-title'), 'Garanzia lavatrice');
    await fireEvent(screen.getByTestId('form-has-expiry'), 'valueChange', false);
    expect(screen.queryByText('Promemoria')).toBeNull();
    await fireEvent.press(screen.getByTestId('form-save'));
    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(await screen.findByText('Nessuna scadenza in vista')).toBeVisible();
    expect((await repo().list())[0]).toMatchObject({ expiryDate: null, reminderOffsets: [] });
  });

  it('chiede conferma prima di uscire con modifiche non salvate', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByText('Riepilogo');
    await fireEvent.press(screen.getByLabelText('Aggiungi una nuova scadenza'));
    await fireEvent.changeText(await screen.findByTestId('form-title'), 'Bozza');
    await fireEvent.press(screen.getByTestId('form-close'));

    expect(await screen.findByText('Uscire senza salvare?')).toBeVisible();
    await fireEvent.press(screen.getByText('Annulla'));
    expect(screen).toHavePathname('/document/new');

    await fireEvent.press(screen.getByTestId('form-close'));
    await fireEvent.press(await screen.findByText('Esci senza salvare'));
    await waitFor(() => expect(screen).toHavePathname('/'));
    expect(await count('documents')).toBe(0);
  });

  it('esce senza conferma se non è stato modificato nulla', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByText('Riepilogo');
    await fireEvent.press(screen.getByLabelText('Aggiungi una nuova scadenza'));
    await fireEvent.press(await screen.findByTestId('form-close'));
    await waitFor(() => expect(screen).toHavePathname('/'));
  });
});

describe('Home', () => {
  it('conta scaduti e in scadenza e apre l’elenco filtrato', async () => {
    await repo().create(doc('Patente', inDays(-3)));
    await repo().create(doc('Bollo auto', inDays(0)));
    await repo().create(doc('Assicurazione', inDays(10)));
    await repo().create(doc('Passaporto', inDays(400)));
    await repo().create(doc('Garanzia', null));

    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByLabelText('Scaduti: 1')).toBeVisible();
    expect(screen.getByLabelText('Entro 30 giorni: 2')).toBeVisible();
    expect(screen.getByLabelText('Totali: 5')).toBeVisible();
    // Prossime scadenze: dalla più urgente, senza i documenti privi di scadenza.
    expect(screen.getByText('Scaduto da 3 giorni')).toBeVisible();
    expect(screen.getByText('Scade oggi')).toBeVisible();
    expect(screen.getByText('Tra 13 mesi')).toBeVisible();
    expect(screen.queryByText('Garanzia')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Scaduti: 1'));
    await waitFor(() => expect(screen).toHavePathname('/documents'));
    expect(await screen.findByText('1 documento')).toBeVisible();
    expect(screen.getByText('Patente')).toBeVisible();
  });
});

describe('elenco documenti', () => {
  beforeEach(async () => {
    await repo().create(doc('Assicurazione auto', inDays(10), { categoryId: 'cat_vehicles' }));
    await repo().create(doc('Bollo auto', inDays(-5), { categoryId: 'cat_vehicles' }));
    await repo().create(doc('Carta d’identità', inDays(900), { categoryId: 'cat_identity', holderName: 'Marco' }));
    await repo().create(doc('Garanzia frigorifero', null, { categoryId: 'cat_home' }));
  });

  const titles = () =>
    screen.queryAllByTestId(/^document-row-/).map((row) => within(row).getAllByText(/.+/)[0]?.props.children);

  it('ordina per scadenza, cerca, filtra e azzera i filtri', async () => {
    await renderRouter('./src/app', { initialUrl: '/documents' });
    expect(await screen.findByText('4 documenti')).toBeVisible();
    expect(titles()).toEqual(['Bollo auto', 'Assicurazione auto', 'Carta d’identità', 'Garanzia frigorifero']);

    await fireEvent.changeText(screen.getByTestId('documents-search'), 'AUTO');
    await waitFor(() => expect(screen.getByText('2 documenti')).toBeVisible());

    await fireEvent.press(screen.getByLabelText('Scaduti'));
    await waitFor(() => expect(titles()).toEqual(['Bollo auto']));

    await fireEvent.changeText(screen.getByTestId('documents-search'), 'marco');
    expect(await screen.findByText('Nessun risultato')).toBeVisible();
    await fireEvent.press(screen.getByText('Azzera i filtri'));
    await waitFor(() => expect(screen.getByText('4 documenti')).toBeVisible());
  });

  it('filtra per categoria e cambia ordinamento', async () => {
    await renderRouter('./src/app', { initialUrl: '/documents' });
    await fireEvent.press(await screen.findByLabelText('Veicoli'));
    await waitFor(() => expect(titles()).toEqual(['Bollo auto', 'Assicurazione auto']));

    await fireEvent.press(screen.getByLabelText('Tutte le categorie'));
    await fireEvent.press(screen.getByTestId('documents-sort'));
    expect(await screen.findByText('Ordina: nome')).toBeVisible();
    await waitFor(() =>
      expect(titles()).toEqual(['Assicurazione auto', 'Bollo auto', 'Carta d’identità', 'Garanzia frigorifero']),
    );
  });
});

describe('dettaglio, modifica ed eliminazione', () => {
  it('mostra i dati, modifica il titolo ed elimina tutto definitivamente', async () => {
    const created = await repo().create(
      doc('Assicurazione auto', inDays(45), {
        categoryId: 'cat_vehicles',
        holderName: 'Marco',
        notes: 'Polizza n. 123',
        reminderOffsets: [30, 7],
      }),
    );
    storage.files.set('seed-file.pdf', 2048);
    await repo().addAttachment(created.id, {
      kind: 'pdf',
      storedName: 'seed-file.pdf',
      originalName: 'polizza.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048,
      encrypted: false,
    });

    await renderRouter('./src/app', { initialUrl: '/documents' });
    await fireEvent.press(await screen.findByTestId(`document-row-${created.id}`));
    await waitFor(() => expect(screen).toHavePathname(`/document/${created.id}`));

    expect(await screen.findByText('Polizza n. 123')).toBeVisible();
    expect(screen.getByLabelText('Intestatario: Marco')).toBeVisible();
    expect(screen.getByText('30 giorni prima · 7 giorni prima')).toBeVisible();
    expect(screen.getByText('polizza.pdf')).toBeVisible();

    // Modifica
    await fireEvent.press(screen.getByTestId('detail-edit'));
    expect(await screen.findByText('Modifica documento')).toBeVisible();
    expect(screen.getByTestId('form-title').props.value).toBe('Assicurazione auto');
    await fireEvent.changeText(screen.getByTestId('form-title'), 'Polizza auto');
    await fireEvent.press(screen.getByTestId('form-save'));
    await waitFor(() => expect(screen).toHavePathname(`/document/${created.id}`));
    expect(await screen.findByText('Polizza auto')).toBeVisible();

    // Eliminazione con conferma
    await fireEvent.press(screen.getByTestId('detail-delete'));
    expect(await screen.findByText('Eliminare il documento?')).toBeVisible();
    await fireEvent.press(screen.getByText('Elimina'));
    await waitFor(() => expect(screen).toHavePathname('/documents'));

    expect(await count('documents')).toBe(0);
    expect(await count('attachments')).toBe(0);
    expect(await count('reminders')).toBe(0);
    expect(storage.files.size).toBe(0);
    expect(await screen.findByText('Il tuo archivio è vuoto')).toBeVisible();
  }, 20_000);

  it('mostra un messaggio per un documento inesistente', async () => {
    await renderRouter('./src/app', { initialUrl: '/document/missing' });
    expect(await screen.findAllByText('Documento non trovato')).not.toHaveLength(0);
  });
});
