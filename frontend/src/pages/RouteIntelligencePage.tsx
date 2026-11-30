import React, { useState } from 'react';
import {
  Compass,
  Plane,
  Train,
  Bus,
  Car,
  ArrowRight,
  Sparkles,
  Leaf,
  ExternalLink,
  RefreshCw,
  Search,
  Route
} from 'lucide-react';
import { api } from '../services/api';
import { RouteComparison } from '../types';
import { useUIStore } from '../store/uiStore';

export const RouteIntelligencePage: React.FC = () => {
  const { addToast } = useUIStore();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const getLocalDate = () => {
    const date = new Date();
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
  };
  const [journeyDate, setJourneyDate] = useState(getLocalDate());
  const [routeData, setRouteData] = useState<RouteComparison | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'flight' | 'train' | 'bus' | 'taxi'>('all');

  const fetchRoutes = async () => {
    if (!origin.trim() || !destination.trim()) {
      addToast({
        type: 'error',
        title: 'Missing route details',
        message: 'Enter both origin and destination cities.',
      });
      return;
    }

    if (origin.trim().toLowerCase() === destination.trim().toLowerCase()) {
      addToast({
        type: 'error',
        title: 'Invalid route',
        message: 'Origin and destination must be different.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const data = await api.compareRoutes(origin, destination);
      setRouteData(data);
    } catch (e) {
      const apiMessage = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
      addToast({
        type: 'error',
        title: 'Route Calculation Notice',
        message: typeof apiMessage === 'string'
          ? apiMessage
          : 'Could not fetch route comparison. Please retry.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case 'flight':
        return Plane;
      case 'train':
        return Train;
      case 'bus':
        return Bus;
      case 'taxi':
        return Car;
      default:
        return Compass;
    }
  };

  const filteredOptions =
    routeData?.options?.filter((opt) => activeFilter === 'all' || opt.mode === activeFilter) || [];

  const bookingOptions = [
    { mode: 'flight', name: 'MakeMyTrip', description: 'Search available flights', url: 'https://www.makemytrip.com/flights/' },
    { mode: 'train', name: 'IRCTC', description: 'Search trains and check seat availability', url: 'https://www.irctc.co.in/nget/' },
    { mode: 'bus', name: 'redBus', description: 'Search available bus services', url: 'https://www.redbus.in/' },
    { mode: 'taxi', name: 'Uber', description: 'Check local cab availability and fare', url: 'https://www.uber.com/in/en/' },
  ] as const;

  const originCoords = routeData?.origin_coords;
  const destinationCoords = routeData?.destination_coords;

  const uberUrl = originCoords && destinationCoords
    ? (() => {
        const pickup = {
          latitude: originCoords.latitude,
          longitude: originCoords.longitude,
          addressLine1: origin.trim(),
          addressLine2: origin.trim(),
        };
        const dropoff = {
          latitude: destinationCoords.latitude,
          longitude: destinationCoords.longitude,
          addressLine1: destination.trim(),
          addressLine2: destination.trim(),
        };
        const params = new URLSearchParams();
        params.set('pickup', JSON.stringify(pickup));
        params.set('drop[0]', JSON.stringify(dropoff));
        return `https://m.uber.com/looking?${params.toString()}`;
      })()
    : 'https://www.uber.com/in/en/';

  const filteredBookingOptions = bookingOptions.filter(
    (option) => activeFilter === 'all' || option.mode === activeFilter
  );

  const getBookingUrl = (mode: string, fallbackUrl: string) =>
    mode === 'taxi' ? uberUrl : fallbackUrl;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-300 text-xs font-bold">
          <Compass className="w-3.5 h-3.5" />
          <span>Route Information</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
          Check Route Availability
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
          Check whether verified route distances, transport schedules and fares are available for your journey.
        </p>
      </div>

      {/* Origin-Destination Input Form */}
      <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex-1 w-full space-y-1.5">
          <label htmlFor="route-origin" className="text-xs font-bold text-brand-text dark:text-dark-text">
            Origin City
          </label>
          <input
            id="route-origin"
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Enter origin city"
            className="w-full px-4 py-2.5 min-h-[42px] text-xs font-bold tm-input"
          />
        </div>

        <div className="hidden md:flex items-center justify-center p-2.5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-muted dark:text-dark-muted">
          <ArrowRight className="w-4 h-4" />
        </div>

        <div className="flex-1 w-full space-y-1.5">
          <label htmlFor="route-destination" className="text-xs font-bold text-brand-text dark:text-dark-text">
            Destination City
          </label>
          <input
            id="route-destination"
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Enter destination city"
            className="w-full px-4 py-2.5 min-h-[42px] text-xs font-bold tm-input"
          />
        </div>

        <div className="w-full md:w-auto space-y-1.5">
          <label htmlFor="route-journey-date" className="text-xs font-bold text-brand-text dark:text-dark-text">
            Journey Date
          </label>
          <input
            id="route-journey-date"
            type="date"
            value={journeyDate}
            min={getLocalDate()}
            onChange={(e) => setJourneyDate(e.target.value)}
            className="w-full px-3 py-2.5 min-h-[42px] text-xs font-bold tm-input"
          />
        </div>

        <button
          type="button"
          onClick={fetchRoutes}
          disabled={isLoading}
          className="w-full md:w-auto px-6 py-2.5 min-h-[42px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>Compare Routes</span>
        </button>
      </div>

      {/* Verified Route Summary */}
      {routeData?.data_verified && routeData && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-1">
            <span className="text-[11px] font-bold text-brand-muted dark:text-dark-muted uppercase">Total Distance</span>
            <p className="text-xl font-extrabold text-brand-text dark:text-dark-text">
              {routeData.distance_km != null ? `${routeData.distance_km.toFixed(1)} km` : 'Unavailable'}
            </p>
            <span className="text-[11px] text-brand-muted dark:text-dark-muted block">Direct corridor</span>
          </div>

          <div className="p-4 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-1">
            <span className="text-[11px] font-bold text-brand-muted dark:text-dark-muted uppercase">Fastest Option</span>
            <p className="text-xl font-extrabold text-brand-blue dark:text-blue-400">
              {routeData.fastest_option ? routeData.fastest_option.split(' ')[0] : 'Unavailable'}
            </p>
            <span className="text-[11px] text-brand-muted dark:text-dark-muted block">Shortest transit</span>
          </div>

          <div className="p-4 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-1">
            <span className="text-[11px] font-bold text-brand-muted dark:text-dark-muted uppercase">Most Economical</span>
            <p className="text-xl font-extrabold text-teal-700 dark:text-brand-teal">
              {routeData.cheapest_option ? routeData.cheapest_option.split(' ')[0] : 'Unavailable'}
            </p>
            <span className="text-[11px] text-brand-muted dark:text-dark-muted block">Lowest estimated fare</span>
          </div>

          <div className="p-4 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-1">
            <span className="text-[11px] font-bold text-brand-muted dark:text-dark-muted uppercase">Expressway Tolls</span>
            <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
              {routeData.toll_total_estimate != null ? `₹${routeData.toll_total_estimate.toLocaleString('en-IN')}` : 'Unavailable'}
            </p>
            <span className="text-[11px] text-brand-muted dark:text-dark-muted block">Fastag toll estimate</span>
          </div>
        </div>
      )}

      {/* Provider Status */}
      {routeData && !routeData.data_verified && (
        <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-2">
          <h3 className="font-bold text-sm text-amber-900 dark:text-amber-200">
            Live route data unavailable
          </h3>
          <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
            No verified road distance, transport schedules, fares or route connections are currently available.
            Travel options will appear here when a live route provider is configured.
          </p>
          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
            Data provider: {routeData.provider || 'Unavailable'}
          </span>
        </div>
      )}

      {/* AI Advice Callout */}
      {routeData?.ai_route_advice && (
        <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex items-start gap-3 text-xs text-brand-text dark:text-dark-text">
          <Sparkles className="w-4 h-4 text-brand-blue dark:text-blue-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">Route Information</span>
            <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed mt-0.5">{routeData.ai_route_advice}</p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      {routeData && (
      <div className="flex gap-2 border-b border-brand-border dark:border-dark-border pb-3 text-xs font-bold overflow-x-auto no-scrollbar">
        {(['all', 'flight', 'train', 'bus', 'taxi'] as const).map((tab) => (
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

      )}

      {/* Transport Options Cards Grid */}
      {isLoading && !routeData ? (
        <div className="p-8 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border text-center text-xs text-brand-muted dark:text-dark-muted">
          Checking route provider availability...
        </div>
      ) : routeData?.data_verified && filteredOptions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredOptions.map((opt, idx) => {
            const Icon = getModeIcon(opt.mode);
            return (
              <div
                key={idx}
                className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border flex flex-col justify-between space-y-4 hover:border-brand-blue/60 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-muted dark:text-dark-muted">
                          {opt.mode}
                        </span>
                        <h3 className="font-bold text-sm text-brand-text dark:text-dark-text truncate">
                          {opt.provider}
                        </h3>
                        {opt.route_name && (
                          <span className="text-xs text-brand-blue dark:text-blue-400 font-semibold block truncate">
                            {opt.route_name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-base font-extrabold text-brand-text dark:text-dark-text">
                        {opt.fare_estimated != null
                          ? `${opt.fare_currency || '₹'}${opt.fare_estimated.toLocaleString('en-IN')}`
                          : 'Fare unavailable'}
                      </span>
                      <span className="text-[11px] text-brand-muted dark:text-dark-muted block">{opt.frequency || 'Schedule unavailable'}</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex items-center justify-between text-xs gap-2">
                    <div className="space-y-0.5">
                      <span className="text-[10px] text-brand-muted dark:text-dark-muted block">Departure</span>
                      <span className="font-bold text-brand-text dark:text-dark-text">{opt.departure_time || 'Unavailable'}</span>
                    </div>
                    <div className="text-center px-2">
                      <span className="text-[11px] text-brand-muted dark:text-dark-muted block">{opt.duration_str || 'Duration unavailable'}</span>
                      <div className="w-12 sm:w-16 h-0.5 bg-brand-blue/50 mx-auto my-1" />
                    </div>
                    <div className="space-y-0.5 text-right">
                      <span className="text-[10px] text-brand-muted dark:text-dark-muted block">Arrival</span>
                      <span className="font-bold text-brand-text dark:text-dark-text">{opt.arrival_time || 'Unavailable'}</span>
                    </div>
                  </div>

                  {opt.highlights && (
                    <ul className="text-xs text-brand-muted dark:text-dark-muted space-y-1">
                      {opt.highlights.map((h, hIdx) => (
                        <li key={hIdx} className="flex items-center gap-1.5">
                          <span className="text-brand-teal text-xs font-bold">✓</span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-3 border-t border-brand-border dark:border-dark-border flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-brand-muted dark:text-dark-muted flex items-center gap-1">
                    <Leaf className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{opt.carbon_kg != null ? `${opt.carbon_kg} kg CO₂` : 'Emissions unavailable'}</span>
                  </span>

                  {opt.booking_reference_url && (
                    <a
                      href={opt.booking_reference_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:bg-brand-blue hover:text-white hover:border-brand-blue text-xs font-bold text-brand-text dark:text-dark-text transition-colors flex items-center gap-1.5"
                    >
                      <span>Check Schedule</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : routeData?.data_verified ? (
        <div className="p-10 rounded-2xl bg-brand-surface dark:bg-dark-card border border-dashed border-brand-border dark:border-dark-border text-center text-xs text-brand-muted dark:text-dark-muted">
          No routes found for this transport filter.
        </div>
      ) : null}

      {/* External Booking Platforms */}
      {routeData && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-brand-text dark:text-dark-text">
              Book or Check Availability
            </h2>
            <p className="text-xs text-brand-muted dark:text-dark-muted">
              Search these platforms for your selected journey. Live fares, schedules and seat availability are provided by the booking platforms.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-xs text-brand-text dark:text-dark-text">
            <span className="font-bold">Your journey:</span>{' '}
            {origin.trim()} <ArrowRight className="inline w-3 h-3 mx-1" /> {destination.trim()}
            <span className="block mt-1">
              <span className="font-bold">Journey date:</span>{' '}
              {new Date(`${journeyDate}T00:00:00`).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'short', year: 'numeric'
              })}
            </span>
            <p className="mt-1 text-[11px] text-brand-muted dark:text-dark-muted">
              Booking platforms may ask you to enter the journey details again. No live booking inventory is currently connected to TravelMate AI.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredBookingOptions.map((option) => {
              const Icon = getModeIcon(option.mode);
              return (
                <div
                  key={option.mode}
                  className="p-4 sm:p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-brand-text dark:text-dark-text">{option.name}</h3>
                      <p className="text-xs text-brand-muted dark:text-dark-muted">{option.description}</p>
                      <span className="text-[10px] uppercase font-bold text-brand-blue dark:text-blue-400">{option.mode}</span>
                    </div>
                  </div>
                  <a
                    href={getBookingUrl(option.mode, option.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 px-3 py-2 rounded-xl bg-brand-blue hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                    aria-label={`Open ${option.name} for ${origin} to ${destination}`}
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Multi-Modal Routes Section */}
      {routeData?.data_verified && routeData?.multi_modal_routes && routeData.multi_modal_routes.length > 0 && (
        <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
          <div className="flex items-center gap-2.5">
            <Route className="w-5 h-5 text-brand-teal shrink-0" />
            <div>
              <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text">
                Multi-Modal Hybrid Route
              </h3>
              <p className="text-xs text-brand-muted dark:text-dark-muted">
                Step-by-step connections based on verified transport provider information.
              </p>
            </div>
          </div>

          {routeData.multi_modal_routes.map((mm, idx) => (
            <div key={idx} className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-brand-text dark:text-dark-text">{mm.title}</span>
                <span className="text-teal-700 dark:text-brand-teal">
                  {mm.total_fare != null ? `Total: ₹${mm.total_fare}` : 'Fare unavailable'}
                  {mm.total_duration_minutes != null
                    ? ` • ${Math.floor(mm.total_duration_minutes / 60)}h ${mm.total_duration_minutes % 60}m`
                    : ' • Duration unavailable'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {mm.legs.map((leg) => (
                  <div
                    key={leg.step_number}
                    className="p-3.5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-1 text-xs"
                  >
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-300 uppercase">
                      Leg {leg.step_number}: {leg.mode}
                    </span>
                    <h4 className="font-bold text-brand-text dark:text-dark-text mt-1">
                      {leg.from_point} → {leg.to_point}
                    </h4>
                    <p className="text-[11px] text-brand-muted dark:text-dark-muted leading-snug">
                      {leg.instructions}
                    </p>
                    <div className="flex justify-between text-[11px] text-brand-muted dark:text-dark-muted pt-1 font-semibold">
                      <span>{leg.duration_minutes} mins</span>
                      <span>₹{leg.fare}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
