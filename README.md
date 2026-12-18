# Scadenzario

App Android per organizzare documenti personali e familiari e ricevere promemoria prima delle scadenze.
Funziona offline e senza registrazione; i dati restano sul dispositivo in un archivio cifrato (SQLCipher).

- **Stack:** Expo SDK 58 · React Native 0.88 · TypeScript strict · Expo Router · expo-sqlite (SQLCipher) · Zustand · i18next
- **Application ID:** `it.miciazprogrammer.scadenzario` (varianti `.dev` e `.preview` per le build di prova)

## Requisiti

- Node.js 22 o successivo
- Un account Expo (gratuito) per le build EAS
- Un telefono Android per le prove

> L'app usa moduli nativi (SQLCipher, SecureStore): **non funziona in Expo Go**.
> Serve una *development build*, da creare una sola volta e reinstallare solo quando cambiano le dipendenze native.

## Prima configurazione

```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest init
```

`eas init` crea il progetto su Expo e stampa un **project ID**. Poiché `app.config.ts` è dinamico,
il comando non può scriverlo da solo: incollalo nella costante `EAS_PROJECT_ID` di `app.config.ts`.

## Development build sul telefono

```bash
npx eas-cli@latest build --profile development --platform android
```

Al termine EAS mostra un link/QR per scaricare l'APK: installalo sul telefono
(l'app si chiama **Scadenzario (Dev)** e convive con la versione definitiva).

Poi, a ogni sessione di sviluppo, dal computer:

```bash
npm start
```

e apri l'app di sviluppo sul telefono: si collega al server Metro (stessa rete Wi‑Fi;
in alternativa `npx expo start --dev-client --tunnel`).

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm start` | Server di sviluppo per la development build |
| `npm test` | Tutti i test (logica, database, componenti, navigazione) |
| `npm run test:tz` | Test ripetuti con i fusi Europe/Rome, America/New_York, Pacific/Auckland |
| `npm run typecheck` | Controllo TypeScript |
| `npm run lint` | ESLint (configurazione Expo + React Compiler) |
| `npm run web` | Anteprima web **solo per sviluppo** (senza cifratura) |

## Struttura

```
src/
├─ app/            Route di Expo Router (schermate sottili)
├─ features/       Schermate e componenti per funzionalità (dashboard, documents, onboarding, settings)
├─ components/     Design system (ui/), navigazione, feedback di errore
├─ domain/         Modello e regole pure, senza dipendenze da React Native
├─ data/           Database: client SQLCipher, migrazioni, seed, repository
├─ services/       Avvio, documenti e allegati, errori, sicurezza (chiave DB), entitlement
├─ hooks/          Hook condivisi (es. data di oggi aggiornata)
├─ stores/         Stato globale (Zustand)
├─ theme/          Token di design, tema chiaro/scuro
├─ i18n/           Traduzioni (it di riferimento, en) e formattazione
└─ config/         Costanti e feature flag
test/              Utilità di test (SQLite in memoria su node:sqlite, allegati in memoria, mock nativi)
```

## Note di sicurezza

- Chiave del database: 256 bit casuali generati al primo avvio, salvati in Android Keystore (expo-secure-store).
- All'apertura l'app verifica che SQLCipher sia attivo e rifiuta di partire con un archivio non cifrato.
- `allowBackup=false`: nessuna copia automatica su Google Drive.
- Permessi Android rimossi esplicitamente: lettura/scrittura memoria e media, microfono, sveglie esatte, overlay.
- Allegati (foto e PDF) salvati nella memoria interna privata dell'app (`files/attachments`), con nomi casuali:
  nessun dato dell'utente nel nome del file, nessuna cartella pubblica, esclusi dal backup.
  La galleria usa il Photo Picker di sistema (nessun permesso sui media); la fotocamera chiede il permesso
  solo quando si sceglie "Scatta una foto". I dati EXIF (posizione) non vengono letti.
- I PDF si aprono nel visualizzatore scelto dall'utente, che riceve un accesso temporaneo in sola lettura
  a quel solo file; le foto si vedono dentro l'app.
- Eliminando un documento si cancellano definitivamente dati, promemoria e file allegati; all'avvio
  vengono rimossi eventuali file rimasti orfani (es. app chiusa durante un'eliminazione).
- Gli allegati non sono ancora cifrati singolarmente (valutazione prevista nel task 6.5).
