import { create } from 'zustand';
import type { UserSettings } from '@/types';

const defaultSettings: UserSettings = {
  avatarUrl: '',
  backgroundUrl: '',
  readingMode: 'scroll',
  theme: 'warm',
  fontSize: 18,
  aiApiKey: '',
  aiApiEndpoint: 'https://api.openai.com/v1/chat/completions',
};

const SETTINGS_KEY = 'reading_app_settings';

export const useSettingsStore = create<UserSettings & {
  updateSettings: (updates: Partial<UserSettings>) => void;
  loadSettings: () => void;
}>((set, get) => ({
  ...defaultSettings,

  updateSettings: (updates) => {
    set((state) => {
      const newSettings = { ...state, ...updates };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
      return newSettings;
    });
  },

  loadSettings: () => {
    try {
      const stored = localStorage.getItem(SETTINGS_KEY);
      if (stored) {
        set({ ...defaultSettings, ...JSON.parse(stored) });
      }
    } catch {
      // ignore
    }
  },
}));