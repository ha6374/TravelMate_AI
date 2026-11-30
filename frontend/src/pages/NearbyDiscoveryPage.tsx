import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Search,
  Star,
  Bookmark,
  BookmarkCheck,
  Compass,
  RefreshCw,
  Building2,
  Utensils,
  Leaf,
  ShieldCheck,
  CreditCard,
  Fuel,
  ShoppingBag,
  Activity,
  Hospital
} from 'lucide-react';
import { api } from '../services/api';
import { PlaceItem } from '../types';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';
import { useUIStore } from '../store/uiStore';

export const NearbyDiscoveryPage: React.FC = () => {
  const { currentLocation, currentLocationAddress, setCurrentLocation, setLocationPermissionGranted, addToast } = useUIStore();
  const [selectedCategory, setSelectedCategory] = useState('veg_restaurant');
  const [minRating, setMinRating] = useState<number>(4.0);
  const [distanceRadius, setDistanceRadius] = useState<number>(5000);
  const [openNowOnly, setOpenNowOnly] = useState<boolean>(false);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [savedPlaceIds, setSavedPlaceIds] = useState<string[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [provider, setProvider] = useState<string>('unavailable');

  const categories = [
    { id: 'veg_restaurant', label: 'Vegetarian Food Search', icon: Leaf },
    { id: 'tourist_attraction', label: 'Attractions', icon: Compass },
    { id: 'hotel', label: 'Hotels & Hostels', icon: Building2 },
    { id: 'restaurant', label: 'Restaurants', icon: Utensils },
    { id: 'hospital', label: 'Hospitals', icon: Hospital },
    { id: 'police', label: 'Police Stations', icon: ShieldCheck },
    { id: 'atm', label: 'ATMs & Cash', icon: CreditCard },
    { id: 'gas_station', label: 'Petrol Pumps', icon: Fuel },
    { id: 'shopping_mall', label: 'Shopping Centres', icon: ShoppingBag },
    { id: 'activity', label: 'Activities & Tours', icon: Activity },
  ];

  useEffect(() => {
    if (currentLocation) {
      fetchPlaces();
    } else {
      setPlaces([]);
      setProvider('unavailable');
    }
  }, [currentLocation, selectedCategory, minRating, distanceRadius, openNowOnly]);

  const fetchPlaces = async () => {
    if (!currentLocation) {
      addToast({
        type: 'warning',
        title: 'Location required',
        message: 'Allow device location to search nearby places.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const data = await api.searchNearby({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        category: selectedCategory,
        radius_meters: distanceRadius,
        min_rating: minRating,
        open_now: openNowOnly,
        keyword: searchKeyword || undefined,
      });

      setPlaces(data.places || []);
      setProvider(data.provider || 'unavailable');
    } catch (e) {
      setPlaces([]);
      setProvider('unavailable');
      const apiMessage = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
      addToast({
        type: 'error',
        title: 'Discovery unavailable',
        message: typeof apiMessage === 'string'
          ? apiMessage
          : 'The nearby places provider could not be reached. Please retry later.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const requestDeviceLocation = () => {
    if (!navigator.geolocation) {
      addToast({
        type: 'error',
        title: 'Location unavailable',
        message: 'This browser does not support device geolocation.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCurrentLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationPermissionGranted(true);
        addToast({
          type: 'success',
          title: 'Location updated',
          message: 'Nearby search will use your device coordinates.',
        });
      },
      () => {
        setLocationPermissionGranted(false);
        addToast({
          type: 'warning',
          title: 'Location permission not granted',
          message: 'Allow location access in your browser to search nearby places.',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSavePlace = async (place: PlaceItem) => {
    try {
      if (!place.id) {
        addToast({
          type: 'warning',
          title: 'Cannot save this place',
          message: 'The provider did not return a place identifier.',
        });
        return;
      }

      if (savedPlaceIds.includes(place.id)) {
        addToast({
          type: 'info',
          title: 'Already Saved',
          message: `${place.name} is in your saved places library.`,
        });
        return;
      }

      await api.savePlace({
        id: place.id,
        name: place.name,
        address: place.address,
        category: place.category,
        rating: place.rating,
        latitude: place.latitude,
        longitude: place.longitude,
      });

      setSavedPlaceIds((prev) => [...prev, place.id!]);
      addToast({
        type: 'success',
        title: 'Place Bookmarked',
        message: `${place.name} saved to your personal library.`,
      });
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Bookmark Failed',
        message: 'Please try again.',
      });
    }
  };

  const mapMarkers: MarkerPoint[] = places
    .filter((p) =>
      typeof p.latitude === 'number' &&
      Number.isFinite(p.latitude) &&
      typeof p.longitude === 'number' &&
      Number.isFinite(p.longitude)
    )
    .map((p, index) => ({
      id: p.id || `${p.name}-${index}`,
      title: p.name,
      latitude: p.latitude as number,
      longitude: p.longitude as number,
      address: p.address || undefined,
      rating: p.rating ?? undefined,
      isVegetarian: p.is_vegetarian ?? undefined,
    }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-brand-teal text-xs font-bold">
          <MapPin className="w-3.5 h-3.5" />
          <span>Nearby Discovery & Local Services</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
          Explore Nearby Points of Interest
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
          Search nearby places and local services using your device location and available provider data.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border">
        <div className="space-y-1">
          <p className="text-sm font-bold text-brand-text dark:text-dark-text">
            {currentLocation ? 'Device location available' : 'Device location required'}
          </p>
          <p className="text-xs text-brand-muted dark:text-dark-muted">
            {currentLocation
              ? currentLocationAddress || 'Finding your current address…'
              : 'No default city is used. Allow location access to begin searching.'}
          </p>
        </div>
        <button
          type="button"
          onClick={requestDeviceLocation}
          className="px-4 py-2.5 min-h-[42px] rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-blue-700"
        >
          {currentLocation ? 'Refresh Device Location' : 'Use Device Location'}
        </button>
      </div>

      {/* Category Horizontal Scrolling Bar */}
      <div className="overflow-x-auto pb-1 flex gap-2 no-scrollbar">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer border ${
                isSelected
                  ? 'bg-brand-blue text-white border-brand-blue'
                  : 'bg-brand-surface dark:bg-dark-card border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text hover:border-brand-blue'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filters & Search Toolbar */}
      <div className="p-4 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative w-full lg:flex-1 lg:max-w-md flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search nearby places"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchPlaces()}
              placeholder="Search by landmark name, street, or keyword..."
              className="w-full pl-10 pr-3.5 py-2 min-h-[40px] text-xs tm-input"
            />
          </div>
          <button
            type="button"
            onClick={fetchPlaces}
            disabled={isLoading}
            aria-label="Run search"
            className="px-3.5 py-2 min-h-[40px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Search
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <label htmlFor="poi-rating-select" className="font-semibold text-brand-muted dark:text-dark-muted">Rating:</label>
            <select
              id="poi-rating-select"
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="px-2.5 py-1.5 min-h-[38px] text-xs font-bold tm-input cursor-pointer"
            >
              <option value="0">All Ratings</option>
              <option value="4.0">★ 4.0 & above</option>
              <option value="4.5">★ 4.5 & above</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="poi-radius-select" className="font-semibold text-brand-muted dark:text-dark-muted">Radius:</label>
            <select
              id="poi-radius-select"
              value={distanceRadius}
              onChange={(e) => setDistanceRadius(Number(e.target.value))}
              className="px-2.5 py-1.5 min-h-[38px] text-xs font-bold tm-input cursor-pointer"
            >
              <option value="1000">1 km</option>
              <option value="5000">5 km</option>
              <option value="10000">10 km</option>
              <option value="20000">20 km</option>
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none min-h-[38px]">
            <input
              type="checkbox"
              checked={openNowOnly}
              onChange={(e) => setOpenNowOnly(e.target.checked)}
              className="rounded accent-brand-blue w-4 h-4 cursor-pointer"
            />
            <span className="font-bold text-brand-text dark:text-dark-text">Open Now</span>
          </label>
        </div>
      </div>

      {/* Interactive Map */}
      {currentLocation ? (
        <MapViewer
          center={currentLocation}
          markers={mapMarkers}
          zoom={13}
          height="340px"
          selectedMarkerId={selectedPlaceId}
          onMarkerClick={(m) => setSelectedPlaceId(String(m.id))}
        />
      ) : (
        <div className="p-8 rounded-2xl bg-brand-surface dark:bg-dark-card border border-dashed border-brand-border dark:border-dark-border text-center">
          <MapPin className="w-8 h-8 mx-auto mb-2 text-brand-muted dark:text-dark-muted" />
          <p className="text-sm font-semibold text-brand-text dark:text-dark-text">
            Enable device location to view the nearby map.
          </p>
        </div>
      )}

      {/* Places Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
            <span>Search Results ({places.length})</span>
            {isLoading && <RefreshCw className="w-4 h-4 animate-spin text-brand-blue" />}
          </h2>
          <span className="text-xs text-brand-muted dark:text-dark-muted">
            Provider: {provider === 'google_places_api' ? 'Google Places' : 'Unavailable'}
          </span>
        </div>

        {isLoading && places.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-72 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border animate-pulse" />
            ))}
          </div>
        ) : places.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {places.map((place, index) => {
              const markerId = place.id || `${place.name}-${index}`;
              const isSaved = Boolean(place.id && savedPlaceIds.includes(place.id));
              const isSelected = selectedPlaceId === markerId;

              return (
                <div
                  key={markerId}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedPlaceId(markerId)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedPlaceId(markerId);
                    }
                  }}
                  className={`rounded-2xl overflow-hidden bg-brand-surface dark:bg-dark-card border transition-colors flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'border-brand-blue ring-2 ring-brand-blue/25'
                      : 'border-brand-border dark:border-dark-border hover:border-brand-blue/50'
                  }`}
                >
                  <div className="relative h-44 w-full bg-brand-bg dark:bg-dark-subtle overflow-hidden">
                    {place.photos?.[0] ? (
                      <img
                        src={place.photos[0]}
                        alt={place.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-brand-muted dark:text-dark-muted">
                        <MapPin className="w-10 h-10" />
                      </div>
                    )}

                    {place.is_vegetarian && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600 text-white flex items-center gap-1">
                        <Leaf className="w-3 h-3" />
                        <span>Pure Veg</span>
                      </span>
                    )}

                    <button
                      type="button"
                      aria-label={isSaved ? `Bookmarked ${place.name}` : `Save ${place.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSavePlace(place);
                      }}
                      className={`absolute top-3 right-3 p-2 min-w-[36px] min-h-[36px] rounded-xl border transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-brand-blue text-white border-brand-blue'
                          : 'bg-brand-surface/90 dark:bg-dark-card/90 text-brand-text dark:text-dark-text border-brand-border dark:border-dark-border hover:bg-brand-surface'
                      }`}
                      title={isSaved ? 'Bookmarked' : 'Save Place'}
                    >
                      {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-brand-teal">
                          {place.category.replace(/_/g, ' ')}
                        </span>
                        {place.rating != null && (
                          <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>{place.rating.toFixed(1)}</span>
                            {place.user_ratings_total != null && (
                              <span className="text-[11px] text-brand-muted dark:text-dark-muted font-normal">
                                ({place.user_ratings_total})
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <h3 className="font-bold text-base text-brand-text dark:text-dark-text">
                        {place.name}
                      </h3>
                      <p className="text-xs text-brand-muted dark:text-dark-muted leading-snug">
                        {place.address || 'Address not provided by the places provider.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-brand-border dark:border-dark-border flex items-center justify-between text-xs">
                      <span className="font-semibold text-brand-text dark:text-dark-text">
                        {place.distance_km != null
                          ? `~${place.distance_km.toFixed(1)} km straight-line`
                          : 'Distance unavailable'}
                      </span>
                      <span className={`font-bold ${
                        place.is_open === true
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-brand-muted dark:text-dark-muted'
                      }`}>
                        {place.is_open === true
                          ? 'Open Now'
                          : place.is_open === false
                            ? 'Closed'
                            : 'Hours unavailable'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-10 rounded-2xl bg-brand-surface dark:bg-dark-card border border-dashed border-brand-border dark:border-dark-border text-center space-y-2">
            <MapPin className="w-8 h-8 text-brand-muted dark:text-dark-muted mx-auto" />
            <h3 className="font-bold text-sm text-brand-text dark:text-dark-text">No Matching Places Found</h3>
            <p className="text-xs text-brand-muted dark:text-dark-muted">
              {currentLocation
                ? provider === 'unavailable'
                  ? 'The places provider is unavailable or not configured. Please try again later.'
                  : 'No matching places were returned by Google Places. Try changing your filters.'
                : 'Allow device location to search for places near you.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
