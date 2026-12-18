import { normalizeReminderOffsets } from '@/domain/documentTypes';
import type {
  Attachment,
  AttachmentKind,
  DocumentDetails,
  DocumentListItem,
  DocumentRecord,
  DocumentTypeKey,
} from '@/domain/models';
import type { DocumentInput } from '@/domain/validation';
import { AppError } from '@/services/errors';

import type { SqlDatabase } from '../db/types';

export interface RepositoryDeps {
  newId: () => string;
  now: () => Date;
}

/** Allegato da registrare: il file è già stato copiato nella cartella privata. */
export interface NewAttachment {
  kind: AttachmentKind;
  storedName: string;
  originalName: string | null;
  mimeType: string;
  sizeBytes: number;
  encrypted: boolean;
}

export interface DocumentRepository {
  list(): Promise<DocumentListItem[]>;
  get(id: string): Promise<DocumentDetails | null>;
  count(): Promise<number>;
  create(input: DocumentInput): Promise<DocumentDetails>;
  update(id: string, input: DocumentInput): Promise<DocumentDetails>;
  /**
   * Elimina documento, promemoria, mappature delle notifiche e righe degli allegati.
   * Restituisce i nomi dei file allegati, che il chiamante deve cancellare dal disco.
   */
  remove(id: string): Promise<{ storedNames: string[] }>;
  addAttachment(documentId: string, attachment: NewAttachment): Promise<Attachment>;
  /** Restituisce il nome del file da cancellare, o null se l'allegato non esiste. */
  removeAttachment(attachmentId: string): Promise<string | null>;
  /** Tutti i nomi dei file registrati: serve alla pulizia dei file orfani. */
  listStoredNames(): Promise<string[]>;
  /** Nomi degli intestatari usati, per i suggerimenti del modulo. */
  listHolderNames(): Promise<string[]>;
}

interface DocumentRow {
  id: string;
  title: string;
  type_key: string;
  category_id: string;
  holder_id: string | null;
  holder_name: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  recurrence_unit: 'month' | 'year' | null;
  recurrence_interval: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  reminder_offsets: string | null;
  attachment_count: number;
}

interface AttachmentRow {
  id: string;
  document_id: string;
  kind: AttachmentKind;
  stored_name: string;
  original_name: string | null;
  mime_type: string;
  size_bytes: number;
  encrypted: number;
  created_at: string;
}

const SELECT_DOCUMENTS = `
  SELECT d.*, h.name AS holder_name,
    (SELECT group_concat(r.offset_days) FROM reminders r WHERE r.document_id = d.id) AS reminder_offsets,
    (SELECT count(*) FROM attachments a WHERE a.document_id = d.id) AS attachment_count
  FROM documents d
  LEFT JOIN holders h ON h.id = d.holder_id`;

