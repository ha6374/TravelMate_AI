import React, { useEffect, useState } from 'react';
import { Navigation, Compass, MapPin, Activity } from 'lucide-react';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';
import { useUIStore } from '../store/uiStore';

export const LiveTravelPage: React.FC = () => {
  const { currentLocation, setCurrentLocation, addToast } = useUIStore();
  const [isTracking, setIsTracking] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isTracking || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setCurrentLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationError(null);
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? 'Location permission was denied.'
            : error.code === error.POSITION_UNAVAILABLE
              ? 'Your current location is unavailable.'
              : 'Location request timed out.';

        setLocationError(message);
        addToast({
          type: 'error',
          title: 'GPS Tracking Error',
          message,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isTracking, setCurrentLocation, addToast]);

  const toggleTracking = () => {
    if (isTracking) {
      setIsTracking(false);
      addToast({
        type: 'info',
        title: 'GPS Tracking Paused',
        message: 'Location updates have been stopped.',
      });
      return;
    }

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser.');
      addToast({
        type: 'error',
        title: 'GPS Unavailable',
        message: 'Your browser does not support device location.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCurrentLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationError(null);
        setIsTracking(true);
        addToast({
          type: 'success',
          title: 'GPS Tracking Active',
          message: 'Your device location is being updated.',
        });
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? 'Allow location permission in your browser to start GPS tracking.'
            : error.code === error.POSITION_UNAVAILABLE
              ? 'Your device could not determine its current location.'
              : 'Location request timed out. Please try again.';

        setLocationError(message);
        addToast({
          type: 'error',
          title: 'Unable to Start GPS',
          message,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const liveMarkers: MarkerPoint[] = currentLocation
    ? [
        {
          id: 'current-position',
          title: 'Your Current Location',
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
        },
      ]
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-brand-teal text-xs font-bold">
            <Navigation className="w-3.5 h-3.5" />
            <span>Device GPS Location</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
            Live Travel Tracking
          </h1>

          <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
            View and track your current device location on the map.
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
          <span>{isTracking ? 'Stop GPS Tracking' : 'Start GPS Tracking'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5">
          <section className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-brand-teal" />
              <h2 className="font-bold text-brand-text dark:text-dark-text">
                Current Location
              </h2>
            </div>

            {currentLocation ? (
              <div className="space-y-2 text-sm">
                <p className="text-brand-muted dark:text-dark-muted">
                  Latitude
                </p>
                <p className="font-semibold text-brand-text dark:text-dark-text break-all">
                  {currentLocation.latitude.toFixed(6)}
                </p>

                <p className="text-brand-muted dark:text-dark-muted">
                  Longitude
                </p>
                <p className="font-semibold text-brand-text dark:text-dark-text break-all">
                  {currentLocation.longitude.toFixed(6)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-brand-muted dark:text-dark-muted">
                Your current location is not available. Start GPS tracking and
                allow location permission to view it.
              </p>
            )}

            {locationError && (
              <p
                role="alert"
                className="text-xs text-red-600 dark:text-red-400"
              >
                {locationError}
              </p>
            )}

            <div className="flex items-center gap-2 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  isTracking ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              <span className="text-brand-muted dark:text-dark-muted">
                {isTracking ? 'GPS tracking active' : 'GPS tracking stopped'}
              </span>
            </div>
          </section>

          <section className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-3">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-teal" />
              <h2 className="font-bold text-brand-text dark:text-dark-text">
                Navigation Services
              </h2>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-brand-muted dark:text-dark-muted">
                  Turn-by-turn directions
                </span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  Unavailable
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-brand-muted dark:text-dark-muted">
                  Live traffic
                </span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  Unavailable
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-brand-muted dark:text-dark-muted">
                  Route distance and ETA
                </span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  Unavailable
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-brand-muted dark:text-dark-muted">
                  Alternative routes
                </span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  Unavailable
                </span>
              </div>
            </div>

            <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed pt-2 border-t border-brand-border dark:border-dark-border">
              Live navigation requires a configured route provider. No
              estimated routes, traffic conditions, or arrival times are
              currently generated.
            </p>
          </section>
        </div>

        <div className="lg:col-span-8 space-y-4">
          {currentLocation ? (
            <MapViewer
              center={currentLocation}
              markers={liveMarkers}
              zoom={15}
              height="480px"
            />
          ) : (
            <div className="min-h-[320px] sm:min-h-[420px] rounded-2xl border border-dashed border-brand-border dark:border-dark-border bg-brand-surface dark:bg-dark-card flex flex-col items-center justify-center text-center p-6 space-y-3">
              <MapPin className="w-10 h-10 text-brand-muted dark:text-dark-muted" />
              <h2 className="font-bold text-brand-text dark:text-dark-text">
                Location Not Available
              </h2>
              <p className="max-w-md text-sm text-brand-muted dark:text-dark-muted">
                Allow device location access to display your actual position.
                The map will not use a default or simulated location.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
