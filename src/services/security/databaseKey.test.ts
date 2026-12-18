import { bytesToHex, getOrCreateDatabaseKey, sqlCipherKeyPragma, type KeyStore } from './databaseKey';

function memoryStore(initial: Record<string, string> = {}): KeyStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItemAsync: async (k) => data[k] ?? null,
    setItemAsync: async (k, v) => {
      data[k] = v;
    },
  };
}

const fixedRandom = (n: number) => new Uint8Array(n).fill(0xab);

describe('getOrCreateDatabaseKey', () => {
  it('crea e salva una chiave a 256 bit al primo avvio', async () => {
    const store = memoryStore();
    const key = await getOrCreateDatabaseKey(store, 'k', fixedRandom);
    expect(key).toBe('ab'.repeat(32));
    expect(store.data.k).toBe(key);
  });

  it('riusa la chiave esistente', async () => {
    const existing = '01'.repeat(32);
    const random = jest.fn(fixedRandom);
    const key = await getOrCreateDatabaseKey(memoryStore({ k: existing }), 'k', random);
    expect(key).toBe(existing);
    expect(random).not.toHaveBeenCalled();
  });

  it('non sovrascrive la chiave se la lettura fallisce', async () => {
    const setItemAsync = jest.fn();
    const store: KeyStore = {
      getItemAsync: async () => {
        throw new Error('keystore locked');
      },
      setItemAsync,
    };
    await expect(getOrCreateDatabaseKey(store, 'k', fixedRandom)).rejects.toMatchObject({
      code: 'STORAGE_KEY_UNAVAILABLE',
    });
    expect(setItemAsync).not.toHaveBeenCalled();
  });

  it('rifiuta una chiave salvata corrotta', async () => {
    await expect(
      getOrCreateDatabaseKey(memoryStore({ k: 'xyz' }), 'k', fixedRandom),
    ).rejects.toMatchObject({ code: 'STORAGE_KEY_UNAVAILABLE' });
  });
});

describe('helper', () => {
  it('bytesToHex aggiunge gli zeri iniziali', () => {
    expect(bytesToHex(new Uint8Array([0, 15, 255]))).toBe('000fff');
  });

  it('sqlCipherKeyPragma accetta solo chiavi esadecimali da 64 caratteri', () => {
    expect(sqlCipherKeyPragma('a'.repeat(64))).toBe(`PRAGMA key = "x'${'a'.repeat(64)}'"`);
    expect(() => sqlCipherKeyPragma(`a'; DROP TABLE x; --`)).toThrow();
  });
});
