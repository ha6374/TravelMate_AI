import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LandingPage } from '../pages/LandingPage';
import { DashboardPage } from '../pages/DashboardPage';
import { WeatherPage } from '../pages/WeatherPage';
import { RouteIntelligencePage } from '../pages/RouteIntelligencePage';
import { SafetyPage } from '../pages/SafetyPage';
import { BudgetPage } from '../pages/BudgetPage';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';

// Mock API responses
vi.mock('../services/api', () => ({
  api: {
    getDashboard: vi.fn().mockResolvedValue({
      user_name: 'Alex Traveler',
      stats: {
        total_trips: 3,
        upcoming_trips_count: 1,
        completed_trips_count: 2,
        saved_places_count: 5,
        total_spent_inr: 25400,
        currency: 'INR',
      },
      recent_trips: [
        {
          id: 101,
          title: 'Royal Heritage Sojourn',
          destination: 'Jaipur, Rajasthan',
          start_date: '2026-11-20',
          end_date: '2026-11-24',
          status: 'planning',
          total_budget: 30000,
        },
      ],
      travel_preferences: {
        travel_style: 'balanced',
        diet: 'vegetarian',
        language: 'en',
        theme: 'light',
      },
    }),
    getProactiveFeed: vi.fn().mockResolvedValue({
      unread_count: 0,
      alerts: [],
      suggested_departure_time: null,
      itinerary_adjustment_suggestion: null,
      daily_insight: null,
    }),
    getWeatherForecast: vi.fn().mockResolvedValue({
      destination: 'Jaipur, Rajasthan',
      latitude: 26.9124,
      longitude: 75.7873,
      current: {
        temperature_c: 28.5,
        feels_like_c: 29.0,
        humidity_percent: 45,
        wind_speed_kmh: 12.0,
        condition: 'Clear Sky',
        weather_code: 0,
        is_day: true,
        uv_index: 6.0,
      },
      daily_forecast: [
        {
          date: '2026-11-17',
          day_name: 'Tuesday',
          max_temp_c: 30.0,
          min_temp_c: 18.0,
          condition: 'Sunny',
          rain_probability: 0,
          precipitation_mm: 0,
        },
      ],
      ai_packing_advice: ['Carry light cotton clothing', 'Use SPF 30+ sunscreen'],
      severe_alerts: [],
    }),
    compareRoutes: vi.fn().mockResolvedValue({
      origin: 'Delhi',
      destination: 'Jaipur',
      distance_km: null,
      options: [],
      multi_modal_routes: [],
      fastest_option: null,
      cheapest_option: null,
      recommended_option: null,
      toll_total_estimate: null,
      ai_route_advice: 'Verified route information is currently unavailable.',
      provider: 'unavailable',
      data_verified: false,
    }),
    getSafetyHub: vi.fn().mockResolvedValue({
      user_location: null,
      status: 'UNAVAILABLE',
      location_safety_score: null,
      safety_advisory: 'Nearby facility information is unavailable.',
      emergency_ai_guidance: 'In an emergency in India, dial 112.',
      hospitals: [],
      police_stations: [],
      helplines: [
        { name: 'National Emergency', number: '112', description: 'Emergency assistance', category: 'emergency' },
      ],
    }),
    getEmergencyContacts: vi.fn().mockResolvedValue([
      { id: 1, name: 'Rohan Guardian', phone_number: '+919876511223', relation: 'Family', is_primary: true },
    ]),
    getBudgetSummary: vi.fn().mockResolvedValue({
      trip_id: 101,
      total_budget: 35000,
      total_spent: 12500,
      remaining_budget: 22500,
      currency: 'INR',
      daily_average_spent: 2500,
      projected_total: 25000,
      is_over_budget: false,
      status_alert: 'Budget pacing is well within safe thresholds.',
      categories: [
        { category: 'food', allocated: 8000, spent: 3200, percentage_used: 40 },
        { category: 'accommodation', allocated: 15000, spent: 6500, percentage_used: 43 },
      ],
      money_saving_suggestions: ['Book monuments online for a 10% discount'],
    }),
    getExpenses: vi.fn().mockResolvedValue([
      {
        id: 1,
        trip_id: 101,
        category: 'food',
        amount: 850,
        currency: 'INR',
        description: 'Rajasthani Thali lunch',
        date: '2026-11-15',
        payment_method: 'upi',
      },
    ]),
    createExpense: vi.fn().mockResolvedValue({
      id: 2,
      trip_id: 101,
      category: 'transportation',
      amount: 450,
      currency: 'INR',
      description: 'Prepaid auto taxi',
      date: '2026-11-16',
      payment_method: 'cash',
    }),
    updateExpense: vi.fn().mockResolvedValue({
      id: 1,
      trip_id: 101,
      category: 'food',
      amount: 950,
      currency: 'INR',
      description: 'Rajasthani Thali lunch with dessert',
      date: '2026-11-15',
      payment_method: 'upi',
    }),
    deleteExpense: vi.fn().mockResolvedValue({ message: 'Deleted' }),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{ui}</BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Core Travel Modules Frontend Integration', () => {
  beforeEach(() => {
    useAuthStore.setState({
      isAuthenticated: true,
      token: 'valid-test-token',
      user: { id: 1, email: 'demo@travelmate.ai', full_name: 'Alex Traveler', role: 'traveler' },
    });
  });

  it('renders LandingPage and hero section', () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getByText(/Explore Smarter\./i)).toBeInTheDocument();
    expect(screen.getByText(/Travel Better\./i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /plan my trip with ai/i })).toBeInTheDocument();
  });

  it('renders DashboardPage and displays user stats', async () => {
    renderWithProviders(<DashboardPage />);
    await waitFor(() => {
      expect(screen.getByText(/Welcome Back, Alex Traveler/i)).toBeInTheDocument();
      expect(screen.getByText('Royal Heritage Sojourn')).toBeInTheDocument();
    });
  });

  it('renders WeatherPage and fetches live forecast', async () => {
    renderWithProviders(<WeatherPage />);
    await waitFor(() => {
      expect(screen.getByText(/Weather Intelligence/i)).toBeInTheDocument();
      expect(screen.getByText(/Jaipur, Rajasthan/i)).toBeInTheDocument();
    });
  });

  it('renders RouteIntelligencePage and reports unavailable route provider data', async () => {
    renderWithProviders(<RouteIntelligencePage />);

    fireEvent.change(screen.getByLabelText(/Origin City/i), {
      target: { value: 'Delhi' },
    });
    fireEvent.change(screen.getByLabelText(/Destination City/i), {
      target: { value: 'Jaipur' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Compare Routes/i }));

    await waitFor(() => {
      expect(screen.getByText(/Check Route Availability/i)).toBeInTheDocument();
      expect(screen.getByText(/Live route data unavailable/i)).toBeInTheDocument();
      expect(screen.getByText(/Data provider: unavailable/i)).toBeInTheDocument();
      expect(screen.getByText('MakeMyTrip')).toBeInTheDocument();
      expect(screen.getByText('IRCTC')).toBeInTheDocument();
      expect(screen.getByText('redBus')).toBeInTheDocument();
      expect(screen.getByText('Uber')).toBeInTheDocument();
      expect(screen.getByText(/Journey date:/i)).toBeInTheDocument();
      expect(screen.queryByText('₹undefined')).not.toBeInTheDocument();
    });
  });

  it('passes the correct pickup and drop coordinates to the Uber deep link', async () => {
    vi.mocked(api.compareRoutes).mockResolvedValueOnce({
      origin: 'Delhi',
      destination: 'Jaipur',
      origin_coords: { latitude: 28.6139, longitude: 77.2090 },
      destination_coords: { latitude: 26.9124, longitude: 75.7873 },
      distance_km: 280,
      options: [],
      multi_modal_routes: [],
      fastest_option: null,
      cheapest_option: null,
      recommended_option: null,
      toll_total_estimate: null,
      ai_route_advice: 'Verified route information.',
      provider: 'test',
      data_verified: true,
    } as any);

    renderWithProviders(<RouteIntelligencePage />);

    fireEvent.change(screen.getByLabelText(/Origin City/i), {
      target: { value: 'Delhi' },
    });
    fireEvent.change(screen.getByLabelText(/Destination City/i), {
      target: { value: 'Jaipur' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Compare Routes/i }));

    const uberLink = await screen.findByRole('link', {
      name: /Open Uber for Delhi to Jaipur/i,
    });

    const uberUrl = new URL(uberLink.getAttribute('href')!);
    const pickup = JSON.parse(uberUrl.searchParams.get('pickup')!);
    const dropoff = JSON.parse(uberUrl.searchParams.get('drop[0]')!);

    expect(uberUrl.origin).toBe('https://m.uber.com');
    expect(uberUrl.pathname).toBe('/looking');
    expect(pickup.latitude).toBe(28.6139);
    expect(pickup.longitude).toBe(77.2090);
    expect(pickup.addressLine1).toBe('Delhi');
    expect(dropoff.latitude).toBe(26.9124);
    expect(dropoff.longitude).toBe(75.7873);
    expect(dropoff.addressLine1).toBe('Jaipur');
  });

  it('renders SafetyPage without inventing nearby emergency facilities', async () => {
    renderWithProviders(<SafetyPage />);

    expect(screen.getByText(/Traveler Safety, SOS & Emergency Services/i)).toBeInTheDocument();
    expect(screen.queryByText(/Apex Super Specialty Hospital/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Central Tourist Police Chowki/i)).not.toBeInTheDocument();
  });

  it('renders BudgetPage, displays expenses, and opens edit expense modal', async () => {
    renderWithProviders(<BudgetPage />);
    await waitFor(() => {
      expect(screen.getByText(/Manage Travel Expenses & AI Savings/i)).toBeInTheDocument();
      expect(screen.getByText('Rajasthani Thali lunch')).toBeInTheDocument();
    });

    // Click edit button
    const editBtn = screen.getByTitle('Edit expense');
    fireEvent.click(editBtn);

    expect(screen.getByText('Edit Expense Record')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
  });
});
