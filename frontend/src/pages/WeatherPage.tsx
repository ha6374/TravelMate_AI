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
        message: 'Could not load live Open-Meteo data. Please retry.',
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-bold">
            <CloudSun className="w-3.5 h-3.5" />
            <span>Open-Meteo Weather Intelligence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
            Live Weather Forecast & Smart Packing Checklist
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
            Real-time forecasts, rain probabilities, severe alerts, destination comparison, and packing advice.
          </p>
        </div>

        {/* Quick Search */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search destination weather"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchWeather(city)}
              placeholder="Search destination..."
              className="w-full pl-9 pr-3 py-2 min-h-[42px] text-xs tm-input"
            />
          </div>
          <button
            type="button"
            onClick={() => fetchWeather(city)}
            disabled={isLoading}
            aria-label="Search weather"
            className="px-4 py-2 min-h-[42px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span className="hidden xs:inline">Check</span>
          </button>
        </div>
      </div>

      {/* Quick City Shortcut Pills */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-brand-muted dark:text-dark-muted">Popular:</span>
        {quickCities.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setCity(c);
              fetchWeather(c);
            }}
            className={`px-3 py-1.5 rounded-full font-semibold transition-colors border cursor-pointer ${
              city.toLowerCase().includes(c.toLowerCase())
                ? 'bg-brand-blue text-white border-brand-blue'
                : 'bg-brand-surface dark:bg-dark-card border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text hover:border-brand-blue'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Loading State */}
      {isLoading && !weatherData && (
        <div className="p-8 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border text-center text-xs text-brand-muted dark:text-dark-muted">
          Fetching Open-Meteo meteorological data...
        </div>
      )}

      {/* Current Weather Hero Card */}
      {weatherData && (
        <div className="rounded-2xl bg-brand-navy text-white border border-dark-border p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs uppercase tracking-wider font-bold text-brand-teal">
                Current Meteorological Conditions
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold">{weatherData.destination}</h2>
              <p className="text-slate-300 text-xs sm:text-sm font-medium capitalize">
                {weatherData.current.condition} • Feels like {weatherData.current.feels_like_c}°C
              </p>
            </div>

            <div className="flex items-baseline gap-1">
              <span className="text-4xl sm:text-5xl font-extrabold">
                {weatherData.current.temperature_c}°
              </span>
              <span className="text-xl font-bold text-brand-teal">C</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-white/15 text-xs">
            <div className="flex items-center gap-2.5">
              <Droplets className="w-4 h-4 text-brand-teal shrink-0" />
              <div>
                <span className="text-slate-400 block">Humidity</span>
                <span className="font-bold">{weatherData.current.humidity_percent}%</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Wind className="w-4 h-4 text-brand-teal shrink-0" />
              <div>
                <span className="text-slate-400 block">Wind Speed</span>
                <span className="font-bold">{weatherData.current.wind_speed_kmh} km/h</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-slate-400 block">UV Index</span>
                <span className="font-bold">{weatherData.current.uv_index}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Thermometer className="w-4 h-4 text-blue-400 shrink-0" />
              <div>
                <span className="text-slate-400 block">Air Quality</span>
                <span className="font-bold">{weatherData.current.air_quality || 'Good'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Severe Weather Alerts */}
      {weatherData?.alerts && weatherData.alerts.length > 0 && (
        <div className="space-y-3">
          {weatherData.alerts.map((alert, idx) => (
            <div
              key={idx}
              role="alert"
              className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 text-xs space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                <span className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400" />
                  <span>{alert.headline}</span>
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] bg-red-200 dark:bg-red-800 text-red-900 dark:text-red-100 uppercase">
                  {alert.severity}
                </span>
              </div>
              <p className="text-xs leading-relaxed opacity-95">{alert.description}</p>
              <p className="text-[11px] font-bold pt-0.5">
                Recommended Action: {alert.recommended_action}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 7-Day Weather Forecast Grid */}
      {weatherData?.daily_forecast && weatherData.daily_forecast.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-base sm:text-lg font-bold text-brand-text dark:text-dark-text flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-blue dark:text-blue-400" />
            <span>7-Day Forecast & Rain Probability</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {weatherData.daily_forecast.map((day: any, idx: number) => {
              const maxT = day.temp_max_c ?? day.max_temp_c ?? '—';
              const minT = day.temp_min_c ?? day.min_temp_c ?? '—';
              const desc = day.weather_description ?? day.condition ?? 'Clear';
              const rainProb = day.precipitation_probability ?? day.rain_probability ?? null;
              return (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border text-center space-y-2 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-xs font-bold text-brand-text dark:text-dark-text block">
                      {day.day_name}
                    </span>
                    <span className="text-[11px] text-brand-muted dark:text-dark-muted block">{day.date}</span>
                  </div>

                  <div className="py-1.5">
                    <Sun className="w-6 h-6 text-amber-500 mx-auto" />
                    <span className="text-xs font-extrabold text-brand-text dark:text-dark-text mt-1.5 block">
                      {maxT}° / {minT}°
                    </span>
                    <span className="text-[11px] text-brand-muted dark:text-dark-muted block truncate">
                      {desc}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-brand-border dark:border-dark-border space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-brand-muted dark:text-dark-muted">
                      <span>Rain</span>
                      <span className="font-bold text-brand-blue dark:text-blue-400">{rainProb === null ? 'Unavailable' : `${rainProb}%`}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-brand-bg dark:bg-dark-subtle overflow-hidden">
                      <div
                        className="h-full bg-brand-blue rounded-full"
                        style={{ width: rainProb === null ? "0%" : `${Math.max(0, Math.min(100, rainProb))}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AI Advice & Smart Packing Suggestions */}
      {weatherData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-brand-teal">
              <Sparkles className="w-4 h-4" />
              <span>AI Weather Recommendations</span>
            </div>
            <h4 className="font-extrabold text-base text-brand-text dark:text-dark-text">
              Travel Comfort & Sightseeing Windows
            </h4>
            <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted leading-relaxed">
              {weatherData.ai_recommendations || 'Check daily forecasts for optimal outdoor sightseeing windows.'}
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-brand-blue dark:text-blue-400">
                <CheckSquare className="w-4 h-4" />
                <span>Smart Packing Checklist</span>
              </div>
              <span className="text-[11px] text-brand-muted dark:text-dark-muted font-semibold">
                {packedItems.length} of {(weatherData.packing_suggestions || []).length} packed
              </span>
            </div>
            <h4 className="font-extrabold text-base text-brand-text dark:text-dark-text">
              Destination-Specific Packing List
            </h4>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {(weatherData.packing_suggestions || []).map((item, idx) => {
                const isPacked = packedItems.includes(item);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => togglePacked(item)}
                    className={`w-full p-2.5 min-h-[40px] rounded-xl border text-left text-xs transition-colors flex items-center gap-2.5 cursor-pointer ${
                      isPacked
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 line-through'
                        : 'bg-brand-bg dark:bg-dark-subtle border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text'
                    }`}
                  >
                    {isPacked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-brand-muted dark:text-dark-muted shrink-0" />
                    )}
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Destination Weather Comparison */}
      <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
        <div>
          <span className="text-xs font-bold text-brand-blue dark:text-blue-400 uppercase tracking-wider block">
            Destination Comparison Tool
          </span>
          <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text">
            Compare Weather Between Two Travel Destinations
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto] items-center gap-3">
          <input
            type="text"
            aria-label="Comparison destination A"
            value={compareDestA}
            onChange={(e) => setCompareDestA(e.target.value)}
            placeholder="Destination A (e.g. Jaipur)"
            className="w-full px-3.5 py-2.5 min-h-[42px] text-xs tm-input"
          />
          <span className="text-xs font-bold text-brand-muted dark:text-dark-muted text-center">VS</span>
          <input
            type="text"
            aria-label="Comparison destination B"
            value={compareDestB}
            onChange={(e) => setCompareDestB(e.target.value)}
            placeholder="Destination B (e.g. Goa)"
            className="w-full px-3.5 py-2.5 min-h-[42px] text-xs tm-input"
          />
          <button
            type="button"
            onClick={handleCompare}
            disabled={isComparing}
            className="w-full sm:w-auto px-5 py-2.5 min-h-[42px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isComparing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
            <span>Compare Weather</span>
          </button>
        </div>

        {comparisonResult && (
          <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-1.5 text-xs">
            <h4 className="font-bold text-brand-text dark:text-dark-text">AI Comparative Verdict</h4>
            <p className="text-brand-muted dark:text-dark-muted leading-relaxed">
              {comparisonResult.ai_verdict}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
