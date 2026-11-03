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
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  Map,
  Users,
  Mic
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
      badge: 'Heritage'
    },
    {
      name: 'Goa (North & South)',
      tag: 'Sun-kissed Beaches & Shacks',
      cost: '₹3,500/day',
      image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
      badge: 'Coastal'
    },
    {
      name: 'Varanasi, Uttar Pradesh',
      tag: 'Spiritual Capital & Ghats',
      cost: '₹1,800/day',
      image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80',
      badge: 'Spiritual'
    },
    {
      name: 'Munnar, Kerala',
      tag: 'Tea Hills & Misty Peaks',
      cost: '₹2,800/day',
      image: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=800&q=80',
      badge: 'Nature'
    }
  ];

  const modules = [
    {
      title: 'AI Trip Planner',
      desc: 'Day-wise personalized itineraries, budget optimization, solo/family modes, and natural language modifications.',
      icon: Calendar,
      color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      link: '/planner'
    },
    {
      title: 'Real-Time Travel',
      desc: 'Live GPS tracking, interactive route navigation, traffic detection, alternative paths, and ETA calculations.',
      icon: Navigation,
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      link: '/live'
    },
    {
      title: 'AI Chat & Voice',
      desc: 'Multilingual travel assistant with speech-to-text, text-to-speech, and verified local recommendations.',
      icon: MessageSquare,
      color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
      link: '/chat'
    },
    {
      title: 'Nearby Discovery',
      desc: 'Google Places POIs, pure vegetarian eateries, 24x7 hospitals, police, ATMs, and interactive radius filters.',
      icon: MapPin,
      color: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
      link: '/explore'
    },
    {
      title: 'Open-Meteo Weather',
      desc: 'Real-time forecasts, precipitation probabilities, severe alerts, destination comparison, and smart packing checklists.',
      icon: CloudSun,
      color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      link: '/weather'
    },
    {
      title: 'Route Intelligence',
      desc: 'Multi-modal comparison across flights, trains, interstate buses, taxis, metro legs, and toll calculations.',
      icon: Compass,
      color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      link: '/routes'
    },
    {
      title: 'Budget & Expenses',
      desc: 'Category tracking, daily average spending, UPI payment logs, remaining budget alerts, and cost-saving tips.',
      icon: Wallet,
      color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
      link: '/budget'
    },
    {
      title: 'Safety & 112 SOS Hub',
      desc: '1-click emergency SOS broadcast, live WhatsApp location sharing, 24x7 hospital finder, and helpline directory.',
      icon: ShieldAlert,
      color: 'bg-red-500/10 text-red-600 dark:text-red-400',
      link: '/safety'
    }
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative pt-12 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Subtle Background Glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-blue-500/10 dark:bg-blue-600/15 blur-[120px] rounded-full pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/70 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-bold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 animate-pulse" />
            <span>TravelMate AI 2026 — All 107 Features Operational</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-navy-900 dark:text-white font-sans leading-tight">
            Explore Smarter.{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-teal-500 to-indigo-600">
              Travel Better.
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
            The complete, autonomous real-time travel companion. From personalized AI day-by-day itineraries and live GPS navigation to vegetarian dining discovery and 1-click SOS safety dispatch.
          </p>

          {/* Quick CTA Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              to="/planner"
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xl shadow-blue-600/25 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Plan My Trip with AI</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/explore"
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white dark:bg-navy-900 hover:bg-slate-50 dark:hover:bg-navy-800 text-navy-900 dark:text-white font-bold text-sm border border-slate-200 dark:border-slate-800 shadow-sm active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <MapPin className="w-4 h-4 text-teal-500" />
              <span>Discover Nearby Attractions</span>
            </Link>
          </div>

          {/* Zero Paid API Transparency Banner */}
          <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-500" /> Google Maps Platform Configurable
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-500" /> Google Gemini Free Tier
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-500" /> 100% Free Open-Meteo Weather
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-500" /> Zero Paid Subscriptions Required
            </span>
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">
              Trending Indian Destinations
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Curated travel hubs with instant day-by-day itineraries and verified dining.
            </p>
          </div>
          <Link
            to="/planner"
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            <span>Explore all destinations</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {curatedDestinations.map((dest) => (
            <div
              key={dest.name}
              className="group relative rounded-3xl overflow-hidden bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
            >
              <div className="relative h-48 w-full overflow-hidden">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 dark:bg-navy-900/90 text-navy-900 dark:text-white backdrop-blur shadow-sm">
                  {dest.badge}
                </span>
                <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-lg text-xs font-extrabold bg-navy-900/80 text-white backdrop-blur">
                  {dest.cost}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="font-bold text-base text-navy-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {dest.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {dest.tag}
                  </p>
                </div>

                <button
                  onClick={() => navigate(`/planner?destination=${encodeURIComponent(dest.name)}`)}
                  className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Generate Itinerary</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 11 Modules Architecture Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
            11 Comprehensive Engineering Modules
          </h2>
          <p className="max-w-xl mx-auto text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Engineered to deliver all 107 planned platform capabilities with complete functional workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.title}
                to={m.link}
                className="p-5 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-blue-500/50 hover:shadow-lg transition-all group flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${m.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-navy-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {m.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {m.desc}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400">
                  <span>Open Module</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
