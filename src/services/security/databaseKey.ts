import { AppError } from '@/services/errors';

/** Sottoinsieme di expo-secure-store: iniettabile per i test. */
export interface KeyStore {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
}

const KEY_PATTERN = /^[0-9a-f]{64}$/;

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Restituisce la chiave del database (256 bit, esadecimale), creandola al primo avvio.
 *
 * Una chiave nuova si crea SOLO se lo store risponde che non esiste.
 * Se la lettura fallisce (es. Keystore non disponibile) si solleva un errore invece di
 * generarne una nuova: sovrascriverla renderebbe illeggibile l'archivio esistente.
 */
export async function getOrCreateDatabaseKey(
  store: KeyStore,
  storeId: string,
  randomBytes: (n: number) => Uint8Array,
): Promise<string> {
  let existing: string | null;
  try {
    existing = await store.getItemAsync(storeId);
  } catch (cause) {
    throw new AppError('STORAGE_KEY_UNAVAILABLE', 'Lettura della chiave non riuscita', { cause });
  }

  if (existing !== null) {
    if (!KEY_PATTERN.test(existing)) {
      throw new AppError('STORAGE_KEY_UNAVAILABLE', 'Chiave salvata in formato non valido');
    }
    return existing;
  }

  const key = bytesToHex(randomBytes(32));
  try {
    await store.setItemAsync(storeId, key);
  } catch (cause) {
    throw new AppError('STORAGE_KEY_UNAVAILABLE', 'Salvataggio della chiave non riuscito', {
      cause,
    });
  }
  return key;
}

/** Istruzione SQLCipher per una chiave grezza (salta la derivazione PBKDF2, che qui non serve). */
export function sqlCipherKeyPragma(hexKey: string): string {
  if (!KEY_PATTERN.test(hexKey)) throw new AppError('STORAGE_KEY_UNAVAILABLE', 'Chiave non valida');
  return `PRAGMA key = "x'${hexKey}'"`;
}
