import { create } from 'zustand';
import { User } from '../types';
import { api } from '../services/api';

const ACCESS_TOKEN_KEY = 'travelmate_token';
const REFRESH_TOKEN_KEY = 'travelmate_refresh_token';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>;
  register: (payload: {
    full_name: string;
    email: string;
    phone: string;
    password: string;
    confirm_password?: string;
    accept_terms?: boolean;
  }) => Promise<{ success: boolean; message?: string; requiresVerification?: boolean; devInfo?: any; error?: string }>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem(ACCESS_TOKEN_KEY),
  refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  isAuthenticated: !!(localStorage.getItem(ACCESS_TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY)),
  isLoading: false,

  clearAuth: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    set({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  login: async (identifier, password, rememberMe = false) => {
    set({ isLoading: true });
    try {
      const data = await api.login(identifier, password, rememberMe);
      localStorage.setItem(ACCESS_TOKEN_KEY, data.access_token);
      if (data.refresh_token) {
        localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh_token);
      } else {
        localStorage.removeItem(REFRESH_TOKEN_KEY);
      }
      set({
        token: data.access_token,
        refreshToken: data.refresh_token || null,
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
      });
      return { success: true };
    } catch (e: any) {
      set({ isLoading: false });
      const errDetail = e?.response?.data?.detail || 'Invalid credentials. Please verify your details.';
      return { success: false, error: errDetail };
    }
  },

  register: async (payload) => {
    set({ isLoading: true });
    try {
      const data = await api.register(payload);
      set({ isLoading: false });
      return {
        success: true,
        message: data.message,
        requiresVerification: data.requires_verification,
        devInfo: data.dev_info,
      };
    } catch (e: any) {
      set({ isLoading: false });
      const errDetail = e?.response?.data?.detail || 'Registration failed. Please check your information.';
      return { success: false, error: errDetail };
    }
  },

  logout: async () => {
    try {
      await api.logout();
    } catch (e) {
      // Continue local cleanup even if backend session already expired
    } finally {
      get().clearAuth();
    }
  },

  loadUser: async () => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!token && !refreshToken) {
      get().clearAuth();
      return;
    }

    try {
      if (!token && refreshToken && typeof api.refreshToken === 'function') {
        const refData = await api.refreshToken(refreshToken);
        localStorage.setItem(ACCESS_TOKEN_KEY, refData.access_token);
        if (refData.refresh_token) {
          localStorage.setItem(REFRESH_TOKEN_KEY, refData.refresh_token);
        }
        set({
          token: refData.access_token,
          refreshToken: refData.refresh_token || refreshToken,
          user: refData.user || null,
          isAuthenticated: true,
        });
        if (refData.user) return;
      }

      const user = await api.getMe();
      set({
        user,
        token: localStorage.getItem(ACCESS_TOKEN_KEY),
        refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
        isAuthenticated: true,
      });
    } catch (e) {
      get().clearAuth();
    }
  },

  updateUser: (updated) => {
    const current = get().user;
    if (current) {
      set({ user: { ...current, ...updated } });
    }
  },
}));

if (typeof window !== 'undefined') {
  window.addEventListener('travelmate:auth-refreshed', (event: Event) => {
    const customEvent = event as CustomEvent<{
      access_token: string;
      refresh_token?: string | null;
      user?: User;
    }>;
    const { access_token, refresh_token, user } = customEvent.detail || {};
    if (!access_token) return;
    useAuthStore.setState((state) => ({
      token: access_token,
      refreshToken: refresh_token ?? state.refreshToken,
      user: user ?? state.user,
      isAuthenticated: true,
    }));
  });

  window.addEventListener('travelmate:auth-cleared', () => {
    useAuthStore.setState({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
    });
  });
}
