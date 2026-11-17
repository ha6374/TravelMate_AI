import { create } from 'zustand';
import { User } from '../types';
import { api } from '../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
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
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('travelmate_token'),
  isAuthenticated: !!localStorage.getItem('travelmate_token'),
  isLoading: false,

  login: async (identifier, password, rememberMe = false) => {
    set({ isLoading: true });
    try {
      const data = await api.login(identifier, password, rememberMe);
      localStorage.setItem('travelmate_token', data.access_token);
      set({
        token: data.access_token,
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
      // Continue cleanup
    } finally {
      localStorage.removeItem('travelmate_token');
      set({ user: null, token: null, isAuthenticated: false });
    }
  },

  loadUser: async () => {
    const token = localStorage.getItem('travelmate_token');
    if (!token) {
      set({ user: null, token: null, isAuthenticated: false });
      return;
    }
    try {
      const user = await api.getMe();
      set({ user, isAuthenticated: true });
    } catch (e) {
      localStorage.removeItem('travelmate_token');
      set({ user: null, token: null, isAuthenticated: false });
    }
  },

  updateUser: (updated) => {
    const current = get().user;
    if (current) {
      set({ user: { ...current, ...updated } });
    }
  },
}));
