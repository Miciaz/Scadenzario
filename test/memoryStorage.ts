import type { AttachmentStorage } from '@/services/attachments/AttachmentStorage';

/** Archivio allegati in memoria per i test: "cache" = file scelti, "files" = cartella privata. */
export function createMemoryStorage() {
  const cache = new Map<string, number>();
  const files = new Map<string, number>();
  const storage: AttachmentStorage & {
    cache: Map<string, number>;
    files: Map<string, number>;
    failNext: boolean;
    reset(): void;
  } = {
    available: true,
    cache,
    files,
    failNext: false,
    reset() {
      cache.clear();
      files.clear();
      storage.failNext = false;
    },
    async importFile(uri, storedName) {
      if (storage.failNext) {
        storage.failNext = false;
        throw new Error('disk full');
      }
      const size = cache.get(uri);
      if (size === undefined) throw new Error('missing');
      cache.delete(uri);
      files.set(storedName, size);
      return { sizeBytes: size };
    },
    async remove(name) {
      files.delete(name);
    },
    async discardTemporary(uri) {
      cache.delete(uri);
    },
    async listStoredNames() {
      return [...files.keys()];
    },
    uriFor: (name) => `file:///private/${name}`,
  };
  return storage;
}