function toListItem(row: DocumentRow): DocumentListItem {
  const record: DocumentRecord = {
    id: row.id,
    title: row.title,
    typeKey: row.type_key as DocumentTypeKey,
    categoryId: row.category_id,
    holderId: row.holder_id,
    issueDate: row.issue_date,
    expiryDate: row.expiry_date,
    recurrence:
      row.recurrence_unit && row.recurrence_interval
        ? { unit: row.recurrence_unit, interval: row.recurrence_interval }
        : null,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  return {
    ...record,
    holderName: row.holder_name,
    reminderOffsets: normalizeReminderOffsets(
      row.reminder_offsets ? row.reminder_offsets.split(',').map(Number) : [],
    ),
    attachmentCount: row.attachment_count,
  };
}

function toAttachment(row: AttachmentRow): Attachment {
  return {
    id: row.id,
    documentId: row.document_id,
    kind: row.kind,
    storedName: row.stored_name,
    originalName: row.original_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    encrypted: row.encrypted === 1,
    createdAt: row.created_at,
  };
}

export function createDocumentRepository(db: SqlDatabase, { newId, now }: RepositoryDeps): DocumentRepository {
  /** Intestatario per nome (senza distinzione di maiuscole): lo riusa o lo crea. */
  async function resolveHolderId(name: string | null): Promise<string | null> {
    if (!name) return null;
    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM holders WHERE lower(name) = lower(?) LIMIT 1',
      [name],
    );
    if (existing) return existing.id;
    const id = newId();
    await db.runAsync('INSERT INTO holders (id, name, is_self, created_at) VALUES (?, ?, 0, ?)', [
      id,
      name,
      now().toISOString(),
    ]);
    return id;
  }

  /** Gli intestatari senza documenti non servono più: non si conservano nomi inutilmente. */
  async function pruneHolders(): Promise<void> {
    await db.runAsync(
      `DELETE FROM holders WHERE is_self = 0
         AND id NOT IN (SELECT holder_id FROM documents WHERE holder_id IS NOT NULL)`,
    );
  }

  async function replaceReminders(documentId: string, offsets: readonly number[]): Promise<void> {
    await db.runAsync('DELETE FROM reminders WHERE document_id = ?', [documentId]);
    for (const offset of normalizeReminderOffsets(offsets)) {
      await db.runAsync('INSERT INTO reminders (id, document_id, offset_days) VALUES (?, ?, ?)', [
        newId(),
        documentId,
        offset,
      ]);
    }
  }

  async function assertCategory(categoryId: string): Promise<void> {
    const row = await db.getFirstAsync<{ id: string }>('SELECT id FROM categories WHERE id = ?', [categoryId]);
    if (!row) throw new AppError('VALIDATION', `Categoria inesistente: ${categoryId}`);
  }

  const repo: DocumentRepository = {
    async list() {
      const rows = await db.getAllAsync<DocumentRow>(`${SELECT_DOCUMENTS} ORDER BY d.expiry_date IS NULL, d.expiry_date, d.title`);
      return rows.map(toListItem);
    },

    async get(id) {
      const row = await db.getFirstAsync<DocumentRow>(`${SELECT_DOCUMENTS} WHERE d.id = ?`, [id]);
      if (!row) return null;
      const attachments = await db.getAllAsync<AttachmentRow>(
        'SELECT * FROM attachments WHERE document_id = ? ORDER BY created_at, id',
        [id],
      );
      return { ...toListItem(row), attachments: attachments.map(toAttachment) };
    },

    async count() {
      const row = await db.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM documents');
      return row?.n ?? 0;
    },

    async create(input) {
      const id = newId();
      const timestamp = now().toISOString();
      await assertCategory(input.categoryId);
      await db.withTransactionAsync(async () => {
        const holderId = await resolveHolderId(input.holderName);
        await db.runAsync(
          `INSERT INTO documents (id, title, type_key, category_id, holder_id, issue_date, expiry_date,
             recurrence_unit, recurrence_interval, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?)`,
          [
            id,
            input.title,
            input.typeKey,
            input.categoryId,
            holderId,
            input.issueDate,
            input.expiryDate,
            input.notes,
            timestamp,
            timestamp,
          ],
        );
        await replaceReminders(id, input.expiryDate ? input.reminderOffsets : []);
      });
      return (await repo.get(id)) as DocumentDetails;
    },

    async update(id, input) {
      await assertCategory(input.categoryId);
      await db.withTransactionAsync(async () => {
        const holderId = await resolveHolderId(input.holderName);
        const result = await db.runAsync(
          `UPDATE documents SET title = ?, type_key = ?, category_id = ?, holder_id = ?, issue_date = ?,
             expiry_date = ?, notes = ?, updated_at = ?
           WHERE id = ?`,
          [
            input.title,
            input.typeKey,
            input.categoryId,
            holderId,
            input.issueDate,
            input.expiryDate,
            input.notes,
            now().toISOString(),
            id,
          ],
        );
        if (result.changes === 0) throw new AppError('NOT_FOUND', `Documento inesistente: ${id}`);
        await replaceReminders(id, input.expiryDate ? input.reminderOffsets : []);
        await pruneHolders();
      });
      return (await repo.get(id)) as DocumentDetails;
    },

    async remove(id) {
      let storedNames: string[] = [];
      await db.withTransactionAsync(async () => {
        const rows = await db.getAllAsync<{ stored_name: string }>(
          'SELECT stored_name FROM attachments WHERE document_id = ?',
          [id],
        );
        storedNames = rows.map((r) => r.stored_name);
        // Promemoria, allegati e notifiche pianificate vengono eliminati a cascata.
        const result = await db.runAsync('DELETE FROM documents WHERE id = ?', [id]);
        if (result.changes === 0) throw new AppError('NOT_FOUND', `Documento inesistente: ${id}`);
        await pruneHolders();
      });
      return { storedNames };
    },

    async addAttachment(documentId, a) {
      const row: AttachmentRow = {
        id: newId(),
        document_id: documentId,
        kind: a.kind,
        stored_name: a.storedName,
        original_name: a.originalName,
        mime_type: a.mimeType,
        size_bytes: a.sizeBytes,
        encrypted: a.encrypted ? 1 : 0,
        created_at: now().toISOString(),
      };
      await db.runAsync(
        `INSERT INTO attachments (id, document_id, kind, stored_name, original_name, mime_type, size_bytes, encrypted, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.id,
          row.document_id,
          row.kind,
          row.stored_name,
          row.original_name,
          row.mime_type,
          row.size_bytes,
          row.encrypted,
          row.created_at,
        ],
      );
      return toAttachment(row);
    },

    async removeAttachment(attachmentId) {
      const row = await db.getFirstAsync<{ stored_name: string }>(
        'SELECT stored_name FROM attachments WHERE id = ?',
        [attachmentId],
      );
      if (!row) return null;
      await db.runAsync('DELETE FROM attachments WHERE id = ?', [attachmentId]);
      return row.stored_name;
    },

    async listStoredNames() {
      const rows = await db.getAllAsync<{ stored_name: string }>('SELECT stored_name FROM attachments');
      return rows.map((r) => r.stored_name);
    },

    async listHolderNames() {
      const rows = await db.getAllAsync<{ name: string }>(
        `SELECT h.name FROM holders h
         ORDER BY (SELECT count(*) FROM documents d WHERE d.holder_id = h.id) DESC, h.name`,
      );
      return rows.map((r) => r.name);
    },
  };

  return repo;
}
