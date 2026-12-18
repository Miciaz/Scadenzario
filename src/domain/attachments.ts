import type { AttachmentKind } from './models';

/** Dimensione massima di un allegato: abbastanza per foto e scansioni, evita file enormi. */
export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_DOCUMENT = 10;

const EXTENSIONS: Record<string, { ext: string; kind: AttachmentKind }> = {
  'application/pdf': { ext: 'pdf', kind: 'pdf' },
  'image/jpeg': { ext: 'jpg', kind: 'image' },
  'image/jpg': { ext: 'jpg', kind: 'image' },
  'image/png': { ext: 'png', kind: 'image' },
  'image/webp': { ext: 'webp', kind: 'image' },
  'image/heic': { ext: 'heic', kind: 'image' },
  'image/heif': { ext: 'heif', kind: 'image' },
};

const BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
};

/**
 * Tipo MIME affidabile: quello dichiarato se supportato, altrimenti dedotto dall'estensione.
 * null = formato non supportato.
 */
export function resolveMimeType(declared: string | null | undefined, fileName: string | null | undefined): string | null {
  const normalized = declared?.toLowerCase().split(';')[0]?.trim();
  if (normalized && normalized in EXTENSIONS) return normalized;
  const ext = fileName?.toLowerCase().split('.').pop();
  return ext && ext in BY_EXTENSION ? (BY_EXTENSION[ext] as string) : null;
}

export function attachmentFormat(mimeType: string): { ext: string; kind: AttachmentKind } | null {
  return EXTENSIONS[mimeType] ?? null;
}

/** Nome del file salvato: identificativo casuale, nessun dato dell'utente nel nome. */
export function storedNameFor(id: string, mimeType: string): string {
  const format = attachmentFormat(mimeType);
  if (!format) throw new RangeError(`Formato non supportato: ${mimeType}`);
  return `${id}.${format.ext}`;
}

export function formatFileSize(bytes: number, language = 'it'): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 10 ? 0 : 1;
  return `${value.toLocaleString(language, { maximumFractionDigits: digits })} ${units[unit]}`;
}
