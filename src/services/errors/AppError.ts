/**
 * Errori applicativi con codice stabile.
 * Le schermate mostrano messaggi localizzati in base al codice, mai il testo tecnico.
 */
export type AppErrorCode =
  | 'DB_OPEN_FAILED'
  | 'DB_MIGRATION_FAILED'
  | 'STORAGE_KEY_UNAVAILABLE'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'PERMISSION_DENIED'
  | 'LIMIT_REACHED'
  | 'UNKNOWN';

export class AppError extends Error {
  readonly code: AppErrorCode;
  override readonly cause?: unknown;
  readonly details?: Record<string, unknown>;

  constructor(
    code: AppErrorCode,
    message?: string,
    options?: { cause?: unknown; details?: Record<string, unknown> },
  ) {
    super(message ?? code);
    this.name = 'AppError';
    this.code = code;
    this.cause = options?.cause;
    this.details = options?.details;
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

/** Normalizza qualsiasi valore lanciato in un AppError, preservando la causa originale. */
export function toAppError(value: unknown, fallback: AppErrorCode = 'UNKNOWN'): AppError {
  if (isAppError(value)) return value;
  if (value instanceof Error) return new AppError(fallback, value.message, { cause: value });
  return new AppError(fallback, String(value), { cause: value });
}

/** Chiave i18n del messaggio da mostrare all'utente per ciascun codice. */
export const errorMessageKey = {
  DB_OPEN_FAILED: 'errors.dbOpenBody',
  DB_MIGRATION_FAILED: 'errors.dbOpenBody',
  STORAGE_KEY_UNAVAILABLE: 'errors.storageKey',
  NOT_FOUND: 'errors.notFound',
  VALIDATION: 'errors.validation',
  PERMISSION_DENIED: 'errors.permissionDenied',
  LIMIT_REACHED: 'errors.limitReached',
  UNKNOWN: 'errors.unknown',
} as const satisfies Record<AppErrorCode, string>;
