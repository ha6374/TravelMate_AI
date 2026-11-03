import React, { useState, useEffect } from 'react';
import {
  Navigation,
  Compass,
  AlertTriangle,
  MapPin,
  Clock,
  Layers,
  Sparkles,
  Zap,
  Route,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Volume2
} from 'lucide-react';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';
import { useUIStore } from '../store/uiStore';
import { speechService } from '../services/speech';

export const LiveTravelPage: React.FC = () => {
  const { currentLocation, setCurrentLocation, addToast } = useUIStore();
  const [isTracking, setIsTracking] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<'primary' | 'alternative'>('primary');
  const [trafficLevel, setTrafficLevel] = useState<'flowing' | 'moderate' | 'heavy'>('moderate');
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

  // Simulated GPS tracking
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

      // Voice prompt next instruction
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
      title: 'Bikanervala Pure Veg (Nearby POI)',
      latitude: currentCoords.latitude + 0.012,
      longitude: currentCoords.longitude + 0.009,
      isVegetarian: true,
      rating: 4.6,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-xs font-bold mb-2">
            <Navigation className="w-3.5 h-3.5" />
            <span>Module 2 — Real-Time Travel & Route Navigation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
            Live Route Navigation & Traffic Tracking
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Satellite GPS synchronization, real-time traffic monitoring, alternative paths, and turn-by-turn guidance.
          </p>
        </div>

        <button
          onClick={toggleTracking}
          className={`px-5 py-2.5 rounded-2xl font-bold text-xs shadow-md transition-all flex items-center gap-2 ${
            isTracking
              ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/30 animate-pulse'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>{isTracking ? 'Stop Live GPS Tracking' : 'Start Live GPS Tracking'}</span>
        </button>
      </div>

      {/* Main Navigation Cockpit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Navigation Step Card & Telemetry (Left) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Turn-by-Turn Card */}
          <div className="p-6 rounded-3xl bg-navy-900 text-white shadow-xl border border-navy-800 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5 font-bold text-teal-400 uppercase tracking-wider">
                <Navigation className="w-4 h-4" />
                <span>Next Maneuver</span>
              </span>
              <span>Step {currentStepIndex + 1} of {navigationSteps.length}</span>
            </div>

            <div className="space-y-1">
              <span className="text-3xl font-extrabold text-white">
                {navigationSteps[currentStepIndex].distance}
              </span>
              <p className="text-sm font-semibold text-slate-200 leading-snug">
                {navigationSteps[currentStepIndex].instruction}
              </p>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-navy-800">
              <button
                onClick={() => speechService.speak(navigationSteps[currentStepIndex].instruction)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition-colors"
                title="Voice Readout"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                onClick={handleNextStep}
                disabled={currentStepIndex >= navigationSteps.length - 1}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <span>Advance Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Telemetry Dashboard: ETA, Distance, Traffic */}
          <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Trip Telemetry & Arrival Estimate
            </h3>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-xs text-slate-500 block">Est. Arrival Time</span>
                <span className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                  {etaMinutes} min
                </span>
                <span className="text-[10px] text-slate-400 block">Remaining</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-xs text-slate-500 block">Distance</span>
                <span className="text-2xl font-extrabold text-teal-600 dark:text-teal-400">
                  {distanceKm} km
                </span>
                <span className="text-[10px] text-slate-400 block">To Destination</span>
              </div>
            </div>

            {/* Traffic Flow Status */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-full ${
                    trafficLevel === 'flowing'
                      ? 'bg-emerald-500'
                      : trafficLevel === 'moderate'
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  } animate-pulse`}
                />
                <span className="font-bold text-navy-900 dark:text-white capitalize">
                  Traffic: {trafficLevel} Flow
                </span>
              </div>
              <span className="text-[11px] text-slate-500">+3 mins delay</span>
            </div>

            {/* Alternative Routes Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Route Selection & Optimization
              </label>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRoute('primary');
                    setEtaMinutes(24);
                    setDistanceKm(14.8);
                  }}
                  className={`w-full p-3 rounded-2xl text-left border text-xs transition-all flex items-center justify-between ${
                    selectedRoute === 'primary'
                      ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 font-bold text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div>
                    <span className="block font-bold">Fastest Route (NH-48 Bypass)</span>
                    <span className="text-[10px] text-slate-500 font-normal">Fastag Toll ₹45 • Smooth 4-lane Highway</span>
                  </div>
                  <span className="font-extrabold text-blue-600">24 mins</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedRoute('alternative');
                    setEtaMinutes(29);
                    setDistanceKm(16.2);
                  }}
                  className={`w-full p-3 rounded-2xl text-left border text-xs transition-all flex items-center justify-between ${
                    selectedRoute === 'alternative'
                      ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 font-bold text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div>
                    <span className="block font-bold">Scenic Heritage Route (City Ring)</span>
                    <span className="text-[10px] text-slate-500 font-normal">Toll-free • Bypasses construction zone</span>
                  </div>
                  <span className="font-extrabold text-slate-600 dark:text-slate-400">29 mins</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Map & Nearby Detection (Right) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-3xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-800">
            <MapViewer
              center={currentCoords}
              markers={liveMarkers}
              zoom={14}
              height="480px"
            />
          </div>

          {/* Location-Based Proximity Alert */}
          <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-start gap-3 text-xs text-teal-900 dark:text-teal-200">
            <Sparkles className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h4 className="font-bold">Nearby Destination Detected (Within 800m)</h4>
              <p className="text-[11px] opacity-90">
                You are currently passing Bikanervala Pure Vegetarian Sweets & Thali bistro. Highly rated (★ 4.6) for authentic kachoris and refreshments before visiting the fort.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
