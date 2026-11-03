import { create } from 'zustand';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  message: string;
}

interface UIState {
  theme: 'light' | 'dark';
  currentLocation: { latitude: number; longitude: number } | null;
  locationPermissionGranted: boolean;
  isSettingsOpen: boolean;
  isSOSModalOpen: boolean;
  toasts: ToastItem[];
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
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
  const initialTheme = (localStorage.getItem('travelmate_theme') as 'light' | 'dark') || 'light';
  if (initialTheme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }

  return {
    theme: initialTheme,
    currentLocation: { latitude: 28.6139, longitude: 77.2090 }, // Default Delhi
    locationPermissionGranted: false,
    isSettingsOpen: false,
    isSOSModalOpen: false,
    toasts: [],

    toggleTheme: () => {
      const nextTheme = get().theme === 'light' ? 'dark' : 'light';
      localStorage.setItem('travelmate_theme', nextTheme);
      if (nextTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      set({ theme: nextTheme });
    },

    setTheme: (theme) => {
      localStorage.setItem('travelmate_theme', theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      set({ theme });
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
