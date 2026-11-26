import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navbar } from '../components/common/Navbar';
import { SettingsModal } from '../components/common/SettingsModal';
import { DashboardPage } from '../pages/DashboardPage';
import { useUIStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';

vi.mock('../services/api', () => ({
  api: {
    getDashboard: vi.fn(),
    getProactiveFeed: vi.fn(),
    getWeatherForecast: vi.fn(),
    getDestinationRecommendations: vi.fn(),
    getSafetyHub: vi.fn(),
    getExpenses: vi.fn(),
    getHealth: vi.fn(),
    logout: vi.fn(),
  },
}));

const mockedApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const renderWithProviders = (ui: React.ReactElement, initialEntries = ['/']) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
};

describe('Part 4 UI/UX Redesign, Theme System & Dashboard Data Integrity', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    useUIStore.setState({
      theme: 'light',
      resolvedTheme: 'light',
      isSettingsOpen: false,
      isSOSModalOpen: false,
      toasts: [],
    });
    useAuthStore.setState({
      isAuthenticated: true,
      token: 'test-token',
      user: {
        id: 1,
        email: 'traveler@example.com',
        full_name: 'Rohan Sharma',
        role: 'traveler',
      },
    });
  });

  describe('Theme Switching & Persistence (Light / Dark / System)', () => {
    it('switches between Light, Dark, and System in Navbar and persists in localStorage', () => {
      renderWithProviders(<Navbar />);

      const darkBtn = screen.getByRole('button', { name: /Use Dark theme/i });
      fireEvent.click(darkBtn);

      expect(useUIStore.getState().theme).toBe('dark');
      expect(useUIStore.getState().resolvedTheme).toBe('dark');
      expect(localStorage.getItem('travelmate_theme')).toBe('dark');
      expect(document.documentElement.classList.contains('dark')).toBe(true);

      const lightBtn = screen.getByRole('button', { name: /Use Light theme/i });
      fireEvent.click(lightBtn);

      expect(useUIStore.getState().theme).toBe('light');
      expect(useUIStore.getState().resolvedTheme).toBe('light');
      expect(localStorage.getItem('travelmate_theme')).toBe('light');
      expect(document.documentElement.classList.contains('dark')).toBe(false);

      const systemBtn = screen.getByRole('button', { name: /Use System theme/i });
      fireEvent.click(systemBtn);

      expect(useUIStore.getState().theme).toBe('system');
      expect(localStorage.getItem('travelmate_theme')).toBe('system');
    });

    it('exposes Light, Dark, and System theme controls inside SettingsModal', async () => {
      mockedApi.getHealth.mockResolvedValue({ status: 'healthy', integrations: {} });
      useUIStore.setState({ isSettingsOpen: true });

      renderWithProviders(<SettingsModal />);

      await waitFor(() => {
        expect(screen.getByText(/Live Integration Health Status/i)).toBeInTheDocument();
      });

      const selector = screen.getByRole('group', { name: /Settings theme selector/i });
      expect(selector).toBeInTheDocument();

      const darkBtn = screen.getByRole('button', { name: /Set Dark theme/i });
      fireEvent.click(darkBtn);
      expect(darkBtn).toHaveAttribute('aria-pressed', 'true');
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(localStorage.getItem('travelmate_theme')).toBe('dark');
    });

    it('toggles Light and Dark mode from the mobile Navbar quick toggle', () => {
      renderWithProviders(<Navbar />);

      const toDarkBtn = screen.getByRole('button', { name: /Switch to dark mode/i });
      fireEvent.click(toDarkBtn);

      expect(useUIStore.getState().theme).toBe('dark');
      expect(useUIStore.getState().resolvedTheme).toBe('dark');
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(localStorage.getItem('travelmate_theme')).toBe('dark');

      const toLightBtn = screen.getByRole('button', { name: /Switch to light mode/i });
      fireEvent.click(toLightBtn);

      expect(useUIStore.getState().theme).toBe('light');
      expect(useUIStore.getState().resolvedTheme).toBe('light');
      expect(document.documentElement.classList.contains('dark')).toBe(false);
      expect(localStorage.getItem('travelmate_theme')).toBe('light');
    });

    it('resolves System theme using prefers-color-scheme media query', () => {
      const originalMatchMedia = window.matchMedia;
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-color-scheme: dark)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      try {
        useUIStore.getState().setTheme('system');
        expect(useUIStore.getState().theme).toBe('system');
        expect(useUIStore.getState().resolvedTheme).toBe('dark');
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(document.documentElement.getAttribute('data-theme')).toBe('system');
      } finally {
        window.matchMedia = originalMatchMedia;
      }
    });
  });

  describe('Navbar Unauthenticated & Authenticated Mobile Drawer', () => {
    it('shows Sign In and Create Account in mobile drawer when logged out', () => {
      useAuthStore.setState({ isAuthenticated: false, token: null, user: null });
      renderWithProviders(<Navbar />);

      fireEvent.click(screen.getByRole('button', { name: /Open menu/i }));
      const drawer = screen.getByTestId('mobile-nav-drawer');
      expect(drawer).toHaveTextContent('Sign In');
      expect(drawer).toHaveTextContent('Create Account');
      expect(drawer).not.toHaveTextContent('Logout');
    });
  });

  describe('Dashboard Real Data & Empty States', () => {
    it('renders honest empty states when user has no trips or activity', async () => {
      mockedApi.getDashboard.mockResolvedValue({
        user_name: 'Rohan Sharma',
        stats: {
          total_trips: 0,
          upcoming_trips_count: 0,
          completed_trips_count: 0,
          saved_places_count: 0,
          total_spent_inr: 0,
          currency: 'INR',
        },
        recent_trips: [],
      });
      mockedApi.getProactiveFeed.mockResolvedValue(null);
      mockedApi.getWeatherForecast.mockResolvedValue(null);
      mockedApi.getDestinationRecommendations.mockResolvedValue([]);
      mockedApi.getSafetyHub.mockResolvedValue(null);
      mockedApi.getExpenses.mockResolvedValue([]);

      renderWithProviders(<DashboardPage />);

      await waitFor(() => {
        expect(screen.getByText('No Saved Trips Yet')).toBeInTheDocument();
        expect(screen.getByText('No Recent Activity')).toBeInTheDocument();
      });

      // Ensure fake hardcoded 94/100 safety score is NOT present
      expect(screen.queryByText('94 / 100')).not.toBeInTheDocument();
    });

    it('renders real weather summary, safety info, and recommendations from backend', async () => {
      mockedApi.getDashboard.mockResolvedValue({
        user_name: 'Rohan Sharma',
        stats: {
          total_trips: 1,
          upcoming_trips_count: 1,
          completed_trips_count: 0,
          saved_places_count: 2,
          total_spent_inr: 1200,
          currency: 'INR',
        },
        recent_trips: [
          {
            id: 5,
            title: 'Jaipur Weekend',
            destination: 'Jaipur',
            start_date: '2026-12-01',
            end_date: '2026-12-03',
            status: 'planning',
            total_budget: 15000,
          },
        ],
      });
      mockedApi.getProactiveFeed.mockResolvedValue({
        unread_count: 1,
        alerts: [],
        daily_insight: 'Great weather expected.',
      });
      mockedApi.getWeatherForecast.mockResolvedValue({
        destination: 'Jaipur, Rajasthan',
        latitude: 26.91,
        longitude: 75.78,
        current: {
          temperature_c: 26,
          feels_like_c: 27,
          humidity_percent: 40,
          wind_speed_kmh: 10,
          condition: 'Sunny',
          condition_code: 0,
          is_day: true,
          uv_index: 5,
        },
        daily_forecast: [],
        alerts: [],
        ai_recommendations: 'Morning sightseeing ideal.',
        packing_suggestions: [],
      });
      mockedApi.getDestinationRecommendations.mockResolvedValue([
        { id: 1, name: 'Udaipur', tagline: 'City of Lakes' },
      ]);
      mockedApi.getSafetyHub.mockResolvedValue({
        user_location: { latitude: 28.61, longitude: 77.2 },
        status: 'SAFE',
        location_safety_score: 91,
        safety_advisory: 'Normal travel conditions.',
        emergency_ai_guidance: 'Dial 112 in emergency.',
        hospitals: [],
        police_stations: [],
        helplines: [],
      });
      mockedApi.getExpenses.mockResolvedValue([
        {
          id: 11,
          category: 'food',
          amount: 1200,
          currency: 'INR',
          description: 'Heritage Dinner',
          date: '2026-11-26',
          payment_method: 'upi',
        },
      ]);

      renderWithProviders(<DashboardPage />);

      await waitFor(() => {
        expect(screen.getByText('Jaipur, Rajasthan')).toBeInTheDocument();
        expect(screen.getByText('26°C')).toBeInTheDocument();
        expect(screen.getByText('SAFE (91/100)')).toBeInTheDocument();
        expect(screen.getByText('Udaipur')).toBeInTheDocument();
        expect(screen.getByText(/Expense logged: Heritage Dinner/i)).toBeInTheDocument();
      });
    });
  });
});
