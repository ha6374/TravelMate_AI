import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Sparkles,
  MapPin,
  Wallet,
  Users,
  Utensils,
  Clock,
  Send,
  Save,
  CheckCircle2,
  RefreshCw,
  Layers,
  ArrowRight,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { TripPlanRequest } from '../types';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';
import { useUIStore } from '../store/uiStore';

export const TripPlannerPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const [destination, setDestination] = useState(searchParams.get('destination') || 'Jaipur, Rajasthan');
  const [startDate, setStartDate] = useState('2026-11-15');
  const [endDate, setEndDate] = useState('2026-11-18');
  const [budget, setBudget] = useState(25000);
  const [partyType, setPartyType] = useState<'solo' | 'couple' | 'family' | 'group'>('solo');
  const [groupSize, setGroupSize] = useState(1);
  const [dietary, setDietary] = useState<'vegetarian' | 'vegan' | 'halal' | 'any'>('vegetarian');
  const [pace, setPace] = useState<'relaxed' | 'moderate' | 'fast'>('moderate');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['heritage', 'food', 'photography']);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isModifying, setIsModifying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [itinerary, setItinerary] = useState<any>(null);
  const [modificationPrompt, setModificationPrompt] = useState('');
  const [expandedDay, setExpandedDay] = useState<number>(1);

  const interestOptions = [
    'heritage', 'food', 'nature', 'photography', 'culture', 'relaxation', 'adventure', 'shopping'
  ];

  // Auto-generate initial itinerary on load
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
    setIsGenerating(true);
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
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Generation Failed',
        message: 'Could not generate plan. Please try again.',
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
      const saved = await api.saveTrip(itinerary);
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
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

  // Convert current day activities into map markers
  const currentDayActivities =
    itinerary?.days?.find((d: any) => d.day_number === expandedDay)?.activities || [];

  const mapMarkers: MarkerPoint[] = currentDayActivities.map((act: any, idx: number) => ({
    id: idx + 1,
    title: act.title,
    latitude: act.latitude || 26.9124,
    longitude: act.longitude || 75.7873,
    address: act.location_name,
    category: act.category,
    isVegetarian: dietary === 'vegetarian' || act.title.toLowerCase().includes('veg'),
  }));

  const mapCenter = mapMarkers.length > 0
    ? { latitude: mapMarkers[0].latitude, longitude: mapMarkers[0].longitude }
    : { latitude: 26.9124, longitude: 75.7873 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Module 1 — AI Trip Planner & Itinerary Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
            Plan Your Journey with Autonomous AI
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Day-wise scheduling, budget allocations, dietary curation, and dynamic natural language revisions.
          </p>
        </div>

        {itinerary && (
          <button
            onClick={handleSaveTrip}
            disabled={isSaving}
            className="self-start md:self-auto px-5 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-lg shadow-teal-600/25 active:scale-95 transition-all flex items-center gap-2"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save to My Trips</span>
          </button>
        )}
      </div>

      {/* Main Grid: Input Wizard (Left) & Itinerary View (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Input Parameters Card */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <h2 className="font-extrabold text-base text-navy-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span>Trip Parameters</span>
          </h2>

          <div className="space-y-4">
            {/* Destination */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Destination
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Jaipur, Rajasthan"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs outline-none"
                />
              </div>
            </div>

            {/* Budget Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">Total Budget (INR)</span>
                <span className="font-extrabold text-blue-600 dark:text-blue-400">₹{budget.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="5000"
                max="150000"
                step="2500"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>

            {/* Party Type */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>Party Composition</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5 text-xs font-bold">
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
                    className={`py-2 rounded-xl capitalize transition-all ${
                      partyType === type
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Dietary Preference */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5" />
                <span>Dietary Preference</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold">
                {(['vegetarian', 'vegan', 'halal', 'any'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDietary(d)}
                    className={`py-1.5 px-3 rounded-xl capitalize text-left transition-all ${
                      dietary === d
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Travel Pace */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Travel Pace</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
                {(['relaxed', 'moderate', 'fast'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPace(p)}
                    className={`py-1.5 rounded-xl capitalize transition-all ${
                      pace === p
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Interests Chips */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Interests & Activities
              </label>
              <div className="flex flex-wrap gap-1.5">
                {interestOptions.map((item) => {
                  const isSel = selectedInterests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleInterestToggle(item)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-all ${
                        isSel
                          ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleGeneratePlan}
              disabled={isGenerating}
              className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-lg shadow-blue-600/30 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Itinerary...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Regenerate Itinerary</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Generated Schedule & Interactive View (Right) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Plan Header Card */}
          {itinerary && (
            <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
                    {itinerary.recommended_duration_days || 3} Days Recommended
                  </span>
                  <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">
                    {itinerary.title}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 block">Estimated Cost</span>
                  <span className="text-lg font-extrabold text-blue-600 dark:text-blue-400">
                    ₹{itinerary.estimated_total_cost?.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Highlights pills */}
              {itinerary.trip_highlights && (
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Curated Highlights
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {itinerary.trip_highlights.map((h: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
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
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                <span>Day {expandedDay} Route Visualizer & Map Pins</span>
              </span>
              <span className="text-slate-500">{mapMarkers.length} Sights Plotted</span>
            </div>
            <MapViewer
              center={mapCenter}
              markers={mapMarkers}
              zoom={13}
              height="280px"
            />
          </div>

          {/* Day-by-Day Accordion Schedule */}
          <div className="space-y-3">
            <h3 className="text-base font-extrabold text-navy-900 dark:text-white">
              Day-by-Day Timeline
            </h3>

            {itinerary?.days?.map((day: any) => {
              const isExpanded = expandedDay === day.day_number;
              return (
                <div
                  key={day.day_number}
                  className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900 overflow-hidden shadow-sm transition-all"
                >
                  <button
                    onClick={() => setExpandedDay(isExpanded ? 0 : day.day_number)}
                    className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg text-xs font-extrabold bg-blue-600 text-white">
                          Day {day.day_number}
                        </span>
                        <h4 className="font-bold text-sm text-navy-900 dark:text-white">
                          {day.theme}
                        </h4>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {day.summary}
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="px-6 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-4">
                      {day.activities?.map((act: any, aIdx: number) => (
                        <div
                          key={aIdx}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950/50 border border-slate-200 dark:border-slate-800 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {act.time_slot}
                            </span>
                            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                              ₹{act.estimated_cost}
                            </span>
                          </div>
                          <h5 className="font-bold text-sm text-navy-900 dark:text-white">
                            {act.title}
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {act.description}
                          </p>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-red-500" /> {act.location_name}
                            </span>
                            <span>• {act.duration_hours || 2} hrs duration</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* AI Itinerary Modifier (Feature 10) */}
          <div className="p-5 rounded-3xl bg-gradient-to-r from-blue-50/50 via-teal-50/30 to-blue-50/50 dark:from-navy-900 dark:via-blue-950/30 dark:to-navy-900 border border-blue-200 dark:border-blue-900 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300">
              <Sparkles className="w-4 h-4 text-teal-500 animate-pulse" />
              <span>AI Itinerary Modification (Natural Language)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Tell TravelMate AI how you'd like to adjust this trip (e.g., "Add pure vegetarian street food dinner in Day 2", "Reduce total budget by 20%", "Make Day 1 more relaxing").
            </p>

            <form onSubmit={handleModifyPlan} className="flex gap-2">
              <input
                type="text"
                value={modificationPrompt}
                onChange={(e) => setModificationPrompt(e.target.value)}
                placeholder="Type your adjustment instruction..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={isModifying}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/25 active:scale-95 transition-all flex items-center gap-1.5"
              >
                {isModifying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>Apply</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
