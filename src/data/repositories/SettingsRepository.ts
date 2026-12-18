import {
  DEFAULT_EXPIRING_THRESHOLD_DAYS,
  DEFAULT_REMINDER_OFFSETS,
  DEFAULT_REMINDER_TIME,
} from '@/config/constants';
import { logger } from '@/services/errors';
import type { ThemePreference } from '@/theme/ThemeProvider';

import type { SqlDatabase } from '../db/types';

export interface AppSettings {
  onboardingCompleted: boolean;
  displayName: string | null;
  themePreference: ThemePreference;
  /** Orario locale 'HH:mm' di invio dei promemoria. */
  reminderTime: string;
  defaultReminderOffsets: number[];
  expiringThresholdDays: number;
  /** Ultimo fuso orario visto: serve a ripianificare le notifiche se cambia. */
  lastTimeZone: string | null;
}

export type SettingKey = keyof AppSettings;

export const DEFAULT_SETTINGS: AppSettings = {
  onboardingCompleted: false,
  displayName: null,
  themePreference: 'system',
  reminderTime: DEFAULT_REMINDER_TIME,
  defaultReminderOffsets: [...DEFAULT_REMINDER_OFFSETS],
  expiringThresholdDays: DEFAULT_EXPIRING_THRESHOLD_DAYS,
  lastTimeZone: null,
};

/** Validatori leggeri: un valore corrotto non deve bloccare l'app, si torna al predefinito. */
const validators: { [K in SettingKey]: (v: unknown) => v is AppSettings[K] } = {
  onboardingCompleted: (v): v is boolean => typeof v === 'boolean',
  displayName: (v): v is string | null => v === null || typeof v === 'string',
  themePreference: (v): v is ThemePreference => v === 'system' || v === 'light' || v === 'dark',
  reminderTime: (v): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
  defaultReminderOffsets: (v): v is number[] =>
    Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 0 && n <= 365),
  expiringThresholdDays: (v): v is number => Number.isInteger(v) && (v as number) > 0,
  lastTimeZone: (v): v is string | null => v === null || typeof v === 'string',
};

export interface SettingsRepository {
  getAll(): Promise<AppSettings>;
  set<K extends SettingKey>(key: K, value: AppSettings[K]): Promise<void>;
}

export function createSettingsRepository(db: SqlDatabase): SettingsRepository {
  return {
    async getAll() {
      const rows = await db.getAllAsync<{ key: string; value: string }>(
        'SELECT key, value FROM settings',
      );
      const result: AppSettings = { ...DEFAULT_SETTINGS, defaultReminderOffsets: [...DEFAULT_SETTINGS.defaultReminderOffsets] };
      for (const row of rows) {
        if (!(row.key in validators)) continue;
        const key = row.key as SettingKey;
        try {
          const parsed: unknown = JSON.parse(row.value);
          if (validators[key](parsed)) {
            (result as unknown as Record<string, unknown>)[key] = parsed;
          } else {
            logger.warn('Impostazione non valida ignorata', { key });
          }
        } catch {
          logger.warn('Impostazione illeggibile ignorata', { key });
        }
      }
      return result;
    },

    async set(key, value) {
      if (!validators[key](value)) {
        throw new Error(`Valore non valido per l'impostazione ${key}`);
      }
      await db.runAsync(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        [key, JSON.stringify(value)],
      );
    },
  };
}
