import { create } from 'zustand';

import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type SettingKey,
  type SettingsRepository,
} from '@/data/repositories/SettingsRepository';
import { reportError } from '@/services/errors';

interface SettingsState {
  settings: AppSettings;
  hydrated: boolean;
  repository: SettingsRepository | null;
  hydrate(repository: SettingsRepository): Promise<void>;
  /** Aggiornamento ottimistico: in caso di errore di scrittura il valore precedente viene ripristinato. */
  update<K extends SettingKey>(key: K, value: AppSettings[K]): Promise<boolean>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  hydrated: false,
  repository: null,

  async hydrate(repository) {
    const settings = await repository.getAll();
    set({ settings, hydrated: true, repository });
  },

  async update(key, value) {
    const { repository, settings } = get();
    if (!repository) throw new Error('Impostazioni non inizializzate');
    const previous = settings[key];
    set({ settings: { ...settings, [key]: value } });
    try {
      await repository.set(key, value);
      return true;
    } catch (error) {
      set({ settings: { ...get().settings, [key]: previous } });
      reportError(error, `settings.update(${key})`);
      return false;
    }
  },
}));

/** Selettore comodo per un singolo valore. */
export function useSetting<K extends SettingKey>(key: K): AppSettings[K] {
  return useSettingsStore((s) => s.settings[key]);
}
