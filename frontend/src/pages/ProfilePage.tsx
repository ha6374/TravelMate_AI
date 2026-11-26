import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Settings,
  Bookmark,
  Save,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  Sun,
  Moon,
  Monitor
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUIStore, ThemeMode } from '../store/uiStore';
import { api } from '../services/api';

function formatMemberSince(createdAt?: string): string {
  if (!createdAt) return '—';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const { theme, setTheme, addToast } = useUIStore();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [travelStyle, setTravelStyle] = useState(user?.preference?.travel_style || 'balanced');
  const [dietPreference, setDietPreference] = useState(user?.preference?.diet_preference || 'any');
  const [budgetLevel, setBudgetLevel] = useState(user?.preference?.default_budget_level || 'moderate');
  const [language, setLanguage] = useState(user?.preference?.language || 'en');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    user?.preference?.notifications_enabled ?? true
  );
  const [liveTrackingEnabled, setLiveTrackingEnabled] = useState(
    user?.preference?.live_tracking_enabled ?? false
  );
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);

  const [savedPlaces, setSavedPlaces] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setPhone(user.phone || '');
      setAvatarUrl(user.avatar_url || '');
      if (user.preference) {
        setTravelStyle(user.preference.travel_style || 'balanced');
        setDietPreference(user.preference.diet_preference || 'any');
        setBudgetLevel(user.preference.default_budget_level || 'moderate');
        setLanguage(user.preference.language || 'en');
        setNotificationsEnabled(user.preference.notifications_enabled ?? true);
        setLiveTrackingEnabled(user.preference.live_tracking_enabled ?? false);
      }
    }
  }, [user]);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const [meData, prefsData, places] = await Promise.all([
        typeof api.getMe === 'function' ? api.getMe().catch(() => null) : Promise.resolve(null),
        typeof api.getPreferences === 'function'
          ? api.getPreferences().catch(() => null)
          : Promise.resolve(null),
        typeof api.getSavedPlaces === 'function'
          ? api.getSavedPlaces().catch(() => [])
          : Promise.resolve([]),
      ]);

      if (meData) {
        updateUser(meData);
        setFullName(meData.full_name || '');
        setPhone(meData.phone || '');
        setAvatarUrl(meData.avatar_url || '');
      }

      if (prefsData) {
        setTravelStyle(prefsData.travel_style || 'balanced');
        setDietPreference(prefsData.diet_preference || 'any');
        setBudgetLevel(prefsData.default_budget_level || 'moderate');
        setLanguage(prefsData.language || 'en');
        setNotificationsEnabled(prefsData.notifications_enabled ?? true);
        setLiveTrackingEnabled(prefsData.live_tracking_enabled ?? false);
        updateUser({ preference: prefsData });
        if (prefsData.theme === 'light' || prefsData.theme === 'dark' || prefsData.theme === 'system') {
          setTheme(prefsData.theme);
        }
      }

      if (Array.isArray(places)) {
        setSavedPlaces(places);
      }
    } catch (e) {
      console.warn('Could not fetch profile data', e);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileNotice(null);

    if (fullName.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }

    const previousPhone = user?.phone || '';
    const previousVerified = Boolean(user?.is_phone_verified);

    setIsSavingProfile(true);
    try {
      const payload: { full_name?: string; phone?: string; avatar_url?: string } = {
        full_name: fullName.trim(),
      };
      if (phone.trim()) {
        payload.phone = phone.trim();
      }
      if (avatarUrl.trim()) {
        payload.avatar_url = avatarUrl.trim();
      }

      const updated = await api.updateProfile(payload);
      updateUser(updated);
      setFullName(updated.full_name || '');
      setPhone(updated.phone || '');
      setAvatarUrl(updated.avatar_url || '');

      const phoneChanged = updated.phone && updated.phone !== previousPhone;
      if (phoneChanged && !updated.is_phone_verified) {
        const notice = previousVerified
          ? 'Phone number updated. Phone verification status was reset to Unverified.'
          : 'Phone number updated (Unverified).';
        setProfileNotice(notice);
        addToast({
          type: 'info',
          title: 'Profile Updated',
          message: notice,
        });
      } else {
        addToast({
          type: 'success',
          title: 'Profile Updated',
          message: 'Your personal profile details have been saved.',
        });
      }
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      const errMsg =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail) && detail[0]?.msg
          ? detail[0].msg
          : 'Could not update profile. Please verify your inputs.';
      setProfileError(errMsg);
      addToast({
        type: 'error',
        title: 'Profile Update Failed',
        message: errMsg,
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPrefs(true);
    try {
      const updatedPref = await api.updatePreferences({
        travel_style: travelStyle,
        diet_preference: dietPreference,
        default_budget_level: budgetLevel,
        language,
        theme,
        notifications_enabled: notificationsEnabled,
        live_tracking_enabled: liveTrackingEnabled,
      });
      updateUser({ preference: updatedPref });

      addToast({
        type: 'success',
        title: 'Preferences Updated',
        message: 'Your travel customization profile is synchronized.',
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: err?.response?.data?.detail || 'Please try again.',
      });
    } finally {
      setIsSavingPrefs(false);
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
    } catch (e: any) {
      addToast({
        type: 'error',
        title: 'Remove Failed',
        message: e?.response?.data?.detail || 'Could not remove saved place.',
      });
    }
  };

  const themeChoices: { mode: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { mode: 'light', label: 'Light', icon: Sun },
    { mode: 'dark', label: 'Dark', icon: Moon },
    { mode: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-300 text-xs font-bold">
          <UserIcon className="w-3.5 h-3.5" />
          <span>User Accounts & Personal Profile</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
          Traveler Profile & Account Settings
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
          Manage your travel identity, dietary customs, saved places library, and theme preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile Summary Card */}
        <div className="lg:col-span-4 p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs space-y-6 text-center">
          <div className="relative inline-block">
            <img
              src={user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80'}
              alt="Avatar"
              className="w-24 h-24 rounded-full object-cover mx-auto border-4 border-brand-bg dark:border-dark-subtle"
            />
            {user?.is_verified && (
              <span
                title="Verified Email"
                className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-brand-teal border-2 border-brand-surface dark:border-dark-card flex items-center justify-center text-white text-xs font-bold"
              >
                ✓
              </span>
            )}
          </div>

          <div className="space-y-1">
            <h2 className="font-extrabold text-lg text-brand-text dark:text-dark-text">
              {user?.full_name || 'Traveler'}
            </h2>
            <p className="text-xs text-brand-muted dark:text-dark-muted break-all">{user?.email || '—'}</p>
            <span className="inline-block mt-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-300 text-xs font-bold uppercase tracking-wider">
              {user?.role || 'traveler'}
            </span>
          </div>

          <div className="pt-4 border-t border-brand-border dark:border-dark-border text-xs space-y-2.5 text-left">
            <div className="flex flex-wrap justify-between gap-2 text-brand-muted dark:text-dark-muted">
              <span>Member Since:</span>
              <span data-testid="member-since-value" className="font-semibold text-brand-text dark:text-dark-text">
                {formatMemberSince(user?.created_at)}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-brand-muted dark:text-dark-muted">
              <span className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" /> Email Status:
              </span>
              <span className={`font-semibold ${user?.is_verified ? 'text-teal-700 dark:text-brand-teal' : 'text-amber-600 dark:text-amber-400'}`}>
                {user?.is_verified ? 'Verified' : 'Unverified'}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-brand-muted dark:text-dark-muted">
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5" /> Primary Phone:
              </span>
              <span className="font-semibold text-brand-text dark:text-dark-text">
                {user?.phone || 'Not set'}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-brand-muted dark:text-dark-muted">
              <span>Phone Verification:</span>
              <span
                data-testid="phone-verification-status"
                className={`font-semibold ${user?.is_phone_verified ? 'text-teal-700 dark:text-brand-teal' : 'text-amber-600 dark:text-amber-400'}`}
              >
                {user?.is_phone_verified ? 'Verified' : 'Unverified'}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-brand-muted dark:text-dark-muted">
              <span>Active Theme:</span>
              <span className="font-semibold text-brand-text dark:text-dark-text capitalize">{theme}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Profile Edit Form + Preferences Form */}
        <div className="lg:col-span-8 space-y-6">
          {/* Edit Personal Profile */}
          <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs space-y-5">
            <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-brand-blue dark:text-blue-400" />
              <span>Personal Profile Details</span>
            </h3>

            {profileError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {profileNotice && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-600" />
                <span>{profileNotice}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="profile-full-name" className="text-xs font-bold text-brand-text dark:text-dark-text">
                    Full Name
                  </label>
                  <input
                    id="profile-full-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-xs font-semibold tm-input"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-phone" className="text-xs font-bold text-brand-text dark:text-dark-text">
                    Mobile Number (India)
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-xs font-semibold tm-input"
                  />
                  <p className="text-[11px] text-brand-muted dark:text-dark-muted">
                    Changing your mobile number resets phone verification status until verified again.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-avatar-url" className="text-xs font-bold text-brand-text dark:text-dark-text">
                  Avatar Image URL
                </label>
                <input
                  id="profile-avatar-url"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 min-h-[42px] text-xs tm-input"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingProfile}
                className="px-6 py-2.5 min-h-[42px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingProfile ? 'Saving Profile...' : 'Save Profile Changes'}</span>
              </button>
            </form>
          </div>

          {/* Travel Preferences Form */}
          <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs space-y-6">
            <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
              <Settings className="w-4 h-4 text-brand-blue dark:text-blue-400" />
              <span>Travel Customization & AI Alignment</span>
            </h3>

            <form onSubmit={handleSavePreferences} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="pref-travel-style" className="text-xs font-bold text-brand-text dark:text-dark-text">
                    Preferred Travel Style
                  </label>
                  <select
                    id="pref-travel-style"
                    value={travelStyle}
                    onChange={(e) => setTravelStyle(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-xs font-semibold tm-input cursor-pointer"
                  >
                    <option value="balanced">Balanced Exploration</option>
                    <option value="luxury">Luxury & Heritage Haveli</option>
                    <option value="backpacker">Backpacker & Budget Hostel</option>
                    <option value="adventurer">Adventurer & Trekker</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pref-diet" className="text-xs font-bold text-brand-text dark:text-dark-text">
                    Dietary Custom (Filter Baseline)
                  </label>
                  <select
                    id="pref-diet"
                    value={dietPreference}
                    onChange={(e) => setDietPreference(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-xs font-semibold tm-input cursor-pointer"
                  >
                    <option value="vegetarian">Pure Vegetarian Only</option>
                    <option value="vegan">Vegan</option>
                    <option value="halal">Halal</option>
                    <option value="any">Any / Omnivore</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pref-budget-level" className="text-xs font-bold text-brand-text dark:text-dark-text">
                    Default Budget Velocity
                  </label>
                  <select
                    id="pref-budget-level"
                    value={budgetLevel}
                    onChange={(e) => setBudgetLevel(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-xs font-semibold tm-input cursor-pointer"
                  >
                    <option value="budget">Budget (Sub-₹2000/day)</option>
                    <option value="moderate">Moderate (₹2000-₹5000/day)</option>
                    <option value="luxury">Luxury (₹5000+/day)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pref-language" className="text-xs font-bold text-brand-text dark:text-dark-text">
                    Preferred Speech & Chat Language
                  </label>
                  <select
                    id="pref-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-xs font-semibold tm-input cursor-pointer"
                  >
                    <option value="en">English (Universal)</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                    <option value="es">Español</option>
                    <option value="fr">Français</option>
                  </select>
                </div>
              </div>

              {/* Theme Appearance Preference */}
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-brand-text dark:text-dark-text block">
                  Theme Appearance
                </span>
                <div
                  role="group"
                  aria-label="Profile theme selector"
                  className="grid grid-cols-3 gap-2 max-w-sm"
                >
                  {themeChoices.map((choice) => {
                    const Icon = choice.icon;
                    const active = theme === choice.mode;
                    return (
                      <button
                        key={choice.mode}
                        type="button"
                        onClick={() => setTheme(choice.mode)}
                        aria-pressed={active}
                        className={`flex items-center justify-center gap-1.5 py-2.5 min-h-[40px] rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-brand-blue text-white border-brand-blue'
                            : 'bg-brand-bg dark:bg-dark-subtle border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{choice.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-xs">
                <label className="flex items-center gap-2 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={notificationsEnabled}
                    onChange={(e) => setNotificationsEnabled(e.target.checked)}
                    className="rounded accent-brand-blue w-4 h-4"
                  />
                  <span className="font-semibold text-brand-text dark:text-dark-text">
                    Proactive Travel Alerts
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={liveTrackingEnabled}
                    onChange={(e) => setLiveTrackingEnabled(e.target.checked)}
                    className="rounded accent-brand-blue w-4 h-4"
                  />
                  <span className="font-semibold text-brand-text dark:text-dark-text">
                    Live GPS Tracking Opt-in
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSavingPrefs}
                className="px-6 py-2.5 min-h-[42px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingPrefs ? 'Saving Preferences...' : 'Save Travel Preferences'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Bookmarked / Saved Places */}
      <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs space-y-4">
        <h3 className="font-extrabold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
          <Bookmark className="w-4 h-4 text-brand-teal" />
          <span>My Saved Places Library ({savedPlaces.length})</span>
        </h3>

        {savedPlaces.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedPlaces.map((sp) => (
              <div
                key={sp.id}
                className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-brand-teal">
                    {sp.category}
                  </span>
                  <h4 className="font-bold text-brand-text dark:text-dark-text">{sp.name}</h4>
                  <p className="text-[11px] text-brand-muted dark:text-dark-muted leading-snug">{sp.address}</p>
                </div>

                <button
                  type="button"
                  aria-label={`Remove bookmark ${sp.name}`}
                  onClick={() => handleDeleteSavedPlace(sp.id)}
                  className="text-brand-muted dark:text-dark-muted hover:text-red-600 p-1.5 rounded-lg shrink-0 cursor-pointer"
                  title="Remove bookmark"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-brand-muted dark:text-dark-muted py-4 text-center">
            No saved places bookmarked yet. Explore nearby attractions and tap the bookmark icon to curate your list!
          </p>
        )}
      </div>
    </div>
  );
};
