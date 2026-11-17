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
      unread_count: 2,
      alerts: [
        {
          id: '1',
          type: 'traffic',
          title: 'Highway NH-48 Corridor',
          message: 'Diversion ahead',
          severity: 'warning',
          timestamp: 'Just now',
          recommended_action: 'Take orange line metro',
        },
      ],
      suggested_departure_time: '07:30 AM',
      itinerary_adjustment_suggestion: 'Visit museum first',
      daily_insight: 'Optimal day for sightseeing',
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
      distance_km: 268.0,
      options: [
        {
          mode: 'train',
          provider: 'Indian Railways (IRCTC)',
          route_name: 'Vande Bharat Express',
          departure_time: '06:10 AM',
          arrival_time: '10:15 AM',
          duration_str: '4h 05m',
          duration_minutes: 245,
          fare_estimated: 890,
          fare_currency: 'INR',
          distance_km: 268,
          frequency: 'Daily',
          toll_estimate: 0,
          carbon_kg: 14.5,
          highlights: ['Express connectivity', 'Executive Chair Car'],
        },
        {
          mode: 'flight',
          provider: 'IndiGo / Air India',
          route_name: 'Direct Flight',
          departure_time: '09:00 AM',
          arrival_time: '09:55 AM',
          duration_str: '55m',
          duration_minutes: 55,
          fare_estimated: 3200,
          fare_currency: 'INR',
          distance_km: 268,
          frequency: '4 daily',
          toll_estimate: 0,
          carbon_kg: 68.0,
          highlights: ['Fastest transit'],
        },
      ],
      multi_modal_routes: [],
      fastest_option: 'Flight (55m)',
      cheapest_option: 'Train (₹890)',
      recommended_option: 'Train (Vande Bharat Express)',
      toll_total_estimate: 420,
      ai_route_advice: 'Vande Bharat Express offers the ideal balance of punctuality and comfort.',
    }),
    getSafetyHub: vi.fn().mockResolvedValue({
      user_location: { latitude: 28.6139, longitude: 77.209 },
      status: 'SAFE',
      location_safety_score: 88,
      safety_advisory: 'Standard daytime urban travel conditions. Keep emergency contacts active.',
      emergency_ai_guidance: 'In case of emergency, dial 112 for centralized police, fire, or ambulance dispatch.',
      hospitals: [
        {
          id: 'hosp-1',
          name: 'Apex Super Specialty Hospital',
          type: 'hospital',
          distance_km: 1.2,
          address: 'Ring Road, Sector 7',
          phone: '+91-11-2386-5000',
          is_open_24x7: true,
          latitude: 28.615,
          longitude: 77.21,
        },
      ],
      police_stations: [
        {
          id: 'pol-1',
          name: 'Central Tourist Police Chowki',
          type: 'police',
          distance_km: 0.9,
          address: 'Civil Lines, Court Road',
          phone: '+91-11-2331-2000',
          is_open_24x7: true,
          latitude: 28.614,
          longitude: 77.208,
        },
      ],
      helplines: [
        { name: 'All-in-One National Emergency', number: '112', description: 'Universal dispatch', category: 'emergency' },
        { name: 'Police Helpline', number: '100', description: 'Immediate law enforcement', category: 'police' },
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

  it('renders RouteIntelligencePage and displays route comparison', async () => {
    renderWithProviders(<RouteIntelligencePage />);
    await waitFor(() => {
      expect(screen.getByText(/Compare Multi-Modal Travel Options/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Vande Bharat Express/i)[0]).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('renders SafetyPage and displays SOS emergency infrastructure', async () => {
    renderWithProviders(<SafetyPage />);
    await waitFor(() => {
      expect(screen.getByText(/Traveler Safety, SOS & Emergency Services/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Apex Super Specialty Hospital/i)[0]).toBeInTheDocument();
    }, { timeout: 3000 });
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
