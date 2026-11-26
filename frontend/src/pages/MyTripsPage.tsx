import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Wallet, ArrowRight, Trash2, Plus, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { Trip } from '../types';
import { useUIStore } from '../store/uiStore';

export const MyTripsPage: React.FC = () => {
  const { addToast } = useUIStore();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'planning' | 'active' | 'completed'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTrips();
  }, []);

  const fetchTrips = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await api.getTrips();
      setTrips(Array.isArray(list) ? list : []);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Could not load your saved trips.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTrip = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await api.deleteTrip(id);
      setTrips((prev) => prev.filter((t) => t.id !== id));
      addToast({
        type: 'info',
        title: 'Trip Removed',
        message: 'Itinerary deleted from library.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: 'Could not delete trip. Please try again.',
      });
    }
  };

  const filteredTrips = trips.filter(
    (t) => activeFilter === 'all' || t.status.toLowerCase() === activeFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-300 text-xs font-bold">
            <Calendar className="w-3.5 h-3.5" />
            <span>Saved Trips & Travel History</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
            My Travel Itineraries Library
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
            Review your planned expeditions, active journeys, and completed travelogues.
          </p>
        </div>

        <Link
          to="/planner"
          className="self-start sm:self-auto px-5 py-2.5 min-h-[42px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Plan New Trip</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-brand-border dark:border-dark-border pb-3 text-xs font-bold overflow-x-auto no-scrollbar">
        {(['all', 'planning', 'active', 'completed'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveFilter(tab)}
            className={`px-3.5 py-2 min-h-[38px] rounded-xl capitalize transition-colors shrink-0 cursor-pointer ${
              activeFilter === tab
                ? 'bg-brand-blue text-white'
                : 'text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchTrips}
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Trips Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-72 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border animate-pulse" />
          ))}
        </div>
      ) : filteredTrips.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTrips.map((trip) => (
            <Link
              key={trip.id}
              to={`/trips/${trip.id}`}
              className="group rounded-2xl overflow-hidden bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border hover:border-brand-blue/60 transition-colors flex flex-col justify-between"
            >
              <div className="relative h-44 w-full bg-brand-bg dark:bg-dark-subtle overflow-hidden">
                <img
                  src={trip.cover_image_url || 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80'}
                  alt={trip.destination}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-brand-surface/95 dark:bg-dark-card/95 text-brand-text dark:text-dark-text border border-brand-border dark:border-dark-border uppercase">
                  {trip.status}
                </span>
                <button
                  type="button"
                  aria-label={`Delete ${trip.title}`}
                  onClick={(e) => handleDeleteTrip(trip.id, e)}
                  className="absolute top-3 right-3 p-2 min-w-[34px] min-h-[34px] rounded-xl bg-brand-surface/90 dark:bg-dark-card/90 text-brand-muted dark:text-dark-muted hover:text-red-600 border border-brand-border dark:border-dark-border transition-colors cursor-pointer"
                  title="Delete Trip"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-teal-700 dark:text-brand-teal block">
                    {trip.destination}
                  </span>
                  <h3 className="font-bold text-base text-brand-text dark:text-dark-text group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors">
                    {trip.title}
                  </h3>
                  <p className="text-xs text-brand-muted dark:text-dark-muted flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>{trip.start_date} to {trip.end_date}</span>
                  </p>
                </div>

                <div className="pt-3 border-t border-brand-border dark:border-dark-border flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-brand-text dark:text-dark-text font-bold">
                    <Wallet className="w-3.5 h-3.5 text-brand-blue dark:text-blue-400" />
                    <span>₹{trip.total_budget?.toLocaleString()}</span>
                  </div>
                  <span className="text-xs text-brand-blue dark:text-blue-400 font-semibold flex items-center gap-1">
                    <span>View Itinerary</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="p-10 rounded-2xl bg-brand-surface dark:bg-dark-card border border-dashed border-brand-border dark:border-dark-border text-center space-y-3">
          <Calendar className="w-10 h-10 text-brand-muted dark:text-dark-muted mx-auto" />
          <h3 className="font-bold text-base text-brand-text dark:text-dark-text">
            No Itineraries Found in this Category
          </h3>
          <p className="text-xs text-brand-muted dark:text-dark-muted max-w-sm mx-auto">
            Generate customized day-wise travel plans with our autonomous AI trip planner.
          </p>
          <Link
            to="/planner"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-blue-700 text-white text-xs font-bold"
          >
            <Sparkles className="w-4 h-4" />
            <span>Create New Itinerary</span>
          </Link>
        </div>
      )}
    </div>
  );
};
