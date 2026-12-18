/** Costanti applicative condivise. */

export const DATABASE_NAME = 'scadenzario.db';

/** Chiave in SecureStore (Android Keystore) della chiave di cifratura del database. */
export const DATABASE_KEY_STORE_ID = 'scadenzario.db.key.v1';

/** Soglia predefinita oltre la quale un documento è "in scadenza". */
export const DEFAULT_EXPIRING_THRESHOLD_DAYS = 30;

/** Promemoria predefiniti (giorni prima della scadenza). */
export const DEFAULT_REMINDER_OFFSETS: readonly number[] = [30, 7, 1, 0];

/** Orario locale predefinito di invio dei promemoria. */
export const DEFAULT_REMINDER_TIME = '09:00';
