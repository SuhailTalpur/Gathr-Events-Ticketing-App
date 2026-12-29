import { create } from 'zustand';
import type { AppConfig, User } from '../types.ts';

interface AuthState {
  user: User | null;
  token: string | null; // Kept strictly in JS memory (never localStorage/sessionStorage)
  loading: boolean;
  authModalOpen: boolean;
  authModalReason: string | null;
  setSession: (user: User | null, token: string | null) => void;
  setLoading: (loading: boolean) => void;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  loading: true,
  authModalOpen: false,
  authModalReason: null,
  setSession: (user, token) => set({ user, token, loading: false }),
  setLoading: (loading) => set({ loading }),
  openAuthModal: (reason) => set({ authModalOpen: true, authModalReason: reason || null }),
  closeAuthModal: () => set({ authModalOpen: false, authModalReason: null }),
  clearSession: () => set({ user: null, token: null, loading: false }),
}));

type ThemeMode = 'light' | 'dark';

function applyThemeClass(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  const stored = window.localStorage.getItem('gathr_theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return 'dark';
}

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  initTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: 'dark',
  setMode: (mode) => {
    applyThemeClass(mode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('gathr_theme', mode);
    }
    set({ mode });
  },
  toggleMode: () => {
    const next: ThemeMode = get().mode === 'dark' ? 'light' : 'dark';
    get().setMode(next);
  },
  initTheme: () => {
    const initial = getInitialTheme();
    applyThemeClass(initial);
    set({ mode: initial });
  },
}));

interface ConfigState {
  config: AppConfig;
  loaded: boolean;
  setConfig: (config: AppConfig) => void;
}

export const useConfigStore = create<ConfigState>((set) => ({
  config: {
    stripeEnabled: false,
    googleOAuthEnabled: false,
    cloudinaryEnabled: false,
    mongoEnabled: false,
    smtpEnabled: false,
  },
  loaded: false,
  setConfig: (config) => set({ config, loaded: true }),
}));

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ToastState {
  toasts: ToastMessage[];
  push: (type: ToastMessage['type'], text: string) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (type, text) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, type, text }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
