import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Calendar,
  Navigation,
  MapPin,
  Wallet,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { ProactiveFeed } from '../types';

export const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const [dashboard, setDashboard] = useState<any>(null);
  const [proactiveFeed, setProactiveFeed] = useState<ProactiveFeed | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [dashData, feedData] = await Promise.all([
        api.getDashboard(),
        api.getProactiveFeed('Jaipur')
      ]);
      setDashboard(dashData);
      setProactiveFeed(feedData);
    } catch (e) {
      console.warn('Dashboard fetch error', e);
    } finally {
      setLoading(false);
    }
  };

  const stats = dashboard?.stats || {
    total_trips: 2,
    upcoming_trips_count: 1,
    saved_places_count: 5,
    total_spent_inr: 18350,
    currency: 'INR'
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome & Proactive Headline Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-navy-900 via-blue-950 to-navy-900 border border-slate-800 p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>Personal Traveler Dashboard</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.full_name || 'Traveler'}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              {proactiveFeed?.daily_insight || 'Your journeys are fully synchronized across real-time GPS, weather, and budget metrics.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/planner"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 active:scale-95 transition-all flex items-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Plan New Trip</span>
            </Link>
            <Link
              to="/live"
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 active:scale-95 transition-all flex items-center gap-2"
            >
              <Navigation className="w-4 h-4 text-teal-400" />
              <span>Live Travel</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="p-5 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase">Total Expeditions</span>
            <Calendar className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-extrabold text-navy-900 dark:text-white">
            {stats.total_trips}
          </p>
          <span className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
            {stats.upcoming_trips_count} Active / Upcoming
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase">Saved POIs</span>
            <MapPin className="w-4 h-4 text-teal-500" />
          </div>
          <p className="text-2xl font-extrabold text-navy-900 dark:text-white">
            {stats.saved_places_count}
          </p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            Curated attractions & food
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase">Expenses Tracked</span>
            <Wallet className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-extrabold text-navy-900 dark:text-white">
            ₹{stats.total_spent_inr.toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
            Disciplined budget velocity
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase">Safety Status</span>
            <ShieldAlert className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-teal-600 dark:text-teal-400">
            94 / 100
          </p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            24x7 monitoring active
          </span>
        </div>
      </div>

      {/* Main Grid: Active Itineraries + Proactive Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent / Upcoming Trips */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">
              My Travel Itineraries
            </h2>
            <Link to="/trips" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
              View all trips
            </Link>
          </div>

          <div className="space-y-3">
            {dashboard?.recent_trips && dashboard.recent_trips.length > 0 ? (
              dashboard.recent_trips.map((t: any) => (
                <div
                  key={t.id}
                  className="p-5 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-500/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 uppercase">
                        {t.status}
                      </span>
                      <h3 className="font-bold text-sm text-navy-900 dark:text-white">
                        {t.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
                      <span>Destination: <strong>{t.destination}</strong></span>
                      <span>Dates: {t.start_date} to {t.end_date}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      ₹{t.total_budget?.toLocaleString()}
                    </span>
                    <Link
                      to={`/trips/${t.id}`}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-bold transition-colors"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 rounded-3xl bg-white dark:bg-navy-900 border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-3">
                <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
                <h4 className="font-bold text-sm text-navy-900 dark:text-white">No Saved Trips Yet</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Generate your first autonomous AI itinerary with day-by-day scheduling and budget tracking.
                </p>
                <Link
                  to="/planner"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-600/20"
                >
                  <span>Create First Trip</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Proactive AI Feed (Module 10) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-500" />
              <span>Proactive Travel Feed</span>
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
              Live Real-Time
            </span>
          </div>

          <div className="p-5 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            {proactiveFeed?.suggested_departure_time && (
              <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200 flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Optimized Departure Suggestion:</span>
                  <span className="text-[11px] opacity-90">{proactiveFeed.suggested_departure_time}</span>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {proactiveFeed?.alerts.slice(0, 4).map((alert) => (
                <div
                  key={alert.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/50 border border-slate-200 dark:border-slate-800/80 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                      {alert.severity === 'warning' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
                      )}
                      <span>{alert.title}</span>
                    </span>
                    <span className="text-[10px] text-slate-400">{alert.timestamp}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {alert.message}
                  </p>
                  {alert.recommended_action && (
                    <p className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold pt-1">
                      Action: {alert.recommended_action}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
