import React, { useState, useEffect } from 'react';
import { X, Key, ShieldCheck, Cpu, ExternalLink, CheckCircle2, AlertTriangle, RefreshCw, Lock, Sun, Moon, Monitor } from 'lucide-react';
import { useUIStore, ThemeMode } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';

export const SettingsModal: React.FC = () => {
  const { isSettingsOpen, closeSettings, addToast, theme, setTheme } = useUIStore();
  const { user, isAuthenticated } = useAuthStore();
  const [googleMapsKey, setGoogleMapsKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [healthStatus, setHealthStatus] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isAdmin = Boolean(isAuthenticated && user?.role?.toLowerCase() === 'admin');

  useEffect(() => {
    if (isSettingsOpen) {
      localStorage.removeItem('google_maps_api_key');
      localStorage.removeItem('gemini_api_key');
      setGoogleMapsKey('');
      setGeminiKey('');
      setSaveError(null);
      fetchHealth();
    }
  }, [isSettingsOpen]);

  const fetchHealth = async () => {
    try {
      const data = await api.getHealth();
      setHealthStatus(data);
    } catch (e) {
      console.warn('Could not fetch health status', e);
    }
  };

  if (!isSettingsOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setSaveError('Administrator privileges are required to update API keys.');
      return;
    }

    const payload: { google_maps_api_key?: string; gemini_api_key?: string } = {};
    if (googleMapsKey.trim()) payload.google_maps_api_key = googleMapsKey.trim();
    if (geminiKey.trim()) payload.gemini_api_key = geminiKey.trim();

    if (!payload.google_maps_api_key && !payload.gemini_api_key) {
      setSaveError('Enter at least one API key to update.');
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    try {
      await api.updateApiKeys(payload);
      setGoogleMapsKey('');
      setGeminiKey('');

      addToast({
        type: 'success',
        title: 'Settings Saved',
        message: 'Server API configurations updated successfully.',
      });
      fetchHealth();
      setTimeout(() => closeSettings(), 600);
    } catch (err: any) {
      const status = err?.response?.status;
      let errMsg = err?.response?.data?.detail || 'Could not update API keys on backend.';
      if (status === 401) {
        errMsg = 'Authentication required (401). Please sign in as an administrator.';
      } else if (status === 403) {
        errMsg = 'Access denied (403): Administrator privileges are required to update API keys.';
      }
      setSaveError(errMsg);
      addToast({
        type: 'error',
        title: status === 403 ? 'Access Denied' : status === 401 ? 'Unauthorized' : 'Save Failed',
        message: errMsg,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const themeOptions: { mode: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { mode: 'light', label: 'Light', icon: Sun },
    { mode: 'dark', label: 'Dark', icon: Moon },
    { mode: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-brand-navy/60 backdrop-blur-xs animate-fade-in"
    >
      <div className="relative w-full max-w-2xl bg-brand-surface dark:bg-dark-card rounded-2xl shadow-xl border border-brand-border dark:border-dark-border overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-brand-border dark:border-dark-border bg-brand-bg dark:bg-dark-subtle gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-brand-blue dark:text-blue-400 border border-blue-200 dark:border-blue-800 shrink-0">
              <Key className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="settings-modal-title" className="text-sm sm:text-base font-bold text-brand-text dark:text-dark-text truncate">
                API Integrations & System Settings
              </h3>
              <p className="text-xs text-brand-muted dark:text-dark-muted truncate">
                Appearance preferences and live integration health status.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeSettings}
            aria-label="Close settings"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center text-brand-muted hover:text-brand-text dark:text-dark-muted dark:hover:text-dark-text rounded-xl hover:bg-brand-surface dark:hover:bg-dark-card transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Appearance / Theme Switcher */}
          <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-brand-text dark:text-dark-text">
                Interface Theme
              </h4>
              <p className="text-[11px] text-brand-muted dark:text-dark-muted">
                Choose Light, Dark, or follow your System preference.
              </p>
            </div>
            <div
              role="group"
              aria-label="Settings theme selector"
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border"
            >
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => setTheme(opt.mode)}
                    aria-label={`Set ${opt.label} theme`}
                    aria-pressed={active}
                    className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-brand-blue text-white'
                        : 'text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {saveError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {isAdmin ? (
            <form onSubmit={handleSave} className="space-y-5">
              {/* Google Maps Section */}
              <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="settings-maps-key" className="text-xs font-bold uppercase tracking-wider text-brand-text dark:text-dark-text flex items-center gap-1.5">
                    <span>Google Maps Platform API Key</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-100 dark:bg-blue-950 text-brand-blue dark:text-blue-300 font-semibold">
                      Admin Only
                    </span>
                  </label>
                  <a
                    href="https://console.cloud.google.com/google/maps-apis/credentials"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-brand-blue dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <span>Google Cloud Console</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <input
                  id="settings-maps-key"
                  type="password"
                  autoComplete="off"
                  value={googleMapsKey}
                  onChange={(e) => setGoogleMapsKey(e.target.value)}
                  placeholder="Enter Google Maps server API key..."
                  className="w-full px-3.5 py-2.5 text-xs font-mono tm-input"
                />

                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs leading-relaxed space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Important Provider & Billing Requirements:</span>
                  </div>
                  <p className="text-[11px] opacity-90">
                    Google Maps Platform APIs require an active Google Cloud project with billing enabled. Server keys are transmitted only to the backend and are never stored in browser storage.
                  </p>
                </div>
              </div>

              {/* Google Gemini AI Section */}
              <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="settings-gemini-key" className="text-xs font-bold uppercase tracking-wider text-brand-text dark:text-dark-text flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-brand-teal" />
                    <span>Google Gemini API Key (Server)</span>
                  </label>
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-brand-blue dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <span>Google AI Studio (Get Key)</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <input
                  id="settings-gemini-key"
                  type="password"
                  autoComplete="off"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="Enter Google Gemini server API key..."
                  className="w-full px-3.5 py-2.5 text-xs font-mono tm-input"
                />

                <p className="text-[11px] text-brand-muted dark:text-dark-muted">
                  Gemini models power real-time itineraries, structured tool calling, and travel recommendations with automatic caching.
                </p>
              </div>

              {/* Save Buttons */}
              <div className="flex flex-wrap justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={closeSettings}
                  className="px-4 py-2.5 min-h-[40px] text-xs font-semibold rounded-xl border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text hover:bg-brand-bg dark:hover:bg-dark-subtle cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 min-h-[40px] text-xs font-bold rounded-xl bg-brand-blue hover:bg-blue-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  <span>Save & Apply Settings</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex items-start gap-3 text-xs">
              <Lock className="w-4 h-4 text-brand-muted dark:text-dark-muted shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-bold text-brand-text dark:text-dark-text">
                  API Key Management Restricted to Administrators
                </h4>
                <p className="text-brand-muted dark:text-dark-muted leading-relaxed">
                  Server API keys (Google Maps and Gemini AI) are managed exclusively by platform administrators and are never exposed in client responses.
                </p>
              </div>
            </div>
          )}

          {/* Integration Status Table */}
          {healthStatus && (
            <div className="border-t border-brand-border dark:border-dark-border pt-4 space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-brand-muted dark:text-dark-muted">
                Live Integration Health Status
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {Object.entries(healthStatus.integrations || {}).map(([name, data]: [string, any]) => (
                  <div
                    key={name}
                    className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-brand-text dark:text-dark-text capitalize truncate">
                        {name.replace(/_/g, ' ')}
                      </p>
                      <p className="text-[11px] text-brand-muted dark:text-dark-muted truncate">
                        {data.provider || data.engine}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-brand-teal shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{data.api_key_configured === false ? 'Fallback' : 'Online'}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
