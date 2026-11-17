import React, { useState, useEffect } from 'react';
import {
  Compass,
  Plane,
  Train,
  Bus,
  Car,
  Clock,
  ArrowRight,
  TrendingDown,
  Sparkles,
  Layers,
  Leaf,
  ExternalLink,
  RefreshCw,
  Search,
  Route
} from 'lucide-react';
import { api } from '../services/api';
import { RouteComparison, TransportOption } from '../types';
import { useUIStore } from '../store/uiStore';

export const RouteIntelligencePage: React.FC = () => {
  const { addToast } = useUIStore();
  const [origin, setOrigin] = useState('Delhi');
  const [destination, setDestination] = useState('Jaipur');
  const [routeData, setRouteData] = useState<RouteComparison | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'flight' | 'train' | 'bus' | 'taxi'>('all');

  useEffect(() => {
    fetchRoutes();
  }, []);

  const fetchRoutes = async () => {
    setIsLoading(true);
    try {
      const data = await api.compareRoutes(origin, destination);
      setRouteData(data);
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Route Calculation Notice',
        message: 'Could not fetch route comparison. Showing standard travel intelligence.',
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-2">
          <Compass className="w-3.5 h-3.5" />
          <span>Module 6 — Route & Multi-Transport Intelligence Engine</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
          Compare Multi-Modal Travel Options
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Side-by-side analysis of Flights, Trains (Vande Bharat / IRCTC), Interstate Buses, Taxis, Toll estimates, and Multi-modal routes.
        </p>
      </div>

      {/* Origin-Destination Input Form */}
      <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center gap-4">
        <div className="flex-1 w-full space-y-1">
          <label className="text-xs font-bold text-slate-600 dark:text-slate-400">
            Origin City
          </label>
          <input
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="e.g. Delhi"
            className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white font-bold outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="hidden sm:flex items-center justify-center p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 mt-5">
          <ArrowRight className="w-4 h-4" />
        </div>

        <div className="flex-1 w-full space-y-1">
          <label className="text-xs font-bold text-slate-600 dark:text-slate-400">
            Destination City
          </label>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="e.g. Jaipur"
            className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white font-bold outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          onClick={fetchRoutes}
          disabled={isLoading}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/25 active:scale-95 transition-all flex items-center justify-center gap-2 mt-0 sm:mt-5"
        >
          {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>Compare Routes</span>
        </button>
      </div>

      {/* Summary Scorecard Row */}
      {routeData && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Total Distance</span>
            <p className="text-xl font-extrabold text-navy-900 dark:text-white">
              {routeData.distance_km} km
            </p>
            <span className="text-[10px] text-slate-400">Direct highway line</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Fastest Option</span>
            <p className="text-xl font-extrabold text-blue-600 dark:text-blue-400">
              {routeData.fastest_option ? routeData.fastest_option.split(' ')[0] : 'Flight'}
            </p>
            <span className="text-[10px] text-slate-400">Shortest door-to-door transit</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Most Economical</span>
            <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {routeData.cheapest_option ? routeData.cheapest_option.split(' ')[0] : 'Train'}
            </p>
            <span className="text-[10px] text-slate-400">Lowest estimated fare</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Expressway Tolls</span>
            <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
              ₹{routeData.toll_total_estimate}
            </p>
            <span className="text-[10px] text-slate-400">Fastag enabled toll plazas</span>
          </div>
        </div>
      )}

      {/* AI Advice Callout */}
      {routeData?.ai_route_advice && (
        <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 flex items-start gap-3 text-xs text-indigo-900 dark:text-indigo-200">
          <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">AI Route Intelligence Recommendation:</span>
            <p className="text-[11px] opacity-90 leading-relaxed">{routeData.ai_route_advice}</p>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-bold">
        {(['all', 'flight', 'train', 'bus', 'taxi'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveFilter(tab)}
            className={`px-3 py-1.5 rounded-xl capitalize transition-colors ${
              activeFilter === tab
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Transport Options Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredOptions.map((opt, idx) => {
          const Icon = getModeIcon(opt.mode);
          return (
            <div
              key={idx}
              className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        {opt.mode}
                      </span>
                      <h4 className="font-bold text-sm text-navy-900 dark:text-white">
                        {opt.provider}
                      </h4>
                      {opt.route_name && (
                        <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold block">
                          {opt.route_name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-base font-extrabold text-navy-900 dark:text-white">
                      ₹{opt.fare_estimated?.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400 block">{opt.frequency}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-slate-400">Departure</span>
                    <span className="font-bold text-navy-900 dark:text-white">{opt.departure_time}</span>
                  </div>
                  <div className="text-center px-2">
                    <span className="text-[10px] text-slate-400 block">{opt.duration_str}</span>
                    <div className="w-16 h-0.5 bg-indigo-400/50 mx-auto my-1" />
                  </div>
                  <div className="space-y-0.5 text-right">
                    <span className="text-[10px] text-slate-400">Arrival</span>
                    <span className="font-bold text-navy-900 dark:text-white">{opt.arrival_time}</span>
                  </div>
                </div>

                {opt.highlights && (
                  <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                    {opt.highlights.map((h, hIdx) => (
                      <li key={hIdx} className="flex items-center gap-1.5">
                        <span className="text-teal-500 text-xs">✓</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Leaf className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{opt.carbon_kg} kg CO₂</span>
                </span>

                {opt.booking_reference_url && (
                  <a
                    href={opt.booking_reference_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white text-xs font-bold transition-colors flex items-center gap-1.5"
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

      {/* Multi-Modal Routes Section (Feature 60) */}
      {routeData?.multi_modal_routes && routeData.multi_modal_routes.length > 0 && (
        <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Route className="w-5 h-5 text-teal-500" />
            <div>
              <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
                Multi-Modal Hybrid Route (Intermodal Travel)
              </h3>
              <p className="text-xs text-slate-500">
                Seamless step-by-step connections combining Metro transit, Vande Bharat Superfast, and local Auto-rickshaws.
              </p>
            </div>
          </div>

          {routeData.multi_modal_routes.map((mm, idx) => (
            <div key={idx} className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-navy-900 dark:text-white">{mm.title}</span>
                <span className="text-teal-600 dark:text-teal-400">Total: ₹{mm.total_fare} • {Math.floor(mm.total_duration_minutes / 60)}h {mm.total_duration_minutes % 60}m</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {mm.legs.map((leg) => (
                  <div
                    key={leg.step_number}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs"
                  >
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 uppercase">
                      Leg {leg.step_number}: {leg.mode}
                    </span>
                    <h5 className="font-bold text-navy-900 dark:text-white mt-1">
                      {leg.from_point} → {leg.to_point}
                    </h5>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      {leg.instructions}
                    </p>
                    <div className="flex justify-between text-[10px] text-slate-400 pt-1 font-semibold">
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
