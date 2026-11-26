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
  const { currentLocation, addToast } = useUIStore();
  const [selectedCategory, setSelectedCategory] = useState('veg_restaurant');
  const [minRating, setMinRating] = useState<number>(4.0);
  const [distanceRadius, setDistanceRadius] = useState<number>(5000);
  const [openNowOnly, setOpenNowOnly] = useState<boolean>(false);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [savedPlaceIds, setSavedPlaceIds] = useState<string[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);

  const categories = [
    { id: 'veg_restaurant', label: 'Pure Veg Food', icon: Leaf },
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
    fetchPlaces();
  }, [selectedCategory, minRating, distanceRadius, openNowOnly]);

  const fetchPlaces = async () => {
    setIsLoading(true);
    try {
      const lat = currentLocation?.latitude || 26.9124;
      const lng = currentLocation?.longitude || 75.7873;

      const data = await api.searchNearby({
        latitude: lat,
        longitude: lng,
        category: selectedCategory,
        radius_meters: distanceRadius,
        min_rating: minRating,
        open_now: openNowOnly,
        keyword: searchKeyword || undefined,
      });

      setPlaces(data.places || []);
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Discovery Notice',
        message: 'Could not fetch POIs. Please retry.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePlace = async (place: PlaceItem) => {
    try {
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

      setSavedPlaceIds((prev) => [...prev, place.id]);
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

  const mapMarkers: MarkerPoint[] = places.map((p) => ({
    id: p.id,
    title: p.name,
    latitude: p.latitude,
    longitude: p.longitude,
    address: p.address,
    rating: p.rating,
    isVegetarian: p.is_vegetarian,
  }));

  const centerCoords = currentLocation || { latitude: 26.9124, longitude: 75.7873 };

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
          Vegetarian dining, 24x7 hospitals, police desks, ATMs, and multi-factor filters.
        </p>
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
      <MapViewer
        center={centerCoords}
        markers={mapMarkers}
        zoom={13}
        height="340px"
        selectedMarkerId={selectedPlaceId}
        onMarkerClick={(m) => setSelectedPlaceId(String(m.id))}
      />

      {/* Places Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
            <span>Verified Results ({places.length})</span>
            {isLoading && <RefreshCw className="w-4 h-4 animate-spin text-brand-blue" />}
          </h2>
          <span className="text-xs text-brand-muted dark:text-dark-muted">
            Provider: Google Places & Curated Dataset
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
            {places.map((place) => {
              const isSaved = savedPlaceIds.includes(place.id);
              const isSelected = selectedPlaceId === place.id;

              return (
                <div
                  key={place.id}
                  onClick={() => setSelectedPlaceId(place.id)}
                  className={`rounded-2xl overflow-hidden bg-brand-surface dark:bg-dark-card border transition-colors flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'border-brand-blue ring-2 ring-brand-blue/25'
                      : 'border-brand-border dark:border-dark-border hover:border-brand-blue/50'
                  }`}
                >
                  <div className="relative h-44 w-full bg-brand-bg dark:bg-dark-subtle overflow-hidden">
                    <img
                      src={place.photos?.[0] || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80'}
                      alt={place.name}
                      className="w-full h-full object-cover"
                    />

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
                        <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span>{place.rating}</span>
                          <span className="text-[11px] text-brand-muted dark:text-dark-muted font-normal">
                            ({place.user_ratings_total})
                          </span>
                        </div>
                      </div>

                      <h3 className="font-bold text-base text-brand-text dark:text-dark-text">
                        {place.name}
                      </h3>
                      <p className="text-xs text-brand-muted dark:text-dark-muted leading-snug">
                        {place.address}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-brand-border dark:border-dark-border flex items-center justify-between text-xs">
                      <span className="font-semibold text-brand-text dark:text-dark-text">
                        {place.distance_km} km away
                      </span>
                      <span className={`font-bold ${place.is_open ? 'text-emerald-600 dark:text-emerald-400' : 'text-brand-muted dark:text-dark-muted'}`}>
                        {place.is_open ? 'Open Now' : 'Closed'}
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
              Try expanding the radius or lowering the minimum rating filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
