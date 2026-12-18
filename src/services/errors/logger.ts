/**
 * Logger locale. Nessun invio remoto: l'app non trasmette dati senza consenso.
 * In produzione i log di debug e info sono soppressi; avvisi ed errori restano
 * visibili solo nel logcat del dispositivo, senza dati personali nei messaggi.
 */
type Level = 'debug' | 'info' | 'warn' | 'error';

const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

function write(level: Level, message: string, context?: Record<string, unknown>) {
  if (!isDev && (level === 'debug' || level === 'info')) return;
  const line = `[scadenzario] ${message}`;
  const args = context ? [line, context] : [line];
  console[level === 'debug' ? 'log' : level](...args);
}

export const logger = {
  debug: (m: string, c?: Record<string, unknown>) => write('debug', m, c),
  info: (m: string, c?: Record<string, unknown>) => write('info', m, c),
  warn: (m: string, c?: Record<string, unknown>) => write('warn', m, c),
  error: (m: string, c?: Record<string, unknown>) => write('error', m, c),
};
