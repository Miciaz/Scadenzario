import { toAppError, type AppError } from './AppError';
import { logger } from './logger';

type Listener = (error: AppError) => void;

const listeners = new Set<Listener>();

/**
 * Punto unico di gestione degli errori non bloccanti.
 * Registra l'errore e lo inoltra agli ascoltatori (es. il sistema di toast).
 */
export function reportError(value: unknown, context?: string): AppError {
  const error = toAppError(value);
  logger.error(context ? `${context}: ${error.code}` : error.code, {
    message: error.message,
  });
  listeners.forEach((listener) => listener(error));
  return error;
}

export function subscribeToErrors(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
