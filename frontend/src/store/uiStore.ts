import { create } from 'zustand';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  message: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'travelmate_theme';

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'light' || mode === 'dark') return mode;
  return getSystemTheme();
}

function readStoredThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return 'system';
}

function applyThemeToDocument(mode: ThemeMode): ResolvedTheme {
  const resolved = resolveTheme(mode);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (resolved === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = resolved;
    root.setAttribute('data-theme', mode);
  }
  return resolved;
}

interface UIState {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  currentLocation: { latitude: number; longitude: number } | null;
  locationPermissionGranted: boolean;
  isSettingsOpen: boolean;
  isSOSModalOpen: boolean;
  toasts: ToastItem[];
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setCurrentLocation: (coords: { latitude: number; longitude: number }) => void;
  setLocationPermissionGranted: (granted: boolean) => void;
  openSettings: () => void;
  closeSettings: () => void;
  openSOSModal: () => void;
  closeSOSModal: () => void;
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set, get) => {
  const initialTheme = readStoredThemeMode();
  const initialResolved = applyThemeToDocument(initialTheme);

  if (typeof window !== 'undefined' && window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (get().theme === 'system') {
        const nextResolved = applyThemeToDocument('system');
        set({ resolvedTheme: nextResolved });
      }
    };
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleSystemChange);
    }
  }

  return {
    theme: initialTheme,
    resolvedTheme: initialResolved,
    currentLocation: { latitude: 28.6139, longitude: 77.2090 },
    locationPermissionGranted: false,
    isSettingsOpen: false,
    isSOSModalOpen: false,
    toasts: [],

    toggleTheme: () => {
      const nextTheme: ThemeMode = get().resolvedTheme === 'light' ? 'dark' : 'light';
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      const nextResolved = applyThemeToDocument(nextTheme);
      set({ theme: nextTheme, resolvedTheme: nextResolved });
    },

    setTheme: (theme) => {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
      const nextResolved = applyThemeToDocument(theme);
      set({ theme, resolvedTheme: nextResolved });
    },

    setCurrentLocation: (coords) => set({ currentLocation: coords }),
    setLocationPermissionGranted: (granted) => set({ locationPermissionGranted: granted }),
    openSettings: () => set({ isSettingsOpen: true }),
    closeSettings: () => set({ isSettingsOpen: false }),
    openSOSModal: () => set({ isSOSModalOpen: true }),
    closeSOSModal: () => set({ isSOSModalOpen: false }),

    addToast: (toast) => {
      const id = Math.random().toString(36).substring(2, 9);
      set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
      setTimeout(() => {
        get().removeToast(id);
      }, 4000);
    },

    removeToast: (id) => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    },
  };
});
