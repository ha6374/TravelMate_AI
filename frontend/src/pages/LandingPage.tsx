import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Compass,
  Calendar,
  Navigation,
  MessageSquare,
  MapPin,
  CloudSun,
  ShieldAlert,
  Wallet,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Briefcase
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();

  const curatedDestinations = [
    {
      name: 'Jaipur, Rajasthan',
      tag: 'Royal Forts & Palaces',
      cost: '₹2,500/day',
      image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
      badge: 'Heritage',
    },
    {
      name: 'Goa (North & South)',
      tag: 'Sun-kissed Beaches & Shacks',
      cost: '₹3,500/day',
      image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
      badge: 'Coastal',
    },
    {
      name: 'Varanasi, Uttar Pradesh',
      tag: 'Spiritual Capital & Ghats',
      cost: '₹1,800/day',
      image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80',
      badge: 'Spiritual',
    },
    {
      name: 'Munnar, Kerala',
      tag: 'Tea Hills & Misty Peaks',
      cost: '₹2,800/day',
      image: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=800&q=80',
      badge: 'Nature',
    },
  ];

  const modules = [
    {
      title: 'AI Trip Planner',
      desc: 'Day-wise personalized itineraries, budget optimization, solo/family modes, and natural language modifications.',
      icon: Calendar,
      tone: 'bg-blue-50 dark:bg-blue-950/50 text-brand-blue dark:text-blue-400 border-blue-200 dark:border-blue-800',
      link: '/planner',
    },
    {
      title: 'Real-Time Travel',
      desc: 'Live GPS tracking, interactive route navigation, traffic detection, alternative paths, and ETA calculations.',
      icon: Navigation,
      tone: 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-brand-teal border-teal-200 dark:border-teal-800',
      link: '/live',
    },
    {
      title: 'AI Chat & Voice',
      desc: 'Multilingual travel assistant with speech-to-text, text-to-speech, and verified local recommendations.',
      icon: MessageSquare,
      tone: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
      link: '/chat',
    },
    {
      title: 'Nearby Discovery',
      desc: 'POIs, pure vegetarian eateries, 24x7 hospitals, police, ATMs, and interactive radius filters.',
      icon: MapPin,
      tone: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
      link: '/explore',
    },
    {
      title: 'Open-Meteo Weather',
      desc: 'Real-time forecasts, precipitation probabilities, severe alerts, destination comparison, and packing checklists.',
      icon: CloudSun,
      tone: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800',
      link: '/weather',
    },
    {
      title: 'Route Intelligence',
      desc: 'Multi-modal comparison across flights, trains, interstate buses, taxis, metro legs, and toll estimates.',
      icon: Compass,
      tone: 'bg-blue-50 dark:bg-blue-950/50 text-brand-blue dark:text-blue-400 border-blue-200 dark:border-blue-800',
      link: '/routes',
    },
    {
      title: 'Budget & Expenses',
      desc: 'Category tracking, daily average spending, UPI payment logs, remaining budget alerts, and saving tips.',
      icon: Wallet,
      tone: 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-brand-teal border-teal-200 dark:border-teal-800',
      link: '/budget',
    },
    {
      title: 'Safety & 112 SOS Hub',
      desc: 'One-click emergency SOS dispatch, live WhatsApp location sharing, hospital finder, and helpline directory.',
      icon: ShieldAlert,
      tone: 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800',
      link: '/safety',
    },
  ];

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="bg-brand-navy text-white border-b border-dark-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-teal-300 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-brand-teal" />
              <span>TravelMate AI — Intelligent Travel Platform</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Explore Smarter.{' '}
              <span className="text-brand-teal">Travel Better.</span>
            </h1>

            <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-300 leading-relaxed">
              Your complete real-time travel companion. From personalized AI day-by-day itineraries and live GPS navigation to vegetarian dining discovery and 112 SOS safety dispatch.
            </p>

            {/* Quick CTA Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
              <Link
                to="/planner"
                className="px-6 py-3.5 min-h-[46px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                <span>Plan My Trip with AI</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to={isAuthenticated ? '/dashboard' : '/explore'}
                className="px-6 py-3.5 min-h-[46px] rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-sm border border-white/20 transition-colors flex items-center justify-center gap-2"
              >
                <MapPin className="w-4 h-4 text-brand-teal" />
                <span>{isAuthenticated ? 'Open Traveler Dashboard' : 'Discover Nearby Attractions'}</span>
              </Link>
            </div>

            {/* Platform Capabilities Row */}
            <div className="pt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-teal shrink-0" />
                <span>AI Day-by-Day Itineraries</span>
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-teal shrink-0" />
                <span>Open-Meteo Live Weather</span>
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-teal shrink-0" />
                <span>Budget & UPI Tracking</span>
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-brand-teal shrink-0" />
                <span>24x7 Safety & SOS Hub</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-brand-text dark:text-dark-text">
              Trending Indian Destinations
            </h2>
            <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted mt-0.5">
              Curated travel hubs with instant day-by-day itineraries and verified dining.
            </p>
          </div>
          <Link
            to="/planner"
            className="text-xs font-bold text-brand-blue dark:text-blue-400 hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Explore all destinations</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {curatedDestinations.map((dest) => (
            <div
              key={dest.name}
              className="group rounded-2xl overflow-hidden bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs hover:border-brand-blue/60 transition-colors flex flex-col"
            >
              <div className="relative h-44 w-full overflow-hidden bg-slate-200 dark:bg-dark-subtle">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-brand-surface/95 dark:bg-dark-card/95 text-brand-text dark:text-dark-text border border-brand-border dark:border-dark-border">
                  {dest.badge}
                </span>
                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg text-xs font-bold bg-brand-navy/90 text-white">
                  {dest.cost}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="font-bold text-base text-brand-text dark:text-dark-text group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors">
                    {dest.name}
                  </h3>
                  <p className="text-xs text-brand-muted dark:text-dark-muted mt-0.5">
                    {dest.tag}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/planner?destination=${encodeURIComponent(dest.name)}`)}
                  className="w-full py-2.5 min-h-[40px] rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text hover:bg-brand-blue hover:text-white hover:border-brand-blue text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Generate Itinerary</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Platform Modules Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-brand-text dark:text-dark-text">
              Complete Travel Intelligence Modules
            </h2>
            <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted mt-0.5">
              Unified planning, navigation, expense tracking, weather, and emergency safety workflows.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link to="/trips" className="text-brand-blue dark:text-blue-400 hover:underline flex items-center gap-1">
              <Briefcase className="w-3.5 h-3.5" /> My Trips
            </Link>
            <Link to="/memories" className="text-teal-700 dark:text-brand-teal hover:underline flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" /> Memories
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.title}
                to={m.link}
                className="p-5 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs hover:border-brand-blue/60 transition-colors group flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${m.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-brand-text dark:text-dark-text group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors">
                    {m.title}
                  </h3>
                  <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed">
                    {m.desc}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-brand-blue dark:text-blue-400">
                  <span>Open Module</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
