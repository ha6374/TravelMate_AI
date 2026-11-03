import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Wallet,
  Clock,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  Share2,
  FileText
} from 'lucide-react';
import { api } from '../services/api';
import { Trip } from '../types';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';
import { useUIStore } from '../store/uiStore';

export const TripDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { addToast } = useUIStore();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [selectedDayNumber, setSelectedDayNumber] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) fetchTrip(Number(id));
  }, [id]);

  const fetchTrip = async (tripId: number) => {
    setIsLoading(true);
    try {
      const data = await api.getTrip(tripId);
      setTrip(data);
    } catch (e) {
      console.warn('Could not fetch trip', e);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedDay = trip?.days?.find((d) => d.day_number === selectedDayNumber) || trip?.days?.[0];

  const mapMarkers: MarkerPoint[] = (selectedDay?.activities || []).map((act, idx) => ({
    id: idx + 1,
    title: act.title,
    latitude: act.latitude || 26.9124,
    longitude: act.longitude || 75.7873,
    address: act.location_name,
    category: act.category,
    isVegetarian: act.title.toLowerCase().includes('veg'),
  }));

  const mapCenter = mapMarkers.length > 0
    ? { latitude: mapMarkers[0].latitude, longitude: mapMarkers[0].longitude }
    : { latitude: 26.9124, longitude: 75.7873 };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-slate-500">
        Loading itinerary details...
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-3">
        <h2 className="text-lg font-bold text-navy-900 dark:text-white">Trip Not Found</h2>
        <Link to="/trips" className="text-xs text-blue-600 font-bold hover:underline">
          Return to Trips Library
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Breadcrumb & Actions */}
      <div className="flex items-center justify-between">
        <Link
          to="/trips"
          className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Trips</span>
        </Link>

        <Link
          to={`/memories?trip_id=${trip.id}`}
          className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-600/20 active:scale-95 transition-all flex items-center gap-1.5"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>View Post-Trip AI Travelogue</span>
        </Link>
      </div>

      {/* Hero Card */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-navy-900 via-blue-950 to-navy-900 text-white shadow-xl border border-navy-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-500 text-white uppercase">
              {trip.status}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{trip.title}</h1>
            <p className="text-xs text-slate-300 flex items-center gap-3">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-teal-400" /> {trip.destination}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3 text-blue-400" /> {trip.start_date} to {trip.end_date}
              </span>
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400 block">Total Budget</span>
            <span className="text-2xl font-extrabold text-teal-400">
              ₹{trip.total_budget?.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Day Selector Buttons */}
      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {trip.days?.map((day) => (
          <button
            key={day.day_number}
            onClick={() => setSelectedDayNumber(day.day_number)}
            className={`px-4 py-2 rounded-2xl text-xs font-bold shrink-0 transition-colors ${
              selectedDayNumber === day.day_number
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400'
            }`}
          >
            Day {day.day_number} • {day.theme || 'Schedule'}
          </button>
        ))}
      </div>

      {/* Grid: Activities Timeline (Left) & Map (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Activities List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">
              Day {selectedDay?.day_number}: {selectedDay?.theme}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {selectedDay?.summary}
            </p>
          </div>

          <div className="space-y-3">
            {selectedDay?.activities?.map((act, idx) => (
              <div
                key={act.id || idx}
                className="p-5 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {act.time_slot}
                  </span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    ₹{act.estimated_cost}
                  </span>
                </div>

                <h4 className="font-bold text-sm text-navy-900 dark:text-white">
                  {act.title}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {act.description}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-red-500" /> {act.location_name}
                  </span>
                  <span className="font-semibold capitalize text-teal-600">
                    {act.category} • {act.duration_hours || 2}h
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Map View */}
        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md sticky top-24">
          <MapViewer
            center={mapCenter}
            markers={mapMarkers}
            zoom={13}
            height="420px"
          />
        </div>
      </div>
    </div>
  );
};
