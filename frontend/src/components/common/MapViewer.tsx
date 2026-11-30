import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Compass, Key } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';

export interface MarkerPoint {
  id: string | number;
  latitude: number;
  longitude: number;
  title: string;
  category?: string;
  address?: string;
  rating?: number;
  isVegetarian?: boolean;
}

interface MapViewerProps {
  center: { latitude: number; longitude: number };
  markers?: MarkerPoint[];
  zoom?: number;
  routePath?: { latitude: number; longitude: number }[];
  height?: string;
  selectedMarkerId?: string | number | null;
  onMarkerClick?: (marker: MarkerPoint) => void;
  showGoogleNotice?: boolean;
}

export const MapViewer: React.FC<MapViewerProps> = ({
  center,
  markers = [],
  zoom = 13,
  routePath = [],
  height = '420px',
  selectedMarkerId = null,
  onMarkerClick,
  showGoogleNotice = true,
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
  const [googleMapsError, setGoogleMapsError] = useState(false);
  const { openSettings, currentLocation, currentLocationAddress } = useUIStore();
  const { user, isAuthenticated } = useAuthStore();
  const isAdmin = Boolean(isAuthenticated && user?.role?.toLowerCase() === 'admin');
  const selectedMarker = markers.find(
    (marker) => String(marker.id) === String(selectedMarkerId)
  );

  const googleApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  useEffect(() => {
    if (!googleApiKey) {
      setGoogleMapsLoaded(false);
      return;
    }

    if ((window as any).google && (window as any).google.maps) {
      setGoogleMapsLoaded(true);
      return;
    }

    const scriptId = 'google-maps-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${googleApiKey}&libraries=places,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => setGoogleMapsLoaded(true);
      script.onerror = () => {
        setGoogleMapsError(true);
        setGoogleMapsLoaded(false);
      };
      document.head.appendChild(script);
    }
  }, [googleApiKey]);

  useEffect(() => {
    if (googleMapsLoaded && (window as any).google && mapRef.current) {
      try {
        const google = (window as any).google;
        const map = new google.maps.Map(mapRef.current, {
          center: { lat: center.latitude, lng: center.longitude },
          zoom: zoom,
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: true,
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'on' }],
            },
          ],
        });

        const selectedMarker = markers.find(
          (marker) => String(marker.id) === String(selectedMarkerId)
        );

        if (selectedMarker) {
          map.setCenter({
            lat: selectedMarker.latitude,
            lng: selectedMarker.longitude,
          });
          map.setZoom(Math.max(zoom, 16));
        }

        markers.forEach((m) => {
          const marker = new google.maps.Marker({
            position: { lat: m.latitude, lng: m.longitude },
            map: map,
            title: m.title,
            animation:
              selectedMarkerId === m.id
                ? google.maps.Animation.BOUNCE
                : undefined,
          });

          const infoWindow = new google.maps.InfoWindow({
            content: `
              <div style="color: #172033; padding: 6px;">
                <h4 style="font-weight: 700; margin: 0 0 4px 0;">${m.title}</h4>
                <p style="font-size: 12px; margin: 0; color: #64748B;">${m.address || ''}</p>
                ${m.rating ? `<span style="font-size: 11px; color: #2563EB; font-weight: 600;">★ ${m.rating}</span>` : ''}
              </div>
            `,
          });

          marker.addListener('click', () => {
            map.panTo({ lat: m.latitude, lng: m.longitude });
            map.setZoom(Math.max(map.getZoom() || zoom, 16));
            infoWindow.open(map, marker);
            if (onMarkerClick) onMarkerClick(m);
          });

          if (selectedMarker && String(selectedMarker.id) === String(m.id)) {
            infoWindow.open(map, marker);
          }
        });

        if (routePath.length > 1) {
          const pathCoordinates = routePath.map((p) => ({
            lat: p.latitude,
            lng: p.longitude,
          }));
          new google.maps.Polyline({
            path: pathCoordinates,
            geodesic: true,
            strokeColor: '#2563EB',
            strokeOpacity: 0.9,
            strokeWeight: 4,
            map: map,
          });
        }
      } catch (err) {
        console.warn('Google Maps initialization fallback:', err);
      }
    }
  }, [googleMapsLoaded, center, markers, zoom, routePath, selectedMarkerId]);

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden border border-brand-border dark:border-dark-border bg-brand-bg dark:bg-dark-card"
      style={{ height }}
    >
      {googleMapsLoaded && googleApiKey && !googleMapsError ? (
        <div ref={mapRef} className="w-full h-full" />
      ) : (
        <div className="relative w-full h-full bg-[#E9EEF6] dark:bg-[#101B33] overflow-hidden select-none flex flex-col justify-between gap-3 p-3 sm:p-4">
          {/* Subtle Grid Styling */}
          <div
            className="absolute inset-0 opacity-25 pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle, #2563eb 1px, transparent 1px), linear-gradient(to right, rgba(37,99,235,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(37,99,235,0.08) 1px, transparent 1px)`,
              backgroundSize: '24px 24px, 48px 48px, 48px 48px',
            }}
          />

          {/* Top Bar: Notice Ribbon & Compass/Zoom Controls */}
          <div className="relative z-20 flex items-center justify-between gap-2">
            {showGoogleNotice && !googleApiKey ? (
              <div className="flex-1 min-w-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-xl bg-brand-surface/95 dark:bg-dark-card/95 backdrop-blur-xs border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-brand-teal shrink-0" />
                  <span className="truncate">Interactive Map (Open Coordinates View)</span>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openSettings}
                    className="flex items-center gap-1.5 text-brand-blue dark:text-blue-400 hover:underline font-semibold shrink-0 cursor-pointer"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>Add Google Maps Key</span>
                  </button>
                )}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="p-2 rounded-lg bg-brand-surface/95 dark:bg-dark-card/95 border border-brand-border dark:border-dark-border text-brand-blue dark:text-blue-400">
                <Compass className="w-4 h-4" />
              </div>
              <div className="px-2 py-1.5 rounded-lg bg-brand-surface/95 dark:bg-dark-card/95 border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text text-[11px] font-bold text-center">
                {zoom}x
              </div>
            </div>
          </div>

          {/* Interactive Pins Canvas — collision-free responsive layout */}
          <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-center gap-3 overflow-y-auto no-scrollbar py-1">
            {/* User Center Pin */}
            <div className="flex flex-col items-center shrink-0">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-navy dark:bg-brand-blue text-white shadow-sm border border-white/20">
                <Navigation className="w-3.5 h-3.5 transform rotate-45 text-brand-teal dark:text-white shrink-0" />
                <span className="text-[11px] font-semibold">Your Location</span>
              </div>
            </div>

            {/* Plotted POI Markers */}
            {markers.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                {markers.slice(0, 9).map((m, idx) => {
                  const isSelected = selectedMarkerId === m.id;
                  return (
                    <button
                      key={m.id || idx}
                      type="button"
                      onClick={() => onMarkerClick && onMarkerClick(m)}
                      className={`w-full min-w-0 cursor-pointer flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors text-left ${
                        isSelected
                          ? 'bg-brand-blue text-white border-blue-300 shadow-xs'
                          : m.isVegetarian
                          ? 'bg-emerald-600 text-white border-emerald-400 hover:bg-emerald-700'
                          : 'bg-brand-surface/95 dark:bg-dark-card/95 text-brand-text dark:text-dark-text border-brand-border dark:border-dark-border hover:border-brand-blue'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{m.title}</span>
                      </span>
                      {m.rating && <span className="text-[10px] opacity-90 shrink-0">★{m.rating}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selectedMarker && (
            <div className="relative z-10 rounded-xl border border-brand-blue bg-brand-surface/95 dark:bg-dark-card/95 px-3 py-2">
              <p className="text-xs font-bold text-brand-text dark:text-dark-text">
                {selectedMarker.title}
              </p>
              {selectedMarker.address && (
                <p className="mt-1 text-[11px] text-brand-muted dark:text-dark-muted">
                  {selectedMarker.address}
                </p>
              )}
              {selectedMarker.rating != null && (
                <p className="mt-1 text-[11px] font-semibold text-amber-500">
                  ★ {selectedMarker.rating}
                </p>
              )}
            </div>
          )}

          {/* Coordinate Status Footnote */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-brand-muted dark:text-dark-muted bg-brand-surface/90 dark:bg-dark-card/90 border border-brand-border dark:border-dark-border px-3 py-1.5 rounded-lg shrink-0">
            <span>
              {currentLocation &&
              Math.abs(center.latitude - currentLocation.latitude) < 0.0001 &&
              Math.abs(center.longitude - currentLocation.longitude) < 0.0001
                ? currentLocationAddress || 'Finding location address…'
                : `Map center: ${center.latitude.toFixed(4)}, ${center.longitude.toFixed(4)}`}
            </span>
            <span>{markers.length} POIs plotted</span>
          </div>
        </div>
      )}
    </div>
  );
};
