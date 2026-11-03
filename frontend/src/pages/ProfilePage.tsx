import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Settings,
  Bookmark,
  Calendar,
  Globe2,
  Utensils,
  Wallet,
  ShieldCheck,
  Save,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { api } from '../services/api';

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const { theme, toggleTheme, addToast } = useUIStore();

  const [fullName, setFullName] = useState(user?.full_name || 'Alex Traveler');
  const [phone, setPhone] = useState(user?.phone || '+91-98765-43210');
  const [travelStyle, setTravelStyle] = useState('balanced');
  const [dietPreference, setDietPreference] = useState('vegetarian');
  const [budgetLevel, setBudgetLevel] = useState('moderate');
  const [language, setLanguage] = useState('en');
  const [savedPlaces, setSavedPlaces] = useState<any[]>([]);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const places = await api.getSavedPlaces();
      setSavedPlaces(places);
    } catch (e) {
      console.warn('Could not fetch profile saved places', e);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updatePreferences({
        travel_style: travelStyle,
        diet_preference: dietPreference,
        default_budget_level: budgetLevel,
        language: language,
        theme: theme,
      });

      addToast({
        type: 'success',
        title: 'Preferences Updated',
        message: 'Your travel customization profile is synchronized.',
      });
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: 'Please try again.',
      });
    }
  };

  const handleDeleteSavedPlace = async (id: number) => {
    try {
      await api.deleteSavedPlace(id);
      setSavedPlaces((prev) => prev.filter((p) => p.id !== id));
      addToast({
        type: 'info',
        title: 'Bookmark Removed',
        message: 'Place removed from library.',
      });
    } catch (e) {
      console.warn('Delete error', e);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 text-xs font-bold mb-2">
          <UserIcon className="w-3.5 h-3.5" />
          <span>Module 9 — User Accounts & Personal Profile</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
          Traveler Profile & Account Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your travel identity, dietary customs, saved places library, and interface preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Profile Card & Avatar (Left) */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 text-center">
          <div className="relative inline-block">
            <img
              src={user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80'}
              alt="Avatar"
              className="w-24 h-24 rounded-full object-cover mx-auto border-4 border-white dark:border-navy-950 shadow-lg"
            />
            <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-teal-500 border-2 border-white dark:border-navy-900 flex items-center justify-center text-white text-[10px]">
              ✓
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="font-extrabold text-lg text-navy-900 dark:text-white">
              {user?.full_name || 'Alex Traveler'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email || 'demo@travelmate.ai'}</p>
            <span className="inline-block mt-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-wider">
              {user?.role || 'Verified Explorer'}
            </span>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs space-y-2 text-left">
            <div className="flex justify-between text-slate-500">
              <span>Member Since:</span>
              <span className="font-semibold text-navy-900 dark:text-white">November 2026</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Primary Phone:</span>
              <span className="font-semibold text-navy-900 dark:text-white">{phone}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Active Theme:</span>
              <span className="font-semibold text-navy-900 dark:text-white capitalize">{theme}</span>
            </div>
          </div>
        </div>

        {/* Travel Preferences Form (Right) */}
        <div className="lg:col-span-8 p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <h3 className="font-extrabold text-base text-navy-900 dark:text-white flex items-center gap-2">
            <Settings className="w-4 h-4 text-blue-600" />
            <span>Travel Customization & AI Alignment</span>
          </h3>

          <form onSubmit={handleSavePreferences} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Preferred Travel Style
                </label>
                <select
                  value={travelStyle}
                  onChange={(e) => setTravelStyle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white font-semibold outline-none cursor-pointer"
                >
                  <option value="balanced">Balanced Exploration</option>
                  <option value="luxury">Luxury & Heritage Haveli</option>
                  <option value="backpacker">Backpacker & Budget Hostel</option>
                  <option value="adventurer">Adventurer & Trekker</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Dietary Custom (Filter Baseline)
                </label>
                <select
                  value={dietPreference}
                  onChange={(e) => setDietPreference(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white font-semibold outline-none cursor-pointer"
                >
                  <option value="vegetarian">Pure Vegetarian Only</option>
                  <option value="vegan">Vegan</option>
                  <option value="halal">Halal</option>
                  <option value="any">Any / Omnivore</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Default Budget Velocity
                </label>
                <select
                  value={budgetLevel}
                  onChange={(e) => setBudgetLevel(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white font-semibold outline-none cursor-pointer"
                >
                  <option value="budget">Budget (Sub-₹2000/day)</option>
                  <option value="moderate">Moderate (₹2000-₹5000/day)</option>
                  <option value="luxury">Luxury (₹5000+/day)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Preferred Speech & Chat Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white font-semibold outline-none cursor-pointer"
                >
                  <option value="en">English (Universal)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/25 active:scale-95 transition-all flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Save Travel Preferences</span>
            </button>
          </form>
        </div>
      </div>

      {/* Bookmarked / Saved Places (Feature 87) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="font-extrabold text-base text-navy-900 dark:text-white flex items-center gap-2">
          <Bookmark className="w-4 h-4 text-teal-600" />
          <span>My Saved Places Library ({savedPlaces.length})</span>
        </h3>

        {savedPlaces.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedPlaces.map((sp) => (
              <div
                key={sp.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600">
                    {sp.category}
                  </span>
                  <h5 className="font-bold text-navy-900 dark:text-white">{sp.name}</h5>
                  <p className="text-[11px] text-slate-500 leading-snug">{sp.address}</p>
                </div>

                <button
                  onClick={() => handleDeleteSavedPlace(sp.id)}
                  className="text-slate-400 hover:text-red-500 p-1 shrink-0"
                  title="Remove bookmark"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-4 text-center">
            No saved places bookmarked yet. Explore nearby attractions and tap the bookmark icon to curate your list!
          </p>
        )}
      </div>
    </div>
  );
};
