import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  CheckCircle2,
  AlertTriangle,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react';
import { useUIStore, ThemeMode } from '../../store/uiStore';
import { api } from '../../services/api';

export const SettingsModal: React.FC = () => {
  const {
    isSettingsOpen,
    closeSettings,
    theme,
    setTheme,
  } = useUIStore();

  const [healthStatus, setHealthStatus] = useState<any>(null);

  useEffect(() => {
    if (!isSettingsOpen) return;

    const fetchHealth = async () => {
      try {
        const data = await api.getHealth();
        setHealthStatus(data);
      } catch (error) {
        console.warn('Could not fetch health status', error);
      }
    };

    fetchHealth();
  }, [isSettingsOpen]);

  const themeOptions: {
    mode: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { mode: 'light', label: 'Light', icon: Sun },
    { mode: 'dark', label: 'Dark', icon: Moon },
    { mode: 'system', label: 'System', icon: Monitor },
  ];

  if (!isSettingsOpen) return null;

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
              <Settings className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <h3
                id="settings-modal-title"
                className="text-sm sm:text-base font-bold text-brand-text dark:text-dark-text truncate"
              >
                Application Settings
              </h3>
              <p className="text-xs text-brand-muted dark:text-dark-muted truncate">
                Appearance preferences and integration health status.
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
              {themeOptions.map((option) => {
                const Icon = option.icon;
                const active = theme === option.mode;

                return (
                  <button
                    key={option.mode}
                    type="button"
                    onClick={() => setTheme(option.mode)}
                    aria-label={`Set ${option.label} theme`}
                    aria-pressed={active}
                    className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-brand-blue text-white'
                        : 'text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Integration Status */}
          {healthStatus && (
            <div className="border-t border-brand-border dark:border-dark-border pt-4 space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-brand-muted dark:text-dark-muted">
                Integration Health Status
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {Object.entries(healthStatus.integrations || {}).map(
                  ([name, data]: [string, any]) => (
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

                      <span
                        className={`flex items-center gap-1 text-[11px] font-bold shrink-0 ${
                          data.status === 'unavailable'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-teal-700 dark:text-brand-teal'
                        }`}
                      >
                        {data.status === 'unavailable' ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}

                        <span>
                          {data.status === 'configured'
                            ? 'Configured'
                            : data.status === 'client_supported'
                              ? 'Browser Supported'
                              : data.status === 'connected'
                                ? 'Connected'
                                : data.status === 'unavailable'
                                  ? 'Unavailable'
                                  : 'Unknown'}
                        </span>
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {!healthStatus && (
            <p className="text-xs text-brand-muted dark:text-dark-muted">
              Integration health information is currently unavailable.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
