import { Directory, File, Paths } from 'expo-file-system';

import { AppError } from '@/services/errors';

import type { AttachmentStorage } from './AttachmentStorage';

/**
 * File system interno dell'app (Context.getFilesDir su Android): non accessibile ad altre app
 * né dalle cartelle pubbliche, ed escluso dal backup automatico (allowBackup=false).
 */
function attachmentsDirectory(): Directory {
  const dir = new Directory(Paths.document, 'attachments');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export const expoAttachmentStorage: AttachmentStorage = {
  available: true,

  async importFile(sourceUri, storedName) {
    const source = new File(sourceUri);
    if (!source.exists) throw new AppError('NOT_FOUND', 'File scelto non più disponibile');
    const target = new File(attachmentsDirectory(), storedName);
    // Il file scelto è già una copia privata nella cache dell'app: spostarlo evita un duplicato.
    // Se lo spostamento non è possibile (es. URI di un'altra app) si copia.
    try {
      await source.move(target);
    } catch {
      await source.copy(target);
    }
    return { sizeBytes: target.size ?? 0 };
  },

  async remove(storedName) {
    const file = new File(attachmentsDirectory(), storedName);
    if (file.exists) file.delete();
  },

  async discardTemporary(sourceUri) {
    // Solo copie nella cache dell'app: mai file originali dell'utente.
    if (!sourceUri.startsWith(Paths.cache.uri)) return;
    const file = new File(sourceUri);
    if (file.exists) file.delete();
  },

  async listStoredNames() {
    return attachmentsDirectory()
      .list()
      .filter((entry): entry is File => entry instanceof File)
      .map((file) => file.name);
  },

  uriFor(storedName) {
    return new File(attachmentsDirectory(), storedName).uri;
  },
};
