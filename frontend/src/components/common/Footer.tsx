import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ShieldCheck, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-brand-surface dark:bg-dark-card border-t border-brand-border dark:border-dark-border py-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand-navy dark:bg-brand-blue flex items-center justify-center text-white">
                <Compass className="w-5 h-5 text-brand-teal dark:text-white" />
              </div>
              <span className="font-extrabold text-lg text-brand-text dark:text-dark-text">
                TravelMate <span className="text-brand-blue dark:text-blue-400">AI</span>
              </span>
            </div>
            <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed">
              Explore Smarter. Travel Better. AI-powered real-time travel intelligence built India-first for reliable, organized journeys.
            </p>
          </div>

          {/* Core Modules */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-text dark:text-dark-text mb-3">
              Explore & Plan
            </h4>
            <ul className="space-y-2 text-xs text-brand-muted dark:text-dark-muted">
              <li><Link to="/planner" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">AI Trip Planner</Link></li>
              <li><Link to="/live" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">Live GPS & Navigation</Link></li>
              <li><Link to="/explore" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">Nearby Places & Veg Eateries</Link></li>
              <li><Link to="/weather" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">Open-Meteo Weather</Link></li>
            </ul>
          </div>

          {/* Intelligence & Hubs */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-text dark:text-dark-text mb-3">
              Intelligence Hubs
            </h4>
            <ul className="space-y-2 text-xs text-brand-muted dark:text-dark-muted">
              <li><Link to="/routes" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">Route & Multi-Transport Comparison</Link></li>
              <li><Link to="/budget" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">AI Budget & Daily Expenses</Link></li>
              <li><Link to="/safety" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">Safety Hub & 112 SOS</Link></li>
              <li><Link to="/chat" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">Multilingual AI Voice Assistant</Link></li>
            </ul>
          </div>

          {/* Provider Transparency */}
          <div className="p-4 rounded-2xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-2">
            <h4 className="text-xs font-bold text-brand-text dark:text-dark-text flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand-teal shrink-0" />
              <span>Open API Architecture</span>
            </h4>
            <p className="text-[11px] text-brand-muted dark:text-dark-muted leading-relaxed">
              TravelMate AI respects API quotas with client caching, Open-Meteo free forecasts, Gemini AI integration, and open-coordinate map fallback.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-brand-border dark:border-dark-border flex flex-col sm:flex-row items-center justify-between text-xs text-brand-muted dark:text-dark-muted gap-3 text-center sm:text-left">
          <p>© 2026 TravelMate AI Platform. Intelligent Travel Assistance.</p>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-brand-blue dark:text-blue-400" />
            <span>India-First Travel Architecture</span>
          </span>
        </div>
      </div>
    </footer>
  );
};
