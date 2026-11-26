import React, { useState, useEffect } from 'react';
import {
  Navigation,
  Compass,
  Sparkles,
  ArrowRight,
  Volume2,
  Activity
} from 'lucide-react';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';
import { useUIStore } from '../store/uiStore';
import { speechService } from '../services/speech';

export const LiveTravelPage: React.FC = () => {
  const { currentLocation, setCurrentLocation, addToast } = useUIStore();
  const [isTracking, setIsTracking] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<'primary' | 'alternative'>('primary');
  const [trafficLevel] = useState<'flowing' | 'moderate' | 'heavy'>('moderate');
  const [etaMinutes, setEtaMinutes] = useState(24);
  const [distanceKm, setDistanceKm] = useState(14.8);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const navigationSteps = [
    { instruction: 'Head north on Central Avenue towards Heritage Square', distance: '400 m', time: '2 mins' },
    { instruction: 'Turn right onto State Highway 11 (Express Corridor)', distance: '4.2 km', time: '6 mins' },
    { instruction: 'Keep left at the fork towards Historic Fort Bypass', distance: '6.8 km', time: '11 mins' },
    { instruction: 'At the roundabout, take the 2nd exit onto Monument Promenade', distance: '2.5 km', time: '4 mins' },
    { instruction: 'Arrive at Destination: Amber Palace & Fort West Gate', distance: '900 m', time: '1 min' },
  ];

  useEffect(() => {
    let watchId: number | null = null;
    if (isTracking && navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setCurrentLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        (err) => {
          console.warn('Geolocation error / using fallback coords:', err);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    };
  }, [isTracking]);

  const toggleTracking = () => {
    if (!isTracking) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setCurrentLocation({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            });
            setIsTracking(true);
            addToast({
              type: 'success',
              title: 'GPS Tracking Active',
              message: 'Locked onto high-precision satellite coordinates.',
            });
          },
          () => {
            setIsTracking(true);
            addToast({
              type: 'info',
              title: 'Simulated GPS Mode',
              message: 'Using calibrated city coordinates for live navigation.',
            });
          }
        );
      } else {
        setIsTracking(true);
      }
    } else {
      setIsTracking(false);
      addToast({
        type: 'info',
        title: 'Tracking Paused',
        message: 'Live GPS receiver suspended.',
      });
    }
  };

  const handleNextStep = () => {
    if (currentStepIndex < navigationSteps.length - 1) {
      const nextIdx = currentStepIndex + 1;
      setCurrentStepIndex(nextIdx);
      setDistanceKm((prev) => Math.max(0.9, Math.round((prev - 3.2) * 10) / 10));
      setEtaMinutes((prev) => Math.max(4, prev - 5));
      speechService.speak(navigationSteps[nextIdx].instruction);
    }
  };

  const currentCoords = currentLocation || { latitude: 26.9124, longitude: 75.7873 };

  const liveMarkers: MarkerPoint[] = [
    {
      id: 'current-pos',
      title: 'Current Position',
      latitude: currentCoords.latitude,
      longitude: currentCoords.longitude,
    },
    {
      id: 'dest-target',
      title: 'Amber Palace & Fort Gate',
      latitude: currentCoords.latitude + 0.045,
      longitude: currentCoords.longitude + 0.038,
      address: 'Amer, Jaipur, Rajasthan',
      rating: 4.8,
    },
    {
      id: 'poi-near',
      title: 'Bikanervala Pure Veg',
      latitude: currentCoords.latitude + 0.012,
      longitude: currentCoords.longitude + 0.009,
      isVegetarian: true,
      rating: 4.6,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-brand-teal text-xs font-bold">
            <Navigation className="w-3.5 h-3.5" />
            <span>Real-Time Travel & Route Navigation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
            Live Route Navigation & Traffic Tracking
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
            Satellite GPS synchronization, real-time traffic monitoring, alternative paths, and turn-by-turn guidance.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleTracking}
          className={`self-start sm:self-auto px-5 py-2.5 min-h-[44px] rounded-xl font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer ${
            isTracking
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-teal-600 hover:bg-teal-700 text-white'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>{isTracking ? 'Stop Live GPS Tracking' : 'Start Live GPS Tracking'}</span>
        </button>
      </div>

      {/* Main Navigation Cockpit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Maneuver & Telemetry */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-5">
          {/* Turn-by-Turn Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-brand-navy text-white border border-dark-border space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-bold text-brand-teal uppercase tracking-wider">
                <Navigation className="w-4 h-4" />
                <span>Next Maneuver</span>
              </span>
              <span>Step {currentStepIndex + 1} of {navigationSteps.length}</span>
            </div>

            <div className="space-y-1.5">
              <span className="text-3xl font-extrabold text-white block">
                {navigationSteps[currentStepIndex].distance}
              </span>
              <p className="text-sm font-semibold text-slate-200 leading-snug">
                {navigationSteps[currentStepIndex].instruction}
              </p>
            </div>

            <div className="pt-3 flex items-center justify-between border-t border-white/15">
              <button
                type="button"
                onClick={() => speechService.speak(navigationSteps[currentStepIndex].instruction)}
                aria-label="Voice Readout"
                className="p-2.5 min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                title="Voice Readout"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                disabled={currentStepIndex >= navigationSteps.length - 1}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span>Advance Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Telemetry Dashboard */}
          <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs space-y-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-muted dark:text-dark-muted">
              Trip Telemetry & Arrival Estimate
            </h2>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-1">
                <span className="text-xs text-brand-muted dark:text-dark-muted block">Est. Arrival</span>
                <span className="text-2xl font-extrabold text-brand-blue dark:text-blue-400">
                  {etaMinutes} min
                </span>
                <span className="text-[11px] text-brand-muted dark:text-dark-muted block">Remaining</span>
              </div>

              <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-1">
                <span className="text-xs text-brand-muted dark:text-dark-muted block">Distance</span>
                <span className="text-2xl font-extrabold text-teal-700 dark:text-brand-teal">
                  {distanceKm} km
                </span>
                <span className="text-[11px] text-brand-muted dark:text-dark-muted block">To Destination</span>
              </div>
            </div>

            {/* Traffic Flow Status */}
            <div className="p-3.5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Activity
                  className={`w-4 h-4 ${
                    trafficLevel === 'flowing'
                      ? 'text-emerald-600'
                      : trafficLevel === 'moderate'
                      ? 'text-amber-500'
                      : 'text-red-600'
                  }`}
                />
                <span className="font-bold text-brand-text dark:text-dark-text capitalize">
                  Traffic: {trafficLevel} Flow
                </span>
              </div>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">+3 mins delay</span>
            </div>

            {/* Alternative Routes Selection */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-brand-text dark:text-dark-text block">
                Route Selection & Optimization
              </span>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRoute('primary');
                    setEtaMinutes(24);
                    setDistanceKm(14.8);
                  }}
                  className={`w-full p-3.5 rounded-xl text-left border text-xs transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    selectedRoute === 'primary'
                      ? 'border-brand-blue bg-blue-50 dark:bg-blue-950/40 text-brand-text dark:text-dark-text'
                      : 'border-brand-border dark:border-dark-border bg-brand-bg dark:bg-dark-subtle text-brand-text dark:text-dark-text hover:border-brand-blue/60'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="block font-bold">Fastest Route (NH-48 Bypass)</span>
                    <span className="text-[11px] text-brand-muted dark:text-dark-muted block">Fastag Toll ₹45 • 4-lane Highway</span>
                  </div>
                  <span className="font-extrabold text-brand-blue dark:text-blue-400 shrink-0">24 mins</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedRoute('alternative');
                    setEtaMinutes(29);
                    setDistanceKm(16.2);
                  }}
                  className={`w-full p-3.5 rounded-xl text-left border text-xs transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    selectedRoute === 'alternative'
                      ? 'border-brand-blue bg-blue-50 dark:bg-blue-950/40 text-brand-text dark:text-dark-text'
                      : 'border-brand-border dark:border-dark-border bg-brand-bg dark:bg-dark-subtle text-brand-text dark:text-dark-text hover:border-brand-blue/60'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="block font-bold">Scenic Heritage Route (City Ring)</span>
                    <span className="text-[11px] text-brand-muted dark:text-dark-muted block">Toll-free • Bypasses construction zone</span>
                  </div>
                  <span className="font-extrabold text-brand-muted dark:text-dark-muted shrink-0">29 mins</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Interactive Map & Proximity Notice */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          <MapViewer
            center={currentCoords}
            markers={liveMarkers}
            zoom={14}
            height="420px"
          />

          <div className="p-4 rounded-xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border flex items-start gap-3 text-xs">
            <Sparkles className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h3 className="font-bold text-brand-text dark:text-dark-text">Nearby Point of Interest (Within 800m)</h3>
              <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed">
                Bikanervala Pure Vegetarian Sweets & Thali bistro is along your route (★ 4.6).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
