import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Sparkles,
  MapPin,
  Users,
  Utensils,
  Clock,
  Send,
  Save,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  AlertCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { TripPlanRequest } from '../types';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';
import { useUIStore } from '../store/uiStore';

const getDateInputValue = (offsetDays = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const TripPlannerPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [startDate, setStartDate] = useState(getDateInputValue());
  const [endDate, setEndDate] = useState(getDateInputValue(3));
  const [budget, setBudget] = useState(25000);
  const [partyType, setPartyType] = useState<'solo' | 'couple' | 'family' | 'group'>('solo');
  const [groupSize, setGroupSize] = useState(1);
  const [dietary, setDietary] = useState<'vegetarian' | 'vegan' | 'halal' | 'any'>('vegetarian');
  const [pace, setPace] = useState<'relaxed' | 'moderate' | 'fast'>('moderate');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['heritage', 'food', 'photography']);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isModifying, setIsModifying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [itinerary, setItinerary] = useState<any>(null);
  const [modificationPrompt, setModificationPrompt] = useState('');
  const [expandedDay, setExpandedDay] = useState<number>(1);

  const interestOptions = [
    'heritage', 'food', 'nature', 'photography', 'culture', 'relaxation', 'adventure', 'shopping'
  ];

  useEffect(() => {
    handleGeneratePlan();
  }, []);

  const handleInterestToggle = (interest: string) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter((i) => i !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const handleGeneratePlan = async () => {
    if (!destination.trim()) {
      setPlanError('Please enter a destination before generating your itinerary.');
      return;
    }

    setIsGenerating(true);
    setPlanError(null);
    try {
      const req: TripPlanRequest = {
        destination,
        start_date: startDate,
        end_date: endDate,
        budget,
        budget_currency: 'INR',
        party_type: partyType,
        group_size: groupSize,
        interests: selectedInterests,
        dietary,
        pace,
      };

      const plan = await api.generateTripPlan(req);
      setItinerary(plan);
      setExpandedDay(1);
      addToast({
        type: 'success',
        title: 'Itinerary Generated',
        message: `Personalized ${plan.days?.length || 3}-day schedule for ${destination} is ready!`,
      });
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Could not generate plan. Please try again.';
      setPlanError(msg);
      addToast({
        type: 'error',
        title: 'Generation Failed',
        message: msg,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleModifyPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modificationPrompt.trim() || !itinerary) return;

    setIsModifying(true);
    try {
      const updated = await api.modifyTripPlan(itinerary, modificationPrompt);
      setItinerary(updated);
      setModificationPrompt('');
      addToast({
        type: 'success',
        title: 'Plan Modified',
        message: 'AI successfully adjusted your activities and schedule!',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Modification Failed',
        message: 'Could not modify plan.',
      });
    } finally {
      setIsModifying(false);
    }
  };

  const handleSaveTrip = async () => {
    if (!itinerary) return;
    setIsSaving(true);
    try {
      const savePayload = {
        ...itinerary,
        title: itinerary.title?.trim() || `${destination.trim()} Trip`,
        destination: itinerary.destination || destination.trim(),
        start_date: itinerary.days?.[0]?.date || startDate,
        end_date: itinerary.days?.[itinerary.days.length - 1]?.date || endDate,
        budget,
        budget_currency: 'INR',
        party_type: partyType,
        group_size: groupSize,
        notes: itinerary.notes ?? null,
      };

      const saved = await api.saveTrip(savePayload);
      try {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      } catch {
        // Ignore if canvas unavailable
      }
      addToast({
        type: 'success',
        title: 'Trip Saved Permanently',
        message: `Saved to your trips library. Trip ID #${saved.id}`,
      });
      navigate(`/trips/${saved.id}`);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: 'Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const currentDayActivities =
    itinerary?.days?.find((d: any) => d.day_number === expandedDay)?.activities || [];

  const mapMarkers: MarkerPoint[] = currentDayActivities
    .filter((act: any) =>
      Number.isFinite(Number(act.latitude)) &&
      Number.isFinite(Number(act.longitude)) &&
      act.latitude !== null &&
      act.longitude !== null &&
      Number(act.latitude) >= -90 &&
      Number(act.latitude) <= 90 &&
      Number(act.longitude) >= -180 &&
      Number(act.longitude) <= 180 &&
      act.location_verified === true
    )
    .map((act: any, idx: number) => ({
      id: idx + 1,
      title: act.title,
      latitude: Number(act.latitude),
      longitude: Number(act.longitude),
      address: act.location_name,
      category: act.category,
    }));

  const mapCenter = mapMarkers.length > 0
    ? { latitude: mapMarkers[0].latitude, longitude: mapMarkers[0].longitude }
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Trip Planner & Itinerary Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
            Plan Your Journey with Autonomous AI
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
            Day-wise scheduling, budget allocations, dietary curation, and natural language revisions.
          </p>
        </div>

        {itinerary && (
          <button
            type="button"
            onClick={handleSaveTrip}
            disabled={isSaving}
            className="self-start md:self-auto px-5 py-2.5 min-h-[42px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save to My Trips</span>
          </button>
        )}
      </div>

      {planError && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{planError}</span>
          </div>
          <button
            type="button"
            onClick={handleGeneratePlan}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white font-bold text-xs cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Grid: Input Wizard (Left) & Itinerary View (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Parameters Card */}
        <div className="lg:col-span-4 p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs space-y-5">
          <h2 className="font-extrabold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-blue dark:text-blue-400" />
            <span>Trip Parameters</span>
          </h2>

          <div className="space-y-4">
            {/* Destination */}
            <div className="space-y-1.5">
              <label htmlFor="planner-destination" className="text-xs font-bold text-brand-text dark:text-dark-text">
                Destination
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="planner-destination"
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Jaipur, Rajasthan"
                  className="w-full pl-10 pr-3.5 py-2.5 min-h-[42px] text-xs font-semibold tm-input"
                />
              </div>
            </div>

            {/* Dates (stacks on 320px-430px, 2-col on sm+) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="planner-start" className="text-xs font-bold text-brand-text dark:text-dark-text">
                  Start Date
                </label>
                <input
                  id="planner-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs tm-input"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="planner-end" className="text-xs font-bold text-brand-text dark:text-dark-text">
                  End Date
                </label>
                <input
                  id="planner-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs tm-input"
                />
              </div>
            </div>

            {/* Budget Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="planner-budget" className="font-bold text-brand-text dark:text-dark-text">Total Budget (INR)</label>
                <span className="font-extrabold text-brand-blue dark:text-blue-400">₹{budget.toLocaleString()}</span>
              </div>
              <input
                id="planner-budget"
                type="range"
                min="5000"
                max="150000"
                step="2500"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full accent-brand-blue cursor-pointer"
              />
            </div>

            {/* Party Type */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-brand-text dark:text-dark-text flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-brand-muted dark:text-dark-muted" />
                <span>Party Composition</span>
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs font-bold">
                {(['solo', 'couple', 'family', 'group'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setPartyType(type);
                      if (type === 'solo') setGroupSize(1);
                      if (type === 'couple') setGroupSize(2);
                      if (type === 'family') setGroupSize(4);
                      if (type === 'group') setGroupSize(5);
                    }}
                    className={`py-2 min-h-[38px] rounded-xl capitalize transition-colors cursor-pointer ${
                      partyType === type
                        ? 'bg-brand-blue text-white'
                        : 'bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text hover:border-brand-blue'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Dietary Preference */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-brand-text dark:text-dark-text flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-brand-muted dark:text-dark-muted" />
                <span>Dietary Preference</span>
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold">
                {(['vegetarian', 'vegan', 'halal', 'any'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDietary(d)}
                    className={`py-2 px-3 min-h-[38px] rounded-xl capitalize text-left transition-colors cursor-pointer ${
                      dietary === d
                        ? 'bg-teal-600 text-white'
                        : 'bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text hover:border-brand-teal'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Travel Pace */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-brand-text dark:text-dark-text flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-brand-muted dark:text-dark-muted" />
                <span>Travel Pace</span>
              </span>
              <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
                {(['relaxed', 'moderate', 'fast'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPace(p)}
                    className={`py-2 min-h-[38px] rounded-xl capitalize transition-colors cursor-pointer ${
                      pace === p
                        ? 'bg-brand-navy dark:bg-brand-blue text-white'
                        : 'bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Interests Chips */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-brand-text dark:text-dark-text block">
                Interests & Activities
              </span>
              <div className="flex flex-wrap gap-1.5">
                {interestOptions.map((item) => {
                  const isSel = selectedInterests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleInterestToggle(item)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold capitalize transition-colors cursor-pointer border ${
                        isSel
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-brand-blue dark:text-blue-300 border-brand-blue/50'
                          : 'bg-brand-bg dark:bg-dark-subtle text-brand-muted dark:text-dark-muted border-brand-border dark:border-dark-border hover:text-brand-text dark:hover:text-dark-text'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleGeneratePlan}
              disabled={isGenerating}
              className="w-full py-3 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Itinerary...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{itinerary ? 'Regenerate Itinerary' : 'Generate Itinerary'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Generated Schedule & Interactive View (Right) */}
        <div className="lg:col-span-8 space-y-6">
          {isGenerating && !itinerary && (
            <div className="p-8 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border text-center space-y-2 text-xs text-brand-muted dark:text-dark-muted">
              <RefreshCw className="w-6 h-6 animate-spin text-brand-blue mx-auto" />
              <p className="font-semibold text-brand-text dark:text-dark-text">Generating personalized itinerary...</p>
            </div>
          )}

          {itinerary && (
            <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-border dark:border-dark-border pb-4">
                <div>
                  <span className="text-xs font-bold text-teal-700 dark:text-brand-teal">
                    {itinerary.recommended_duration_days || 3} Days Recommended
                  </span>
                  <h2 className="text-xl font-extrabold text-brand-text dark:text-dark-text">
                    {itinerary.title}
                  </h2>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs text-brand-muted dark:text-dark-muted block">
                    {itinerary.estimated_total_cost != null ? 'Estimated Cost' : 'Live Cost Data'}
                  </span>
                  <span className="text-sm font-bold text-brand-blue dark:text-blue-400">
                    {itinerary.estimated_total_cost != null
                      ? `₹${Number(itinerary.estimated_total_cost).toLocaleString('en-IN')}`
                      : 'Not verified'}
                  </span>
                  <p className="text-[10px] text-brand-muted dark:text-dark-muted mt-1">
                    Your budget is a limit, not a price quote.
                  </p>
                </div>
              </div>

              {(itinerary.weather || itinerary.research_sources?.length || itinerary.research_limitations?.length) && (
                <div className="rounded-xl border border-brand-border dark:border-dark-border bg-brand-bg dark:bg-dark-subtle p-3 space-y-2">
                  <h3 className="text-xs font-bold text-brand-text dark:text-dark-text">Travel research</h3>
                  {itinerary.weather?.current && (
                    <div className="text-xs text-brand-muted dark:text-dark-muted">
                      <span className="font-semibold text-brand-text dark:text-dark-text">Current weather: </span>
                      {itinerary.weather.current.temperature_c}°C, {itinerary.weather.current.condition}
                      {itinerary.weather.current.humidity_percent != null && ` · Humidity ${itinerary.weather.current.humidity_percent}%`}
                    </div>
                  )}
                  {Array.isArray(itinerary.research_sources) && itinerary.research_sources.length > 0 && (
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {itinerary.research_sources.map((source: any, idx: number) => (
                        <a key={`${source.url}-${idx}`} href={source.url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-brand-blue dark:text-blue-400 underline">
                          {source.title || source.provider}
                        </a>
                      ))}
                    </div>
                  )}
                  {Array.isArray(itinerary.research_limitations) && itinerary.research_limitations.map((note: string, idx: number) => (
                    <p key={idx} className="text-[10px] text-amber-700 dark:text-amber-300">{note}</p>
                  ))}
                  <p className="text-[10px] text-brand-muted dark:text-dark-muted">
                    Map pins are shown only for places matched to OpenStreetMap records. Opening hours and prices may not be verified.
                  </p>
                </div>
              )}

              {Array.isArray(itinerary.route_estimates) && itinerary.route_estimates.length > 0 && (
                <div className="rounded-xl border border-brand-border dark:border-dark-border p-3 space-y-2">
                  <h3 className="text-xs font-bold text-brand-text dark:text-dark-text">
                    Estimated driving between verified places
                  </h3>
                  {itinerary.route_estimates.map((route: any, idx: number) => (
                    <div key={`${route.day_number}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-brand-text dark:text-dark-text">
                          Day {route.day_number}: {route.from} → {route.to}
                        </span>
                      </div>
                      <span className="text-brand-muted dark:text-dark-muted whitespace-nowrap">
                        {route.distance_km} km · {route.duration_minutes} min
                      </span>
                    </div>
                  ))}
                  <p className="text-[10px] text-brand-muted dark:text-dark-muted">
                    {itinerary.route_note || 'OSRM driving estimates. Live traffic is not included.'}
                  </p>
                </div>
              )}

              {itinerary.trip_highlights && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-brand-muted dark:text-dark-muted uppercase tracking-wider">
                    Curated Highlights
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {itinerary.trip_highlights.map((h: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg text-xs bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text font-medium"
                      >
                        ✓ {h}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Interactive Map of Current Day */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-brand-text dark:text-dark-text flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-blue dark:text-blue-400" />
                <span>Day {expandedDay} Route Visualizer & Map Pins</span>
              </span>
              <span className="text-brand-muted dark:text-dark-muted">{mapMarkers.length} Sights Plotted</span>
            </div>
            {mapCenter ? (
              <MapViewer
                center={mapCenter}
                markers={mapMarkers}
                zoom={13}
                height="280px"
              />
            ) : (
              <div className="rounded-xl border border-brand-border dark:border-dark-border bg-brand-bg dark:bg-dark-subtle p-5 text-sm text-brand-muted dark:text-dark-muted">
                Map locations are unavailable because itinerary activities
                have not yet been verified against a location provider.
              </div>
            )}
          </div>

          {/* Day-by-Day Accordion Schedule */}
          {itinerary?.days && (
            <div className="space-y-3">
              <h3 className="text-base font-extrabold text-brand-text dark:text-dark-text">
                Day-by-Day Timeline
              </h3>

              {itinerary.days.map((day: any) => {
                const isExpanded = expandedDay === day.day_number;
                return (
                  <div
                    key={day.day_number}
                    className="rounded-2xl border border-brand-border dark:border-dark-border bg-brand-surface dark:bg-dark-card overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedDay(isExpanded ? 0 : day.day_number)}
                      aria-expanded={isExpanded}
                      className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-brand-bg dark:hover:bg-dark-subtle transition-colors cursor-pointer"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md text-xs font-extrabold bg-brand-blue text-white shrink-0">
                            Day {day.day_number}
                          </span>
                          <h4 className="font-bold text-sm text-brand-text dark:text-dark-text">
                            {day.theme}
                          </h4>
                        </div>
                        <p className="text-xs text-brand-muted dark:text-dark-muted">
                          {day.summary}
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-brand-muted dark:text-dark-muted shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-brand-muted dark:text-dark-muted shrink-0" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="px-4 sm:px-6 pb-5 pt-3 border-t border-brand-border dark:border-dark-border space-y-3">
                        {day.activities?.map((act: any, aIdx: number) => (
                          <div
                            key={aIdx}
                            className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text">
                                {act.time_slot}
                              </span>
                              <span className="text-xs font-bold text-brand-blue dark:text-blue-400">
                                {act.estimated_cost != null
                                  ? `₹${Number(act.estimated_cost).toLocaleString('en-IN')}`
                                  : 'Price not verified'}
                              </span>
                            </div>
                            <h5 className="font-bold text-sm text-brand-text dark:text-dark-text">
                              {act.title}
                            </h5>
                            <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed">
                              {act.description}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-brand-muted dark:text-dark-muted pt-1">
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-red-500" /> {act.location_name}
                              </span>
                              <span>• {act.duration_hours || 2} hrs duration</span>
                              {act.location_verified && (
                                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                  Location matched to OpenStreetMap
                                </span>
                              )}
                              {act.location_source_url && (
                                <a href={act.location_source_url} target="_blank" rel="noopener noreferrer" className="text-brand-blue dark:text-blue-400 underline">
                                  View source
                                </a>
                              )}
                            </div>
                            {act.location_address && (
                              <p className="text-[11px] text-brand-muted dark:text-dark-muted">{act.location_address}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* AI Itinerary Modifier */}
          {itinerary && (
            <div className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-brand-blue dark:text-blue-400">
                <Sparkles className="w-4 h-4 text-brand-teal" />
                <span>AI Itinerary Modification (Natural Language)</span>
              </div>
              <p className="text-xs text-brand-muted dark:text-dark-muted">
                Tell TravelMate AI how you'd like to adjust this trip (e.g., "Add pure vegetarian street food dinner in Day 2" or "Make Day 1 more relaxing").
              </p>

              <form onSubmit={handleModifyPlan} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={modificationPrompt}
                  onChange={(e) => setModificationPrompt(e.target.value)}
                  placeholder="Type your adjustment instruction..."
                  aria-label="Itinerary modification instruction"
                  className="flex-1 px-4 py-2.5 min-h-[42px] text-xs tm-input"
                />
                <button
                  type="submit"
                  disabled={isModifying}
                  className="px-5 py-2.5 min-h-[42px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isModifying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Apply</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
