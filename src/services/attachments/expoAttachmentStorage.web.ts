import { AppError } from '@/services/errors';

import type { AttachmentStorage } from './AttachmentStorage';

/** Anteprima web (solo sviluppo): nessun file system, gli allegati non sono disponibili. */
export const expoAttachmentStorage: AttachmentStorage = {
  available: false,
  async importFile() {
    throw new AppError('UNKNOWN', 'Allegati non disponibili sul web');
  },
  async remove() {},
  async discardTemporary() {},
  async listStoredNames() {
    return [];
  },
  uriFor() {
    return '';
  },
};
