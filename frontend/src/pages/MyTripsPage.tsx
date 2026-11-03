import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, Wallet, ArrowRight, Trash2, Plus, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { Trip } from '../types';
import { useUIStore } from '../store/uiStore';

export const MyTripsPage: React.FC = () => {
  const { addToast } = useUIStore();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'planning' | 'active' | 'completed'>('all');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchTrips();
  }, []);

  const fetchTrips = async () => {
    setIsLoading(true);
    try {
      const list = await api.getTrips();
      setTrips(list);
    } catch (e) {
      console.warn('Could not fetch trips', e);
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
      console.warn('Delete error', err);
    }
  };

  const filteredTrips = trips.filter(
    (t) => activeFilter === 'all' || t.status.toLowerCase() === activeFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 text-xs font-bold mb-2">
            <Calendar className="w-3.5 h-3.5" />
            <span>Module 9 — Saved Trips & Travel History</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
            My Travel Itineraries Library
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Review your planned expeditions, active journeys, and past completed travelogues.
          </p>
        </div>

        <Link
          to="/planner"
          className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/25 active:scale-95 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Plan New Trip</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-bold">
        {(['all', 'planning', 'active', 'completed'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveFilter(tab)}
            className={`px-3 py-1.5 rounded-xl capitalize transition-colors ${
              activeFilter === tab
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Trips Grid */}
      {filteredTrips.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTrips.map((trip) => (
            <Link
              key={trip.id}
              to={`/trips/${trip.id}`}
              className="group rounded-3xl overflow-hidden bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-blue-500/40 transition-all flex flex-col justify-between"
            >
              <div className="relative h-44 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img
                  src={trip.cover_image_url || 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80'}
                  alt={trip.destination}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-white/90 dark:bg-navy-900/90 text-navy-900 dark:text-white backdrop-blur uppercase">
                  {trip.status}
                </span>
                <button
                  onClick={(e) => handleDeleteTrip(trip.id, e)}
                  className="absolute top-3 right-3 p-2 rounded-xl bg-white/80 dark:bg-navy-900/80 text-slate-400 hover:text-red-500 backdrop-blur transition-colors"
                  title="Delete Trip"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                    {trip.destination}
                  </span>
                  <h3 className="font-bold text-base text-navy-900 dark:text-white group-hover:text-blue-600 transition-colors">
                    {trip.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>{trip.start_date} to {trip.end_date}</span>
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-bold">
                    <Wallet className="w-3.5 h-3.5 text-blue-500" />
                    <span>₹{trip.total_budget?.toLocaleString()}</span>
                  </div>
                  <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    <span>View Itinerary</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="p-12 rounded-3xl bg-white dark:bg-navy-900 border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-3">
          <Calendar className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="font-bold text-base text-navy-900 dark:text-white">
            No Itineraries Found in this Category
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Generate customized day-wise travel plans with our autonomous AI trip planner.
          </p>
          <Link
            to="/planner"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-600/20"
          >
            <Sparkles className="w-4 h-4" />
            <span>Create New Itinerary</span>
          </Link>
        </div>
      )}
    </div>
  );
};
