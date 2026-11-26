import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import {
  api,
  apiClient,
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
} from '../services/api';
import { useAuthStore } from '../store/authStore';

describe('Authentication Refresh, Single-Flight Retry & Logout', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
    });

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        pathname: '/dashboard',
        href: 'http://localhost:5173/dashboard',
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('stores both access and refresh tokens on login and revokes on logout', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation(async (url: string) => {
      if (url === '/auth/login') {
        return {
          data: {
            access_token: 'access-1',
            refresh_token: 'refresh-1',
            token_type: 'bearer',
            user: {
              id: 7,
              email: 'traveler@example.com',
              full_name: 'Rohan Sharma',
              role: 'traveler',
            },
          },
        } as any;
      }
      if (url === '/auth/logout') {
        return { data: { message: 'Successfully logged out.' } } as any;
      }
      throw new Error(`Unexpected post to ${url}`);
    });

    const res = await useAuthStore.getState().login('traveler@example.com', 'Password123!');
    expect(res.success).toBe(true);
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('access-1');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('refresh-1');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);

    await useAuthStore.getState().logout();
    expect(postSpy).toHaveBeenCalledWith('/auth/logout', { refresh_token: 'refresh-1' });
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('automatically refreshes expired access token once for concurrent 401 requests and retries them', async () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, 'expired-access-token');
    localStorage.setItem(REFRESH_TOKEN_KEY, 'valid-refresh-token');
    useAuthStore.setState({
      token: 'expired-access-token',
      refreshToken: 'valid-refresh-token',
      isAuthenticated: true,
      user: { id: 1, email: 'a@b.com', full_name: 'A B', role: 'traveler' },
    });

    const refreshSpy = vi.spyOn(axios, 'post').mockImplementation(async (url: string) => {
      if (url.endsWith('/auth/refresh')) {
        return {
          data: {
            access_token: 'fresh-access-token',
            refresh_token: 'rotated-refresh-token',
            token_type: 'bearer',
            user: { id: 1, email: 'a@b.com', full_name: 'A B', role: 'traveler' },
          },
        } as any;
      }
      throw new Error(`Unexpected axios.post to ${url}`);
    });

    const adapterSpy = vi.fn(async (config: any) => {
      const authHeader = config.headers?.Authorization || config.headers?.authorization;
      if (authHeader === 'Bearer expired-access-token') {
        const err: any = new Error('Unauthorized');
        err.config = config;
        err.response = { status: 401, data: { detail: 'Token expired' } };
        throw err;
      }
      return {
        data: { ok: true, url: config.url },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    });

    const originalAdapter = apiClient.defaults.adapter;
    apiClient.defaults.adapter = adapterSpy as any;

    try {
      const [r1, r2, r3] = await Promise.all([
        api.getTrips(),
        api.getDashboard(),
        api.getReviews(),
      ]);

      expect(r1).toEqual({ ok: true, url: '/trips' });
      expect(r2).toEqual({ ok: true, url: '/users/dashboard' });
      expect(r3).toEqual({ ok: true, url: '/after-travel/reviews' });

      // Single-flight: only ONE refresh call despite 3 simultaneous 401s
      expect(refreshSpy).toHaveBeenCalledTimes(1);
      expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('fresh-access-token');
      expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('rotated-refresh-token');
      expect(useAuthStore.getState().token).toBe('fresh-access-token');
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });

  it('clears auth state, redirects to login, and avoids infinite loops when refresh fails', async () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, 'expired-access-token');
    localStorage.setItem(REFRESH_TOKEN_KEY, 'revoked-refresh-token');
    useAuthStore.setState({
      token: 'expired-access-token',
      refreshToken: 'revoked-refresh-token',
      isAuthenticated: true,
      user: { id: 1, email: 'a@b.com', full_name: 'A B', role: 'traveler' },
    });

    const refreshSpy = vi.spyOn(axios, 'post').mockRejectedValue({
      response: { status: 401, data: { detail: 'Refresh token has been revoked' } },
    });

    const adapterSpy = vi.fn(async (config: any) => {
      const err: any = new Error('Unauthorized');
      err.config = config;
      err.response = { status: 401, data: { detail: 'Expired' } };
      throw err;
    });

    const originalAdapter = apiClient.defaults.adapter;
    apiClient.defaults.adapter = adapterSpy as any;

    try {
      await expect(api.getMe()).rejects.toBeTruthy();

      expect(refreshSpy).toHaveBeenCalledTimes(1);
      expect(adapterSpy).toHaveBeenCalledTimes(1);
      expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
      expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      expect(useAuthStore.getState().user).toBeNull();
      expect(window.location.href).toContain('/login?session_expired=1');
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });
});
