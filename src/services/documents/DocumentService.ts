import type { CategoryRepository } from '@/data/repositories/CategoryRepository';
import type { DocumentRepository } from '@/data/repositories/DocumentRepository';
import {
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS_PER_DOCUMENT,
  attachmentFormat,
  storedNameFor,
} from '@/domain/attachments';
import type { Attachment, Category, DocumentDetails, DocumentListItem } from '@/domain/models';
import type { DocumentInput } from '@/domain/validation';
import { AppError, logger, toAppError } from '@/services/errors';

import type { AttachmentStorage } from '../attachments/AttachmentStorage';

/** File scelto dall'utente e non ancora salvato (copia temporanea nella cache dell'app). */
export interface PendingAttachment {
  /** Identificativo locale, solo per l'interfaccia. */
  key: string;
  uri: string;
  name: string | null;
  mimeType: string;
  sizeBytes: number | null;
}

export interface AttachmentChanges {
  add: PendingAttachment[];
  removeIds: string[];
}

export interface SaveResult {
  document: DocumentDetails;
  /** Allegati che non è stato possibile salvare (il documento è comunque salvato). */
  failedAttachments: number;
}

export interface DocumentService {
  list(): Promise<DocumentListItem[]>;
  get(id: string): Promise<DocumentDetails | null>;
  count(): Promise<number>;
  listCategories(): Promise<Category[]>;
  listHolderNames(): Promise<string[]>;
  create(input: DocumentInput, attachments?: PendingAttachment[]): Promise<SaveResult>;
  update(id: string, input: DocumentInput, changes?: AttachmentChanges): Promise<SaveResult>;
  /** Eliminazione definitiva: dati, promemoria e file allegati. */
  remove(id: string): Promise<void>;
  attachmentUri(attachment: Attachment): string;
  /** Cancella le copie temporanee di allegati scelti e poi scartati. */
  discardPending(attachments: PendingAttachment[]): Promise<void>;
  /** Cancella i file senza riga nel database (es. eliminazioni interrotte). */
  cleanupOrphanFiles(): Promise<number>;
  readonly attachmentsAvailable: boolean;
}

interface Deps {
  documents: DocumentRepository;
  categories: CategoryRepository;
  storage: AttachmentStorage;
  newId: () => string;
}

/** Controlli sull'allegato prima di copiarlo: formato supportato e dimensione massima. */
export function checkPendingAttachment(file: Pick<PendingAttachment, 'mimeType' | 'sizeBytes'>): void {
  if (!attachmentFormat(file.mimeType)) {
    throw new AppError('VALIDATION', `Formato non supportato: ${file.mimeType}`, { details: { reason: 'format' } });
  }
  if (file.sizeBytes !== null && file.sizeBytes > MAX_ATTACHMENT_BYTES) {
    throw new AppError('VALIDATION', 'Allegato troppo grande', { details: { reason: 'size' } });
  }
}

export function createDocumentService({ documents, categories, storage, newId }: Deps): DocumentService {
  /** Salva gli allegati uno per uno: un file non valido non blocca gli altri né il documento. */
  async function importAttachments(documentId: string, pending: PendingAttachment[]): Promise<number> {
    let failed = 0;
    for (const file of pending) {
      let storedName: string | null = null;
      try {
        checkPendingAttachment(file);
        const format = attachmentFormat(file.mimeType);
        storedName = storedNameFor(newId(), file.mimeType);
        const { sizeBytes } = await storage.importFile(file.uri, storedName);
        if (sizeBytes > MAX_ATTACHMENT_BYTES) throw new AppError('VALIDATION', 'Allegato troppo grande');
        await documents.addAttachment(documentId, {
          kind: format?.kind ?? 'image',
          storedName,
          originalName: file.name,
          mimeType: file.mimeType,
          sizeBytes,
          encrypted: false,
        });
      } catch (error) {
        failed += 1;
        logger.warn('Allegato non salvato', { error: toAppError(error).code });
        // Nessun file senza riga nel database: si rimuove la copia appena fatta.
        if (storedName) await storage.remove(storedName).catch(() => undefined);
        await storage.discardTemporary(file.uri).catch(() => undefined);
      }
    }
    return failed;
  }

  async function removeFiles(storedNames: string[]): Promise<void> {
    for (const name of storedNames) {
      try {
        await storage.remove(name);
      } catch (error) {
        // Resterà un file orfano: verrà cancellato dalla pulizia all'avvio successivo.
        logger.warn('File allegato non cancellato', { error: toAppError(error).code });
      }
    }
  }

  function assertAttachmentLimit(existing: number, adding: number): void {
    if (existing + adding > MAX_ATTACHMENTS_PER_DOCUMENT) {
      throw new AppError('VALIDATION', 'Troppi allegati', { details: { reason: 'tooManyAttachments' } });
    }
  }

  return {
    attachmentsAvailable: storage.available,
    list: () => documents.list(),
    get: (id) => documents.get(id),
    count: () => documents.count(),
    listCategories: () => categories.list(),
    listHolderNames: () => documents.listHolderNames(),

    async create(input, attachments = []) {
      assertAttachmentLimit(0, attachments.length);
      const created = await documents.create(input);
      const failedAttachments = attachments.length ? await importAttachments(created.id, attachments) : 0;
      const document = attachments.length ? ((await documents.get(created.id)) as DocumentDetails) : created;
      return { document, failedAttachments };
    },

    async update(id, input, changes = { add: [], removeIds: [] }) {
      const current = await documents.get(id);
      if (!current) throw new AppError('NOT_FOUND', `Documento inesistente: ${id}`);
      const remaining = current.attachments.filter((a) => !changes.removeIds.includes(a.id)).length;
      assertAttachmentLimit(remaining, changes.add.length);

      await documents.update(id, input);
      const removed: string[] = [];
      for (const attachmentId of changes.removeIds) {
        const storedName = await documents.removeAttachment(attachmentId);
        if (storedName) removed.push(storedName);
      }
      await removeFiles(removed);
      const failedAttachments = await importAttachments(id, changes.add);
      return { document: (await documents.get(id)) as DocumentDetails, failedAttachments };
    },

    async remove(id) {
      // Prima il database (atomico), poi i file: se l'app si chiude a metà restano solo file orfani,
      // che la pulizia all'avvio elimina. Mai righe che puntano a file inesistenti.
      const { storedNames } = await documents.remove(id);
      await removeFiles(storedNames);
    },

    attachmentUri: (attachment) => storage.uriFor(attachment.storedName),

    async discardPending(attachments) {
      for (const file of attachments) await storage.discardTemporary(file.uri).catch(() => undefined);
    },

    async cleanupOrphanFiles() {
      if (!storage.available) return 0;
      const known = new Set(await documents.listStoredNames());
      const orphans = (await storage.listStoredNames()).filter((name) => !known.has(name));
      await removeFiles(orphans);
      if (orphans.length) logger.info('File allegati orfani rimossi', { count: orphans.length });
      return orphans.length;
    },
  };
}
