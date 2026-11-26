import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  ArrowLeft,
  FileText,
  RefreshCw
} from 'lucide-react';
import { api } from '../services/api';
import { Trip } from '../types';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';

export const TripDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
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
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-brand-muted dark:text-dark-muted flex flex-col items-center gap-2">
        <RefreshCw className="w-5 h-5 animate-spin text-brand-blue" />
        <span>Loading itinerary details...</span>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="text-lg font-bold text-brand-text dark:text-dark-text">Trip Not Found</h1>
        <Link to="/trips" className="text-xs text-brand-blue dark:text-blue-400 font-bold hover:underline">
          Return to Trips Library
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/trips"
          className="flex items-center gap-1.5 text-xs font-bold text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Trips</span>
        </Link>

        <Link
          to={`/memories?trip_id=${trip.id}`}
          className="px-4 py-2.5 min-h-[40px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>View Post-Trip AI Travelogue</span>
        </Link>
      </div>

      {/* Hero Card */}
      <div className="p-5 sm:p-8 rounded-2xl bg-brand-navy text-white border border-dark-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-blue text-white uppercase">
              {trip.status}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{trip.title}</h1>
            <p className="text-xs text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand-teal" /> {trip.destination}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-400" /> {trip.start_date} to {trip.end_date}
              </span>
            </p>
          </div>

          <div className="sm:text-right">
            <span className="text-xs text-slate-300 block">Total Budget</span>
            <span className="text-2xl font-extrabold text-brand-teal">
              ₹{trip.total_budget?.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Day Selector Buttons */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {trip.days?.map((day) => (
          <button
            key={day.day_number}
            type="button"
            onClick={() => setSelectedDayNumber(day.day_number)}
            className={`px-4 py-2.5 min-h-[40px] rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer border ${
              selectedDayNumber === day.day_number
                ? 'bg-brand-blue text-white border-brand-blue'
                : 'bg-brand-surface dark:bg-dark-card border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text hover:border-brand-blue'
            }`}
          >
            Day {day.day_number} • {day.theme || 'Schedule'}
          </button>
        ))}
      </div>

      {/* Grid: Activities Timeline & Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-1">
            <h2 className="font-extrabold text-sm text-brand-text dark:text-dark-text">
              Day {selectedDay?.day_number}: {selectedDay?.theme}
            </h2>
            <p className="text-xs text-brand-muted dark:text-dark-muted">
              {selectedDay?.summary}
            </p>
          </div>

          <div className="space-y-3">
            {selectedDay?.activities?.map((act, idx) => (
              <div
                key={act.id || idx}
                className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-2"
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text">
                    {act.time_slot}
                  </span>
                  <span className="font-bold text-brand-blue dark:text-blue-400">
                    ₹{act.estimated_cost}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-brand-text dark:text-dark-text">
                  {act.title}
                </h3>
                <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed">
                  {act.description}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-brand-border dark:border-dark-border text-[11px] text-brand-muted dark:text-dark-muted">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-red-500" /> {act.location_name}
                  </span>
                  <span className="font-semibold capitalize text-teal-700 dark:text-brand-teal">
                    {act.category} • {act.duration_hours || 2}h
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <MapViewer
            center={mapCenter}
            markers={mapMarkers}
            zoom={13}
            height="400px"
          />
        </div>
      </div>
    </div>
  );
};
