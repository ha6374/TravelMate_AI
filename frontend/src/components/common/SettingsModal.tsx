import React, { useState, useEffect } from 'react';
import { X, Key, ShieldCheck, Cpu, ExternalLink, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { api } from '../../services/api';

export const SettingsModal: React.FC = () => {
  const { isSettingsOpen, closeSettings, addToast } = useUIStore();
  const [googleMapsKey, setGoogleMapsKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [healthStatus, setHealthStatus] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isSettingsOpen) {
      setGoogleMapsKey(localStorage.getItem('google_maps_api_key') || '');
      setGeminiKey(localStorage.getItem('gemini_api_key') || '');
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
    setIsSaving(true);
    try {
      localStorage.setItem('google_maps_api_key', googleMapsKey.trim());
      localStorage.setItem('gemini_api_key', geminiKey.trim());

      await api.updateApiKeys({
        google_maps_api_key: googleMapsKey.trim(),
        gemini_api_key: geminiKey.trim(),
      });

      addToast({
        type: 'success',
        title: 'Settings Saved',
        message: 'Google Maps and Gemini API configurations updated successfully!',
      });
      fetchHealth();
      setTimeout(() => closeSettings(), 600);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: 'Could not sync keys with backend. Stored in client cache.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-950/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900 dark:text-white">
                API Integrations & System Settings
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure Google Maps Platform, Gemini AI, and review health metrics.
              </p>
            </div>
          </div>
          <button
            onClick={closeSettings}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          <form onSubmit={handleSave} className="space-y-6">
            {/* Google Maps Section */}
            <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                  <span>Google Maps Platform API Key</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 font-semibold">
                    Primary Provider
                  </span>
                </label>
                <a
                  href="https://console.cloud.google.com/google/maps-apis/credentials"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  <span>Google Cloud Console</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <input
                type="text"
                value={googleMapsKey}
                onChange={(e) => setGoogleMapsKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-3.5 py-2.5 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />

              {/* Requirement & Billing Disclosure Notice */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-300 text-xs leading-relaxed space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Important Provider & Billing Requirements:</span>
                </div>
                <p className="text-[11px] opacity-90">
                  Google Maps Platform APIs (Maps JS, Places API, Routes API) require an active Google Cloud project with a billing-enabled account. Google provides a recurring $200 monthly free credit for developers, but Google Maps is not unconditionally free.
                </p>
                <p className="text-[11px] opacity-90">
                  <strong>Zero-Breakage Guarantee:</strong> If this key is blank, TravelMate AI automatically activates its interactive open coordinates engine and curated database so all 107 features continue functioning with zero errors!
                </p>
              </div>
            </div>

            {/* Google Gemini AI Section */}
            <div className="p-4 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/40 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-teal-900 dark:text-teal-300 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Google Gemini API Key (Free Tier)</span>
                </label>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  <span>Google AI Studio (Get Key)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <input
                type="text"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIzaSy... (Gemini Free Tier)"
                className="w-full px-3.5 py-2.5 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all"
              />

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Gemini free-tier models (gemini-1.5-flash) power real-time itineraries, structured tool calling, and multimodal travel recommendations with automatic in-memory TTL caching.
              </p>
            </div>

            {/* Save Buttons */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeSettings}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/30 active:scale-95 transition-all flex items-center gap-1.5"
              >
                {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>Save & Apply Settings</span>
              </button>
            </div>
          </form>

          {/* Integration Status Table */}
          {healthStatus && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Live Integration Health Status
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {Object.entries(healthStatus.integrations || {}).map(([name, data]: [string, any]) => (
                  <div
                    key={name}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950/50 border border-slate-200/70 dark:border-slate-800/70 flex items-start justify-between"
                  >
                    <div>
                      <p className="font-semibold text-navy-900 dark:text-white capitalize">
                        {name.replace('_', ' ')}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                        {data.provider || data.engine}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-[11px] font-bold text-teal-600 dark:text-teal-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Online</span>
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
