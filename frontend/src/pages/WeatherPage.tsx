import React, { useState, useEffect } from 'react';
import {
  CloudSun,
  Search,
  Droplets,
  Wind,
  Sun,
  ShieldAlert,
  Sparkles,
  CheckSquare,
  Square,
  ArrowRight,
  RefreshCw,
  Thermometer,
  Layers,
  Calendar
} from 'lucide-react';
import { api } from '../services/api';
import { WeatherData } from '../types';
import { useUIStore } from '../store/uiStore';

export const WeatherPage: React.FC = () => {
  const { addToast } = useUIStore();
  const [city, setCity] = useState('Jaipur, Rajasthan');
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [packedItems, setPackedItems] = useState<string[]>([]);

  // Comparison State (Feature 51)
  const [compareDestA, setCompareDestA] = useState('Jaipur');
  const [compareDestB, setCompareDestB] = useState('Goa');
  const [comparisonResult, setComparisonResult] = useState<any>(null);
  const [isComparing, setIsComparing] = useState(false);

  const quickCities = ['Jaipur', 'Goa', 'Munnar', 'Varanasi', 'Manali', 'Delhi'];

  useEffect(() => {
    fetchWeather(city);
  }, []);

  const fetchWeather = async (targetCity: string) => {
    setIsLoading(true);
    try {
      const data = await api.getWeatherForecast(targetCity);
      setWeatherData(data);
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Weather Sync Notice',
        message: 'Could not load live Open-Meteo data. Showing regional forecast.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompare = async () => {
    setIsComparing(true);
    try {
      const res = await api.compareWeather(compareDestA, compareDestB);
      setComparisonResult(res);
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Comparison Failed',
        message: 'Please try different destinations.',
      });
    } finally {
      setIsComparing(false);
    }
  };

  const togglePacked = (item: string) => {
    if (packedItems.includes(item)) {
      setPackedItems(packedItems.filter((i) => i !== item));
    } else {
      setPackedItems([...packedItems, item]);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 text-xs font-bold mb-2">
            <CloudSun className="w-3.5 h-3.5" />
            <span>Module 5 — Open-Meteo Weather Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
            Live Weather Forecast & Smart Packing Checklist
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time meteorological monitoring, rain probabilities, severe alerts, destination comparison, and dynamic packing recommendations.
          </p>
        </div>

        {/* Quick Search */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchWeather(city)}
              placeholder="Search destination..."
              className="pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 text-navy-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <button
            onClick={() => fetchWeather(city)}
            disabled={isLoading}
            className="p-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow transition-all"
          >
            {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Quick City Shortcut Pills */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-slate-400">Popular:</span>
        {quickCities.map((c) => (
          <button
            key={c}
            onClick={() => {
              setCity(c);
              fetchWeather(c);
            }}
            className={`px-3 py-1 rounded-full font-semibold transition-colors ${
              city.toLowerCase().includes(c.toLowerCase())
                ? 'bg-amber-500 text-white'
                : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-400'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Current Weather Hero Card */}
      {weatherData && (
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white p-8 shadow-xl">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-xs uppercase tracking-wider font-extrabold text-amber-100">
                Current Meteorological Conditions
              </span>
              <h2 className="text-3xl font-extrabold">{weatherData.destination}</h2>
              <p className="text-amber-100 text-sm font-semibold capitalize">
                {weatherData.current.condition} • Feels like {weatherData.current.feels_like_c}°C
              </p>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-right">
                <span className="text-5xl font-extrabold">
                  {weatherData.current.temperature_c}°
                </span>
                <span className="text-xl font-bold">C</span>
              </div>
            </div>
          </div>

          {/* Sub-Metrics Grid */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8 pt-6 border-t border-white/20 text-xs">
            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-amber-200" />
              <div>
                <span className="text-amber-100 block">Humidity</span>
                <span className="font-extrabold">{weatherData.current.humidity_percent}%</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Wind className="w-4 h-4 text-amber-200" />
              <div>
                <span className="text-amber-100 block">Wind Speed</span>
                <span className="font-extrabold">{weatherData.current.wind_speed_kmh} km/h</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Sun className="w-4 h-4 text-amber-200" />
              <div>
                <span className="text-amber-100 block">UV Index</span>
                <span className="font-extrabold">{weatherData.current.uv_index} (Moderate)</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-amber-200" />
              <div>
                <span className="text-amber-100 block">Air Quality</span>
                <span className="font-extrabold">{weatherData.current.air_quality || 'Good'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Severe Weather Alerts (Feature 50) */}
      {weatherData?.alerts && weatherData.alerts.length > 0 && (
        <div className="space-y-3">
          {weatherData.alerts.map((alert, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs space-y-1"
            >
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>{alert.headline}</span>
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-rose-200 dark:bg-rose-800 text-rose-800 dark:text-rose-200">
                  {alert.severity}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed opacity-95">{alert.description}</p>
              <p className="text-[10px] font-bold text-rose-700 dark:text-rose-400 pt-1">
                Recommended Action: {alert.recommended_action}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 7-Day Weather Forecast Grid (Features 48-49) */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-navy-900 dark:text-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span>7-Day Comprehensive Forecast & Rain Predictions</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {weatherData?.daily_forecast?.map((day, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-2 flex flex-col justify-between"
            >
              <div>
                <span className="text-xs font-bold text-navy-900 dark:text-white block">
                  {day.day_name}
                </span>
                <span className="text-[10px] text-slate-400 block">{day.date}</span>
              </div>

              <div className="py-2">
                <Sun className="w-6 h-6 text-amber-500 mx-auto" />
                <span className="text-xs font-extrabold text-navy-900 dark:text-white mt-1 block">
                  {day.temp_max_c}° / {day.temp_min_c}°
                </span>
                <span className="text-[10px] text-slate-500 block truncate">
                  {day.weather_description}
                </span>
              </div>

              {/* Rain Probability Bar */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Rain Chance</span>
                  <span className="font-bold text-blue-500">{day.precipitation_probability}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${day.precipitation_probability}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Side-by-Side: AI Weather Advice & Smart Packing Suggestions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* AI Recommendations */}
        <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-teal-600 dark:text-teal-400">
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span>AI Weather Recommendations</span>
          </div>
          <h4 className="font-extrabold text-base text-navy-900 dark:text-white">
            Travel Comfort & Sightseeing Windows
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {weatherData?.ai_recommendations}
          </p>
        </div>

        {/* Smart Packing Suggestions (Feature 53) */}
        <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400">
              <CheckSquare className="w-4 h-4" />
              <span>Smart Packing Suggestions</span>
            </div>
            <span className="text-[11px] text-slate-400 font-semibold">
              {packedItems.length} of {weatherData?.packing_suggestions?.length || 0} packed
            </span>
          </div>
          <h4 className="font-extrabold text-base text-navy-900 dark:text-white">
            Destination-Specific Packing List
          </h4>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {weatherData?.packing_suggestions?.map((item, idx) => {
              const isPacked = packedItems.includes(item);
              return (
                <button
                  key={idx}
                  onClick={() => togglePacked(item)}
                  className={`w-full p-2.5 rounded-xl border text-left text-xs transition-colors flex items-center gap-2.5 ${
                    isPacked
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 line-through'
                      : 'bg-slate-50 dark:bg-navy-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isPacked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span>{item}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Destination Weather Comparison (Feature 51) */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-blue-50/60 to-teal-50/60 dark:from-navy-900 dark:to-navy-900 border border-blue-200 dark:border-blue-900 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
              Feature 51 — Destination Comparison Tool
            </span>
            <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
              Compare Weather Between Two Travel Destinations
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={compareDestA}
            onChange={(e) => setCompareDestA(e.target.value)}
            placeholder="Destination A (e.g. Jaipur)"
            className="px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
          />
          <span className="text-xs font-bold text-slate-400">VS</span>
          <input
            type="text"
            value={compareDestB}
            onChange={(e) => setCompareDestB(e.target.value)}
            placeholder="Destination B (e.g. Goa)"
            className="px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
          />
          <button
            onClick={handleCompare}
            disabled={isComparing}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 active:scale-95 transition-all flex items-center gap-1.5"
          >
            {isComparing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
            <span>Compare Weather</span>
          </button>
        </div>

        {comparisonResult && (
          <div className="p-4 rounded-2xl bg-white dark:bg-navy-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <h4 className="font-bold text-navy-900 dark:text-white">AI Comparative Verdict</h4>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {comparisonResult.ai_verdict}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
