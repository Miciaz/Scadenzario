import {
  DEFAULT_SETTINGS,
  type SettingsRepository,
} from '@/data/repositories/SettingsRepository';

import { useSettingsStore } from './settingsStore';

function fakeRepository(overrides: Partial<SettingsRepository> = {}): SettingsRepository {
  return {
    getAll: jest.fn(async () => ({ ...DEFAULT_SETTINGS, displayName: 'Luca' })),
    set: jest.fn(async () => undefined),
    ...overrides,
  };
}

beforeEach(() => {
  useSettingsStore.setState({ settings: DEFAULT_SETTINGS, hydrated: false, repository: null });
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('settingsStore', () => {
  it('si idrata dal repository', async () => {
    await useSettingsStore.getState().hydrate(fakeRepository());
    const state = useSettingsStore.getState();
    expect(state.hydrated).toBe(true);
    expect(state.settings.displayName).toBe('Luca');
  });

  it('aggiorna e salva un valore', async () => {
    const repo = fakeRepository();
    await useSettingsStore.getState().hydrate(repo);
    const ok = await useSettingsStore.getState().update('onboardingCompleted', true);
    expect(ok).toBe(true);
    expect(repo.set).toHaveBeenCalledWith('onboardingCompleted', true);
    expect(useSettingsStore.getState().settings.onboardingCompleted).toBe(true);
  });

  it('ripristina il valore precedente se il salvataggio fallisce', async () => {
    const repo = fakeRepository({
      set: jest.fn(async () => {
        throw new Error('disk full');
      }),
    });
    await useSettingsStore.getState().hydrate(repo);
    const ok = await useSettingsStore.getState().update('displayName', 'Marco');
    expect(ok).toBe(false);
    expect(useSettingsStore.getState().settings.displayName).toBe('Luca');
  });
});
