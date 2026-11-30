import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Navigation,
  MapPin,
  Wallet,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle,
  CloudSun,
  MessageSquare,
  Compass,
  RefreshCw,
  Droplets,
  Wind,
  Activity,
  ShieldCheck,
  Briefcase
} from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { ProactiveFeed, WeatherData, SafetyHubData, Expense } from '../types';

export const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const { currentLocation, openSOSModal } = useUIStore();

  const [dashboard, setDashboard] = useState<any>(null);
  const [proactiveFeed, setProactiveFeed] = useState<ProactiveFeed | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [safetyHub, setSafetyHub] = useState<SafetyHubData | null>(null);
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const dashPromise = api.getDashboard();
      const dashData = await dashPromise;
      setDashboard(dashData);

      const primaryCity =
        dashData?.recent_trips?.[0]?.destination?.split(',')[0]?.trim() || null;

      const lat = currentLocation?.latitude;
      const lng = currentLocation?.longitude;

      const [feedData, weatherData, recsData, safetyData, expData] = await Promise.all([
        typeof api.getProactiveFeed === 'function'
          ? api.getProactiveFeed(primaryCity).catch(() => null)
          : Promise.resolve(null),
        typeof api.getWeatherForecast === 'function'
          ? (primaryCity ? api.getWeatherForecast(primaryCity).catch(() => null) : Promise.resolve(null))
          : Promise.resolve(null),
        typeof api.getDestinationRecommendations === 'function'
          ? api.getDestinationRecommendations().catch(() => null)
          : Promise.resolve(null),
        typeof api.getSafetyHub === 'function'
          ? (lat != null && lng != null ? api.getSafetyHub(lat, lng).catch(() => null) : Promise.resolve(null))
          : Promise.resolve(null),
        typeof api.getExpenses === 'function'
          ? api.getExpenses().catch(() => [])
          : Promise.resolve([]),
      ]);

      setProactiveFeed(feedData);
      setWeather(weatherData);

      const recList = Array.isArray(recsData)
        ? recsData
        : Array.isArray(recsData?.recommendations)
        ? recsData.recommendations
        : Array.isArray(recsData?.destinations)
        ? recsData.destinations
        : [];
      setRecommendations(recList.slice(0, 4));
      setSafetyHub(safetyData);
      setRecentExpenses(Array.isArray(expData) ? expData.slice(0, 4) : []);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Unable to load dashboard data from the server.');
    } finally {
      setLoading(false);
    }
  };

  const stats = dashboard?.stats || {
    total_trips: 0,
    upcoming_trips_count: 0,
    completed_trips_count: 0,
    saved_places_count: 0,
    total_spent_inr: 0,
    currency: 'INR',
  };

  const recentTrips = Array.isArray(dashboard?.recent_trips) ? dashboard.recent_trips : [];

  // Build real recent activity strictly from backend trips + expenses (never invented)
  const activityFeed = [
    ...recentTrips.map((t: any) => ({
      id: `trip-${t.id}`,
      type: 'trip' as const,
      title: `Trip itinerary: ${t.title}`,
      meta: `${t.destination} • ${t.start_date} to ${t.end_date}`,
      badge: t.status,
      link: `/trips/${t.id}`,
    })),
    ...recentExpenses.map((e: Expense) => ({
      id: `exp-${e.id}`,
      type: 'expense' as const,
      title: `Expense logged: ${e.description}`,
      meta: `${e.category} • ₹${e.amount.toLocaleString()} (${e.date})`,
      badge: e.payment_method?.toUpperCase() || 'EXPENSE',
      link: '/budget',
    })),
  ].slice(0, 6);

  const quickActions = [
    { label: 'Plan Trip', to: '/planner', icon: Calendar, accent: 'text-brand-blue dark:text-blue-400' },
    { label: 'Live GPS', to: '/live', icon: Navigation, accent: 'text-teal-700 dark:text-brand-teal' },
    { label: 'AI Chat', to: '/chat', icon: MessageSquare, accent: 'text-indigo-600 dark:text-indigo-400' },
    { label: 'Nearby POIs', to: '/explore', icon: MapPin, accent: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Routes', to: '/routes', icon: Compass, accent: 'text-brand-blue dark:text-blue-400' },
    { label: 'Budget', to: '/budget', icon: Wallet, accent: 'text-amber-600 dark:text-amber-400' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 text-xs flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Welcome Section */}
      <section className="rounded-2xl bg-brand-navy text-white border border-dark-border p-5 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 text-brand-teal text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Personal Traveler Dashboard</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome Back, {user?.full_name || dashboard?.user_name || 'Traveler'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {proactiveFeed?.daily_insight ||
                'Manage your planned itineraries, live weather outlook, travel expenses, and safety readiness from one place.'}
            </p>
            {dashboard?.travel_preferences && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 capitalize">
                  Style: {dashboard.travel_preferences.travel_style}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 capitalize">
                  Diet: {dashboard.travel_preferences.diet}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 uppercase">
                  Lang: {dashboard.travel_preferences.language}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/planner"
              className="px-5 py-2.5 min-h-[42px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Plan New Trip</span>
            </Link>
            <Link
              to="/live"
              className="px-5 py-2.5 min-h-[42px] rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs border border-white/20 transition-colors flex items-center gap-2"
            >
              <Navigation className="w-4 h-4 text-brand-teal" />
              <span>Live Travel</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Travel Statistics Cards (100% Real Backend Data) */}
      <section aria-label="Travel statistics" className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border animate-pulse space-y-3"
            >
              <div className="h-3 w-24 bg-slate-200 dark:bg-dark-border rounded" />
              <div className="h-7 w-16 bg-slate-200 dark:bg-dark-border rounded" />
              <div className="h-3 w-32 bg-slate-200 dark:bg-dark-border rounded" />
            </div>
          ))
        ) : (
          <>
            <div className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-1.5">
              <div className="flex items-center justify-between text-brand-muted dark:text-dark-muted">
                <span className="text-xs font-bold uppercase tracking-wider">Total Trips</span>
                <Briefcase className="w-4 h-4 text-brand-blue dark:text-blue-400" />
              </div>
              <p className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
                {stats.total_trips}
              </p>
              <span className="text-xs text-teal-700 dark:text-brand-teal font-semibold block">
                {stats.upcoming_trips_count} active or upcoming
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-1.5">
              <div className="flex items-center justify-between text-brand-muted dark:text-dark-muted">
                <span className="text-xs font-bold uppercase tracking-wider">Saved Places</span>
                <MapPin className="w-4 h-4 text-brand-teal" />
              </div>
              <p className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
                {stats.saved_places_count}
              </p>
              <span className="text-xs text-brand-muted dark:text-dark-muted font-medium block">
                Bookmarked attractions & dining
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-1.5">
              <div className="flex items-center justify-between text-brand-muted dark:text-dark-muted">
                <span className="text-xs font-bold uppercase tracking-wider">Expenses Tracked</span>
                <Wallet className="w-4 h-4 text-brand-blue dark:text-blue-400" />
              </div>
              <p className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
                ₹{Number(stats.total_spent_inr || 0).toLocaleString()}
              </p>
              <span className="text-xs text-brand-muted dark:text-dark-muted font-medium block">
                INR expenses only
              </span>
              {stats.excluded_currency_expense_count > 0 && (
                <span className="text-xs text-amber-600 dark:text-amber-400 block">
                  {stats.excluded_currency_expense_count} foreign-currency expense(s) excluded
                </span>
              )}
            </div>

            <div className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-1.5">
              <div className="flex items-center justify-between text-brand-muted dark:text-dark-muted">
                <span className="text-xs font-bold uppercase tracking-wider">Completed Trips</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
                {stats.completed_trips_count ?? 0}
              </p>
              <span className="text-xs text-brand-muted dark:text-dark-muted font-medium block">
                Archived in travel history
              </span>
            </div>
          </>
        )}
      </section>

      {/* Quick Actions */}
      <section aria-label="Quick actions" className="p-4 sm:p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-brand-muted dark:text-dark-muted">
            Quick Actions
          </h2>
          <button
            type="button"
            onClick={openSOSModal}
            className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Emergency SOS</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.label}
                to={act.to}
                className="flex items-center gap-2.5 px-3.5 py-3 min-h-[44px] rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:border-brand-blue transition-colors text-xs font-bold text-brand-text dark:text-dark-text"
              >
                <Icon className={`w-4 h-4 shrink-0 ${act.accent}`} />
                <span className="truncate">{act.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Content Grid: Recent Trips + Weather & Safety Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Trips */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-brand-text dark:text-dark-text">
              Recent Trips
            </h2>
            <Link to="/trips" className="text-xs font-bold text-brand-blue dark:text-blue-400 hover:underline">
              View all trips
            </Link>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border text-xs text-brand-muted dark:text-dark-muted">
                Loading your saved itineraries...
              </div>
            ) : recentTrips.length > 0 ? (
              recentTrips.map((t: any) => (
                <div
                  key={t.id}
                  className="p-4 sm:p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-brand-blue/60 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 text-brand-blue dark:text-blue-300 border border-blue-200 dark:border-blue-800 uppercase">
                        {t.status}
                      </span>
                      <h3 className="font-bold text-sm text-brand-text dark:text-dark-text truncate">
                        {t.title}
                      </h3>
                    </div>
                    <p className="text-xs text-brand-muted dark:text-dark-muted flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>Destination: <strong className="text-brand-text dark:text-dark-text">{t.destination}</strong></span>
                      <span>{t.start_date} to {t.end_date}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-xs font-extrabold text-brand-text dark:text-dark-text">
                      ₹{Number(t.total_budget || 0).toLocaleString()}
                    </span>
                    <Link
                      to={`/trips/${t.id}`}
                      className="px-3.5 py-2 min-h-[38px] rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:bg-brand-blue hover:text-white hover:border-brand-blue text-xs font-bold text-brand-text dark:text-dark-text transition-colors flex items-center"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 rounded-2xl bg-brand-surface dark:bg-dark-card border border-dashed border-brand-border dark:border-dark-border text-center space-y-3">
                <Calendar className="w-8 h-8 text-brand-muted dark:text-dark-muted mx-auto" />
                <h3 className="font-bold text-sm text-brand-text dark:text-dark-text">No Saved Trips Yet</h3>
                <p className="text-xs text-brand-muted dark:text-dark-muted max-w-sm mx-auto">
                  Create your first AI-powered itinerary with day-by-day scheduling and budget tracking.
                </p>
                <Link
                  to="/planner"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                >
                  <span>Create First Trip</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Weather Summary + Safety Information */}
        <section className="lg:col-span-5 space-y-5">
          {/* Weather Summary */}
          <div className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-brand-text dark:text-dark-text flex items-center gap-2">
                <CloudSun className="w-4 h-4 text-amber-500" />
                <span>Weather Summary</span>
              </h2>
              <Link to="/weather" className="text-xs font-bold text-brand-blue dark:text-blue-400 hover:underline">
                Full Forecast
              </Link>
            </div>

            {weather ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-brand-text dark:text-dark-text truncate">
                      {weather.destination}
                    </p>
                    <p className="text-xs text-brand-muted dark:text-dark-muted capitalize mt-0.5">
                      {weather.current.condition} • Feels like {weather.current.feels_like_c}°C
                    </p>
                  </div>
                  <span className="text-2xl font-extrabold text-brand-blue dark:text-blue-400 shrink-0">
                    {weather.current.temperature_c}°C
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex items-center gap-2">
                    <Droplets className="w-4 h-4 text-brand-blue dark:text-blue-400 shrink-0" />
                    <span className="text-brand-muted dark:text-dark-muted">
                      Humidity: <strong className="text-brand-text dark:text-dark-text">{weather.current.humidity_percent}%</strong>
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex items-center gap-2">
                    <Wind className="w-4 h-4 text-brand-teal shrink-0" />
                    <span className="text-brand-muted dark:text-dark-muted">
                      Wind: <strong className="text-brand-text dark:text-dark-text">{weather.current.wind_speed_kmh} km/h</strong>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-xs text-brand-muted dark:text-dark-muted flex items-center justify-between gap-2">
                <span>Live weather summary unavailable right now.</span>
                <Link to="/weather" className="font-bold text-brand-blue dark:text-blue-400 hover:underline shrink-0">
                  Check Weather
                </Link>
              </div>
            )}
          </div>

          {/* Safety Information */}
          <div className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-brand-text dark:text-dark-text flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-brand-teal" />
                <span>Safety Information</span>
              </h2>
              <Link to="/safety" className="text-xs font-bold text-brand-blue dark:text-blue-400 hover:underline">
                Open Safety Hub
              </Link>
            </div>

            {safetyHub ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-muted dark:text-dark-muted block">
                      Current Zone Status
                    </span>
                    <span className="text-sm font-extrabold text-teal-700 dark:text-brand-teal">
                      {safetyHub.status} ({safetyHub.location_safety_score}/100)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={openSOSModal}
                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    112 SOS
                  </button>
                </div>
                <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed">
                  {safetyHub.safety_advisory}
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-xs text-brand-muted dark:text-dark-muted flex items-center justify-between gap-2">
                <span>View nearby hospitals, police desks, and emergency contacts.</span>
                <Link to="/safety" className="font-bold text-brand-blue dark:text-blue-400 hover:underline shrink-0">
                  Safety Hub
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Bottom Grid: Travel Recommendations & Proactive Feed + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Travel Recommendations + Proactive Alerts */}
        <section className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-brand-text dark:text-dark-text flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-teal" />
              <span>Travel Recommendations & Alerts</span>
            </h2>
            <Link to="/planner" className="text-xs font-bold text-brand-blue dark:text-blue-400 hover:underline">
              Explore Planner
            </Link>
          </div>

          {proactiveFeed?.suggested_departure_time && (
            <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-brand-text dark:text-dark-text flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-brand-blue dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Suggested Departure Window</span>
                <span className="text-brand-muted dark:text-dark-muted">{proactiveFeed.suggested_departure_time}</span>
              </div>
            </div>
          )}

          {proactiveFeed?.alerts && proactiveFeed.alerts.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {proactiveFeed.alerts.slice(0, 4).map((alert) => (
                <div
                  key={alert.id}
                  className="p-3.5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-brand-text dark:text-dark-text flex items-center gap-1.5 min-w-0">
                      {alert.severity === 'warning' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-brand-blue dark:text-blue-400 shrink-0" />
                      )}
                      <span className="truncate">{alert.title}</span>
                    </span>
                    <span className="text-[10px] text-brand-muted dark:text-dark-muted shrink-0">{alert.timestamp}</span>
                  </div>
                  <p className="text-[11px] text-brand-muted dark:text-dark-muted leading-relaxed">
                    {alert.message}
                  </p>
                  {alert.recommended_action && (
                    <p className="text-[11px] text-teal-700 dark:text-brand-teal font-semibold pt-0.5">
                      Action: {alert.recommended_action}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {recommendations.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {recommendations.map((rec: any, idx: number) => (
                <Link
                  key={rec.id || rec.name || idx}
                  to={`/planner?destination=${encodeURIComponent(rec.name || rec.destination || '')}`}
                  className="p-3.5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:border-brand-blue transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-brand-text dark:text-dark-text truncate">
                      {rec.name || rec.destination}
                    </h4>
                    <p className="text-[11px] text-brand-muted dark:text-dark-muted truncate">
                      {rec.tagline || rec.best_season || rec.category || 'Recommended destination'}
                    </p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-brand-blue dark:text-blue-400 shrink-0" />
                </Link>
              ))}
            </div>
          )}

          {(!proactiveFeed?.alerts || proactiveFeed.alerts.length === 0) && recommendations.length === 0 && (
            <div className="p-6 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-dashed border-brand-border dark:border-dark-border text-center text-xs text-brand-muted dark:text-dark-muted">
              No travel alerts or destination recommendations available at the moment.
            </div>
          )}
        </section>

        {/* Recent Activity */}
        <section className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-brand-text dark:text-dark-text flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-blue dark:text-blue-400" />
              <span>Recent Activity</span>
            </h2>
            <Link to="/budget" className="text-xs font-bold text-brand-blue dark:text-blue-400 hover:underline">
              Expenses Log
            </Link>
          </div>

          {activityFeed.length > 0 ? (
            <div className="space-y-2.5">
              {activityFeed.map((item) => (
                <Link
                  key={item.id}
                  to={item.link}
                  className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:border-brand-blue transition-colors flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-brand-text dark:text-dark-text truncate">{item.title}</p>
                    <p className="text-[11px] text-brand-muted dark:text-dark-muted truncate">{item.meta}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border text-brand-muted dark:text-dark-muted shrink-0">
                    {item.badge}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-dashed border-brand-border dark:border-dark-border text-center space-y-2">
              <Activity className="w-7 h-7 text-brand-muted dark:text-dark-muted mx-auto" />
              <p className="font-bold text-xs text-brand-text dark:text-dark-text">No Recent Activity</p>
              <p className="text-[11px] text-brand-muted dark:text-dark-muted">
                Saved trips and logged travel expenses will appear here automatically.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
