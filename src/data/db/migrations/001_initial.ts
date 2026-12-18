import type { Migration } from './index';

/**
 * Schema iniziale.
 * - Date di calendario come TEXT 'YYYY-MM-DD' (vedi domain/models.ts).
 * - Eliminazioni a cascata: eliminare un documento rimuove promemoria, allegati
 *   e mappature delle notifiche (i file e le notifiche di sistema sono gestiti dai servizi).
 */
export const migration001: Migration = {
  version: 1,
  name: 'initial_schema',
  async up(db) {
    await db.execAsync(`
      CREATE TABLE categories (
        id          TEXT PRIMARY KEY NOT NULL,
        system_key  TEXT UNIQUE,
        name        TEXT,
        icon        TEXT NOT NULL,
        color       TEXT,
        sort_order  INTEGER NOT NULL DEFAULT 0,
        created_at  TEXT NOT NULL,
        CHECK (system_key IS NOT NULL OR (name IS NOT NULL AND length(trim(name)) > 0))
      );

      CREATE TABLE holders (
        id          TEXT PRIMARY KEY NOT NULL,
        name        TEXT NOT NULL CHECK (length(trim(name)) > 0),
        is_self     INTEGER NOT NULL DEFAULT 0 CHECK (is_self IN (0, 1)),
        created_at  TEXT NOT NULL
      );

      CREATE TABLE documents (
        id                   TEXT PRIMARY KEY NOT NULL,
        title                TEXT NOT NULL CHECK (length(trim(title)) > 0),
        type_key             TEXT NOT NULL,
        category_id          TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
        holder_id            TEXT REFERENCES holders(id) ON DELETE SET NULL,
        issue_date           TEXT CHECK (issue_date IS NULL OR issue_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
        expiry_date          TEXT CHECK (expiry_date IS NULL OR expiry_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
        recurrence_unit      TEXT CHECK (recurrence_unit IS NULL OR recurrence_unit IN ('month', 'year')),
        recurrence_interval  INTEGER CHECK (recurrence_interval IS NULL OR recurrence_interval > 0),
        notes                TEXT,
        created_at           TEXT NOT NULL,
        updated_at           TEXT NOT NULL,
        CHECK ((recurrence_unit IS NULL) = (recurrence_interval IS NULL))
      );
      CREATE INDEX idx_documents_expiry ON documents(expiry_date);
      CREATE INDEX idx_documents_category ON documents(category_id);
      CREATE INDEX idx_documents_holder ON documents(holder_id);

      CREATE TABLE reminders (
        id           TEXT PRIMARY KEY NOT NULL,
        document_id  TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        offset_days  INTEGER NOT NULL CHECK (offset_days BETWEEN 0 AND 365),
        UNIQUE (document_id, offset_days)
      );

      CREATE TABLE attachments (
        id             TEXT PRIMARY KEY NOT NULL,
        document_id    TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        kind           TEXT NOT NULL CHECK (kind IN ('image', 'pdf')),
        stored_name    TEXT NOT NULL UNIQUE,
        original_name  TEXT,
        mime_type      TEXT NOT NULL,
        size_bytes     INTEGER NOT NULL CHECK (size_bytes >= 0),
        encrypted      INTEGER NOT NULL DEFAULT 0 CHECK (encrypted IN (0, 1)),
        created_at     TEXT NOT NULL
      );
      CREATE INDEX idx_attachments_document ON attachments(document_id);

      CREATE TABLE scheduled_notifications (
        notification_id  TEXT PRIMARY KEY NOT NULL,
        document_id      TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        offset_days      INTEGER NOT NULL,
        fire_at          TEXT NOT NULL
      );
      CREATE INDEX idx_scheduled_document ON scheduled_notifications(document_id);

      CREATE TABLE settings (
        key    TEXT PRIMARY KEY NOT NULL,
        value  TEXT NOT NULL
      );
    `);
  },
};
