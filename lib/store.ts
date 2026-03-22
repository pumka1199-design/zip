'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  user: { id: string; username: string } | null;
  login: (user: { id: string; username: string }) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      login: (user) => set({ user }),
      logout: () => set({ user: null }),
    }),
    { name: 'auth-storage' }
  )
);

interface SettingsState {
  selectedModel: string;
  selectedApiKeyId: string | null;
  setModel: (model: string) => void;
  setApiKeyId: (id: string | null) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      selectedModel: 'gemini-3.1-flash-lite-preview',
      selectedApiKeyId: null,
      setModel: (model) => set({ selectedModel: model }),
      setApiKeyId: (id) => set({ selectedApiKeyId: id }),
    }),
    { name: 'settings-storage' }
  )
);
