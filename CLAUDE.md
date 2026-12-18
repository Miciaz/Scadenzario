# Istruzioni per Claude — Scadenzario

Leggi anche `AGENTS.md` (regole Expo generali).

## Modo di lavorare
- Il progetto procede per fasi approvate dall'utente: non iniziare la fase successiva, non pubblicare
  e non creare build di produzione senza approvazione esplicita.
- Lavora per piccoli incrementi verificati. Prima di dichiarare finito: `npm run typecheck`, `npm run lint`, `npm test`.
- Comunicazione e testi dell'interfaccia in italiano; ogni nuovo testo va in `src/i18n/locales/it.ts` **e** `en.ts`.

## Convenzioni
- Le route in `src/app/` sono sottili: la logica sta in `src/features/`, `src/domain/`, `src/services/`.
- `src/domain/` è TypeScript puro (niente import da React Native/Expo): è la parte più testata.
- Date di emissione/scadenza: stringhe `YYYY-MM-DD` (data di calendario locale), mai timestamp.
- Accesso al database solo tramite repository e l'interfaccia `SqlDatabase` (`src/data/db/types.ts`).
  Le migrazioni rilasciate non si modificano: se ne aggiunge una nuova.
- Errori: lanciare `AppError` con un codice; gli errori non bloccanti passano da `reportError`.
- Colori, spaziature e tipografia solo dai token di `src/theme`. Testi tramite il componente `Text`.
- Componenti con sola icona: `accessibilityLabel` obbligatorio; area tattile minima 48dp.

## Test
- `*.test.ts` → progetto Jest "unit" (Node, con SQLite in memoria da `test/nodeSqlite.ts`).
- `*.test.tsx` → progetto Jest "ui" (jest-expo). In Testing Library 14 `render`, `renderRouter`
  e `fireEvent` sono asincroni: vanno sempre attesi con `await`.
- Non mettere test dentro `src/app/` (ogni file lì diventa una route).
- In `test/setup-ui.ts` ci sono i mock condivisi: calendario nativo (`DateTimePickerAndroid.open`),
  archivio allegati in memoria (`test/memoryStorage.ts`) e UUID. Nei test di flusso evitare `waitFor`
  con callback asincrone: si attende un segnale dell'interfaccia (testo o percorso).
