import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ChatPage } from '../pages/ChatPage';
import { AfterTravelPage } from '../pages/AfterTravelPage';
import { BudgetPage } from '../pages/BudgetPage';
import { ProfilePage } from '../pages/ProfilePage';
import { Navbar } from '../components/common/Navbar';
import { SettingsModal } from '../components/common/SettingsModal';
import { SOSModal } from '../components/common/SOSModal';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { api } from '../services/api';

vi.mock('../services/api', () => ({
  api: {
    getConversations: vi.fn(),
    createConversation: vi.fn(),
    sendMessage: vi.fn(),
    getTrips: vi.fn(),
    getTripSummary: vi.fn(),
    getPhotos: vi.fn(),
    getReviews: vi.fn(),
    getBudgetSummary: vi.fn(),
    getExpenses: vi.fn(),
    createExpense: vi.fn(),
    updateExpense: vi.fn(),
    deleteExpense: vi.fn(),
    getMe: vi.fn(),
    getPreferences: vi.fn(),
    updatePreferences: vi.fn(),
    updateProfile: vi.fn(),
    getSavedPlaces: vi.fn(),
    deleteSavedPlace: vi.fn(),
    getHealth: vi.fn(),
    updateApiKeys: vi.fn(),
    triggerSOS: vi.fn(),
    shareLocation: vi.fn(),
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

describe('Part 3 Frontend Critical Fixes & Backend Integration', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    useAuthStore.setState({
      isAuthenticated: true,
      token: 'valid-token',
      refreshToken: 'valid-refresh',
      user: {
        id: 10,
        email: 'rohan@example.com',
        full_name: 'Rohan Sharma',
        phone: '+919876543210',
        role: 'traveler',
        is_verified: true,
        is_phone_verified: true,
        created_at: '2026-08-15T10:30:00Z',
      },
      isLoading: false,
    });
    useUIStore.setState({
      isSettingsOpen: false,
      isSOSModalOpen: false,
      toasts: [],
    });
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  describe('Chatbot Conversation Isolation & Error Handling', () => {
    it('loads user conversation dynamically instead of hardcoded id 1 and isolates between users', async () => {
      mockedApi.getConversations
        .mockResolvedValueOnce([
          {
            id: 42,
            title: 'User 10 Trip Chat',
            language: 'en',
            updated_at: '2026-11-26T00:00:00Z',
            messages: [
              { id: 1, role: 'assistant', content: 'Welcome User 10', language: 'en' },
            ],
          },
        ])
        .mockResolvedValueOnce([
          {
            id: 99,
            title: 'User 20 Trip Chat',
            language: 'en',
            updated_at: '2026-11-26T00:00:00Z',
            messages: [
              { id: 2, role: 'assistant', content: 'Welcome User 20', language: 'en' },
            ],
          },
        ]);

      mockedApi.sendMessage.mockResolvedValue({
        id: 3,
        conversation_id: 42,
        role: 'assistant',
        content: 'Real backend AI reply for User 10',
        language: 'en',
      });

      const { rerender } = renderWithProviders(<ChatPage />);

      await waitFor(() => {
        expect(screen.getByText('Welcome User 10')).toBeInTheDocument();
      });

      const input = screen.getByPlaceholderText(/Ask TravelMate AI anything/i);
      fireEvent.change(input, { target: { value: 'Suggest veg restaurants' } });
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));

      await waitFor(() => {
        expect(mockedApi.sendMessage).toHaveBeenCalledWith(42, 'Suggest veg restaurants', 'en', {
          lat: 28.6139,
          lng: 77.209,
        });
        expect(screen.getByText('Real backend AI reply for User 10')).toBeInTheDocument();
      });

      // Switch logged-in user -> User 10 messages must disappear and User 20 conversation loads
      act(() => {
        useAuthStore.setState({
          user: {
            id: 20,
            email: 'priya@example.com',
            full_name: 'Priya Verma',
            role: 'traveler',
          },
        });
      });

      rerender(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <ChatPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.queryByText('Welcome User 10')).not.toBeInTheDocument();
        expect(screen.getByText('Welcome User 20')).toBeInTheDocument();
      });
    });

    it('creates a new conversation when none exist and never displays fake AI reply on error', async () => {
      mockedApi.getConversations.mockResolvedValue([]);
      mockedApi.createConversation.mockResolvedValue({
        id: 77,
        title: 'Travel Exploration',
        language: 'en',
        updated_at: '2026-11-26T00:00:00Z',
        messages: [],
      });
      mockedApi.sendMessage.mockRejectedValue({
        response: { status: 500, data: { detail: 'AI service temporarily unavailable' } },
      });

      renderWithProviders(<ChatPage />);

      await waitFor(() => {
        expect(mockedApi.createConversation).toHaveBeenCalledTimes(1);
      });

      const input = screen.getByPlaceholderText(/Ask TravelMate AI anything/i);
      fireEvent.change(input, { target: { value: 'Hello AI' } });
      fireEvent.click(screen.getByRole('button', { name: /send message/i }));

      await waitFor(() => {
        expect(mockedApi.sendMessage).toHaveBeenCalledWith(77, 'Hello AI', 'en', {
          lat: 28.6139,
          lng: 77.209,
        });
        expect(screen.getByRole('alert')).toHaveTextContent(/AI service temporarily unavailable/i);
      });
      expect(screen.queryByText(/encountered a momentary network error/i)).not.toBeInTheDocument();
    });
  });

  describe('AfterTravelPage Trip Selection & Authorization', () => {
    it('shows trip selection screen without requesting hardcoded trip id 1', async () => {
      mockedApi.getTrips.mockResolvedValue([
        {
          id: 55,
          title: 'Udaipur Heritage Retreat',
          destination: 'Udaipur, Rajasthan',
          start_date: '2026-11-10',
          end_date: '2026-11-13',
          total_budget: 25000,
          budget_currency: 'INR',
          party_type: 'solo',
          group_size: 1,
          status: 'completed',
          days: [],
        },
      ]);
      mockedApi.getReviews.mockResolvedValue([]);
      mockedApi.getTripSummary.mockResolvedValue({
        trip_id: 55,
        title: 'Udaipur Heritage Retreat',
        destination: 'Udaipur, Rajasthan',
        dates: '2026-11-10 to 2026-11-13',
        total_spent: 18000,
        budget_adherence_percent: 72,
        places_visited: [],
        ai_travelogue: 'Lakeside palaces shone brightly.',
        photo_count: 1,
        reviews_count: 0,
        future_trip_recommendations: [
          {
            destination: 'Jodhpur, Rajasthan',
            reason: 'Blue City forts',
            estimated_budget: 'Rs 20,000',
            ideal_duration: '3 Days',
          },
        ],
      });
      mockedApi.getPhotos.mockResolvedValue([]);

      renderWithProviders(<AfterTravelPage />, ['/memories']);

      await waitFor(() => {
        expect(screen.getByText(/Select a Trip for Your After-Travel Summary/i)).toBeInTheDocument();
      });
      expect(mockedApi.getTripSummary).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: /Udaipur Heritage Retreat/i }));

      await waitFor(() => {
        expect(mockedApi.getTripSummary).toHaveBeenCalledWith(55);
        expect(screen.getByText(/Lakeside palaces shone brightly/i)).toBeInTheDocument();
      });

      const planNextLink = screen.getByRole('link', { name: /Plan Next/i });
      expect(planNextLink).toHaveAttribute('href', '/planner?destination=Jodhpur%2C%20Rajasthan');
    });

    it('blocks requesting another user trip id from URL and shows error alert', async () => {
      mockedApi.getTrips.mockResolvedValue([
        {
          id: 55,
          title: 'My Own Trip',
          destination: 'Jaipur',
          start_date: '2026-11-01',
          end_date: '2026-11-03',
          total_budget: 15000,
          budget_currency: 'INR',
          party_type: 'solo',
          group_size: 1,
          status: 'completed',
          days: [],
        },
      ]);
      mockedApi.getReviews.mockResolvedValue([]);

      renderWithProviders(<AfterTravelPage />, ['/memories?trip_id=999']);

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/not found in your account/i);
      });
      expect(mockedApi.getTripSummary).not.toHaveBeenCalled();
    });
  });

  describe('BudgetPage Zero Remaining Bug & Trip Selection', () => {
    it('displays 0 remaining budget accurately when remaining_budget is 0 and passes trip_id', async () => {
      mockedApi.getTrips.mockResolvedValue([
        {
          id: 88,
          title: 'Goa Beach Trip',
          destination: 'Goa',
          start_date: '2026-12-01',
          end_date: '2026-12-04',
          total_budget: 20000,
          budget_currency: 'INR',
          party_type: 'couple',
          group_size: 2,
          status: 'planning',
          days: [],
        },
      ]);
      mockedApi.getBudgetSummary.mockResolvedValue({
        trip_id: 88,
        total_budget: 20000,
        total_spent: 20000,
        remaining_budget: 0,
        currency: 'INR',
        daily_average_spent: 5000,
        is_over_budget: false,
        status_alert: '100% of budget utilized.',
        categories: [],
        money_saving_suggestions: [],
      });
      mockedApi.getExpenses.mockResolvedValue([]);

      renderWithProviders(<BudgetPage />);

      await waitFor(() => {
        expect(mockedApi.getBudgetSummary).toHaveBeenCalledWith(88);
        expect(mockedApi.getExpenses).toHaveBeenCalledWith(88);
        expect(screen.getByTestId('remaining-budget-value')).toHaveTextContent('₹0');
      });
      expect(screen.getByText('0% Remaining')).toBeInTheDocument();
    });
  });

  describe('ProfilePage Backend Data, Preferences & Phone Verification', () => {
    it('displays real registration date, loads/saves preferences, and resets phone verification when phone changes', async () => {
      mockedApi.getMe.mockResolvedValue({
        id: 10,
        email: 'rohan@example.com',
        full_name: 'Rohan Sharma',
        phone: '+919876543210',
        role: 'traveler',
        is_verified: true,
        is_phone_verified: true,
        created_at: '2026-08-15T10:30:00Z',
      });
      mockedApi.getPreferences.mockResolvedValue({
        travel_style: 'backpacker',
        diet_preference: 'vegan',
        default_budget_level: 'budget',
        language: 'hi',
        theme: 'light',
        notifications_enabled: true,
        live_tracking_enabled: false,
      });
      mockedApi.getSavedPlaces.mockResolvedValue([]);
      mockedApi.updateProfile.mockResolvedValue({
        id: 10,
        email: 'rohan@example.com',
        full_name: 'Rohan Updated',
        phone: '+919111222333',
        role: 'traveler',
        is_verified: true,
        is_phone_verified: false,
        created_at: '2026-08-15T10:30:00Z',
      });
      mockedApi.updatePreferences.mockResolvedValue({
        travel_style: 'luxury',
        diet_preference: 'vegetarian',
        default_budget_level: 'moderate',
        language: 'en',
        theme: 'light',
        notifications_enabled: true,
        live_tracking_enabled: true,
      });

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByTestId('member-since-value')).toHaveTextContent(/August 15, 2026/i);
        expect(screen.queryByText('November 2026')).not.toBeInTheDocument();
        expect((screen.getByLabelText(/Preferred Travel Style/i) as HTMLSelectElement).value).toBe('backpacker');
      });

      fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Rohan Updated' } });
      fireEvent.change(screen.getByLabelText(/Mobile Number/i), { target: { value: '9111222333' } });
      fireEvent.click(screen.getByRole('button', { name: /Save Profile Changes/i }));

      await waitFor(() => {
        expect(mockedApi.updateProfile).toHaveBeenCalledWith(
          expect.objectContaining({ full_name: 'Rohan Updated', phone: '9111222333' })
        );
        expect(screen.getByTestId('phone-verification-status')).toHaveTextContent('Unverified');
      });

      fireEvent.change(screen.getByLabelText(/Preferred Travel Style/i), { target: { value: 'luxury' } });
      fireEvent.click(screen.getByRole('button', { name: /Save Travel Preferences/i }));

      await waitFor(() => {
        expect(mockedApi.updatePreferences).toHaveBeenCalledWith(
          expect.objectContaining({ travel_style: 'luxury' })
        );
      });
    });
  });

  describe('SettingsModal Admin Access Control', () => {
    it('hides API key management controls from normal traveler accounts', async () => {
      mockedApi.getHealth.mockResolvedValue({
        status: 'healthy',
        integrations: {
          open_meteo: { provider: 'Open-Meteo', api_key_configured: true },
        },
      });
      useUIStore.setState({ isSettingsOpen: true });

      renderWithProviders(<SettingsModal />);

      await waitFor(() => {
        expect(screen.getByText(/API Key Management Restricted to Administrators/i)).toBeInTheDocument();
      });
      expect(screen.queryByPlaceholderText(/Enter Google Maps server API key/i)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Save & Apply Settings/i })).not.toBeInTheDocument();
    });

    it('allows admin users to submit API keys and handles 403 errors honestly without local cache', async () => {
      useAuthStore.setState({
        isAuthenticated: true,
        user: { id: 1, email: 'admin@travelmate.ai', full_name: 'Admin', role: 'admin' },
      });
      mockedApi.getHealth.mockResolvedValue({ status: 'healthy', integrations: {} });
      mockedApi.updateApiKeys.mockRejectedValue({ response: { status: 403, data: { detail: 'Forbidden' } } });
      useUIStore.setState({ isSettingsOpen: true });

      renderWithProviders(<SettingsModal />);

      const mapsInput = await screen.findByPlaceholderText(/Enter Google Maps server API key/i);
      fireEvent.change(mapsInput, { target: { value: 'AIzaTestSecret123' } });
      fireEvent.click(screen.getByRole('button', { name: /Save & Apply Settings/i }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/403/i);
      });
      expect(localStorage.getItem('google_maps_api_key')).toBeNull();
      expect(localStorage.getItem('gemini_api_key')).toBeNull();
    });
  });

  describe('Navbar Complete Navigation & Mobile Drawer', () => {
    it('exposes Dashboard, Safety Hub, My Trips, and Memories without slicing and renders mobile auth controls', () => {
      renderWithProviders(<Navbar />);

      const desktopNav = screen.getByRole('navigation', { name: /Primary Navigation/i });
      expect(desktopNav).toHaveTextContent('Dashboard');
      expect(desktopNav).toHaveTextContent('Safety Hub');
      expect(desktopNav).toHaveTextContent('My Trips');
      expect(desktopNav).toHaveTextContent('Memories');

      fireEvent.click(screen.getByRole('button', { name: /Open menu/i }));
      const drawer = screen.getByTestId('mobile-nav-drawer');
      expect(drawer).toHaveTextContent('Dashboard');
      expect(drawer).toHaveTextContent('Safety Hub');
      expect(drawer).toHaveTextContent('My Trips');
      expect(drawer).toHaveTextContent('Memories');
      expect(drawer).toHaveTextContent('Rohan Sharma');
      expect(drawer).toHaveTextContent('Logout');
    });
  });

  describe('SOSModal Honest Status Reporting', () => {
    it('does not show fake Emergency SOS Broadcasted on backend failure', async () => {
      mockedApi.triggerSOS.mockRejectedValue(new Error('Network Error'));
      useUIStore.setState({ isSOSModalOpen: true });

      renderWithProviders(<SOSModal />);

      fireEvent.click(screen.getByRole('button', { name: /TRIGGER IMMEDIATE SOS/i }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/No emergency alert was sent/i);
      });
      expect(screen.queryByText(/Emergency SOS Broadcasted/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/SOS Broadcast Active/i)).not.toBeInTheDocument();
    });

    it('clearly communicates when SOS is only recorded locally without external SMS/email delivery', async () => {
      mockedApi.triggerSOS.mockResolvedValue({
        status: 'SOS_DISPATCHED',
        notified_contacts_count: 1,
        sms_payload: 'EMERGENCY SOS from Rohan Sharma!',
        recommended_first_action: 'Dial 112 immediately',
      });
      useUIStore.setState({ isSOSModalOpen: true });

      renderWithProviders(<SOSModal />);

      fireEvent.click(screen.getByRole('button', { name: /TRIGGER IMMEDIATE SOS/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/SOS Logged Locally \(External SMS\/Email Delivery Unavailable\)/i)
        ).toBeInTheDocument();
      });
      expect(screen.getByText(/automated external SMS\/email\/police dispatch is not configured/i)).toBeInTheDocument();
    });
  });
});
