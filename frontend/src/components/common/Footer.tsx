import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ShieldCheck, Heart, Sparkles, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-white dark:bg-navy-950 border-t border-slate-200 dark:border-slate-800 py-12 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow">
                <Compass className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg text-navy-900 dark:text-white">
                TravelMate <span className="text-blue-600 dark:text-blue-400">AI</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Explore Smarter. Travel Better. The complete AI-powered real-time travel intelligence platform designed India-first, built for global travelers.
            </p>
          </div>

          {/* Core Modules */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 dark:text-white mb-3">
              Explore & Plan
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link to="/planner" className="hover:text-blue-600 transition-colors">AI Trip Planner</Link></li>
              <li><Link to="/live" className="hover:text-blue-600 transition-colors">Live GPS & Navigation</Link></li>
              <li><Link to="/explore" className="hover:text-blue-600 transition-colors">Nearby Places & Veg Eateries</Link></li>
              <li><Link to="/weather" className="hover:text-blue-600 transition-colors">Open-Meteo Weather</Link></li>
            </ul>
          </div>

          {/* Intelligence & Hubs */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 dark:text-white mb-3">
              Intelligence Hubs
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link to="/routes" className="hover:text-blue-600 transition-colors">Route & Multi-Transport Comparison</Link></li>
              <li><Link to="/budget" className="hover:text-blue-600 transition-colors">AI Budget & Daily Expenses</Link></li>
              <li><Link to="/safety" className="hover:text-blue-600 transition-colors">Safety Hub & 112 SOS</Link></li>
              <li><Link to="/chat" className="hover:text-blue-600 transition-colors">Multilingual AI Voice Assistant</Link></li>
            </ul>
          </div>

          {/* Provider Transparency */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <h4 className="text-xs font-bold text-navy-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-500" />
              <span>Free API Architecture</span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              TravelMate AI strictly respects API quotas with client caching, Open-Meteo free tier, Google Gemini free tier, and fallback interactive open coordinates.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-4">
          <p>© 2026 TravelMate AI Platform. All 107 Planned Features Operational.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-blue-500" /> India-First Expansion Architecture
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
