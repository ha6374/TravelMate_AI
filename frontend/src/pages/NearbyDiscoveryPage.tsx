import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Search,
  Filter,
  Star,
  Clock,
  Phone,
  Bookmark,
  BookmarkCheck,
  Compass,
  Sparkles,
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
        message: 'Could not fetch POIs. Using cached directory.',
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 text-xs font-bold mb-2">
          <MapPin className="w-3.5 h-3.5" />
          <span>Module 4 — Nearby Discovery & Local Services</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
          Explore Nearby Points of Interest
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Google Places integration with vegetarian dining, 24x7 hospitals, police desks, ATMs, and multi-factor filters.
        </p>
      </div>

      {/* Category Horizontal Scrolling Bar (Features 31-40) */}
      <div className="overflow-x-auto pb-2 flex gap-2 no-scrollbar">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold shrink-0 transition-all shadow-sm ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-blue-600/30'
                  : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filters & Search Toolbar (Features 41-45) */}
      <div className="p-4 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        {/* Search Keyword */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchPlaces()}
            placeholder="Search by landmark name, street, or keyword..."
            className="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {/* Min Rating */}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-500">Rating:</span>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-bold text-navy-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="0">All Ratings</option>
              <option value="4.0">★ 4.0 & above</option>
              <option value="4.5">★ 4.5 & above</option>
            </select>
          </div>

          {/* Distance */}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-500">Radius:</span>
            <select
              value={distanceRadius}
              onChange={(e) => setDistanceRadius(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-bold text-navy-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="1000">1 km</option>
              <option value="5000">5 km</option>
              <option value="10000">10 km</option>
              <option value="20000">20 km</option>
            </select>
          </div>

          {/* Open Now Toggle */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={openNowOnly}
              onChange={(e) => setOpenNowOnly(e.target.checked)}
              className="rounded accent-blue-600 w-4 h-4 cursor-pointer"
            />
            <span className="font-bold text-slate-700 dark:text-slate-300">Open Now</span>
          </label>
        </div>
      </div>

      {/* Split Layout: Map on Top, Cards Below */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Map (Module 2 & 4 Integration) */}
        <div className="lg:col-span-12 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md">
          <MapViewer
            center={centerCoords}
            markers={mapMarkers}
            zoom={13}
            height="360px"
            selectedMarkerId={selectedPlaceId}
            onMarkerClick={(m) => setSelectedPlaceId(String(m.id))}
          />
        </div>

        {/* Places Grid */}
        <div className="lg:col-span-12 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base text-navy-900 dark:text-white flex items-center gap-2">
              <span>Verified Results ({places.length})</span>
              {isLoading && <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />}
            </h3>
            <span className="text-xs text-slate-500">
              Provider: Google Places & Curated Dataset
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {places.map((place) => {
              const isSaved = savedPlaceIds.includes(place.id);
              const isSelected = selectedPlaceId === place.id;

              return (
                <div
                  key={place.id}
                  onClick={() => setSelectedPlaceId(place.id)}
                  className={`rounded-3xl overflow-hidden bg-white dark:bg-navy-900 border transition-all duration-200 shadow-sm flex flex-col justify-between ${
                    isSelected
                      ? 'border-blue-500 ring-2 ring-blue-500/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {/* Photo Banner */}
                  <div className="relative h-44 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <img
                      src={place.photos[0] || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80'}
                      alt={place.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />

                    {place.is_vegetarian && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white flex items-center gap-1 shadow">
                        <Leaf className="w-3 h-3" />
                        <span>Pure Vegetarian</span>
                      </span>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSavePlace(place);
                      }}
                      className={`absolute top-3 right-3 p-2 rounded-xl backdrop-blur shadow-md transition-colors ${
                        isSaved
                          ? 'bg-blue-600 text-white'
                          : 'bg-white/80 dark:bg-navy-900/80 text-slate-700 dark:text-slate-200 hover:bg-white'
                      }`}
                      title={isSaved ? 'Bookmarked' : 'Save Place'}
                    >
                      {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                          {place.category.replace('_', ' ')}
                        </span>
                        <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span>{place.rating}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({place.user_ratings_total})
                          </span>
                        </div>
                      </div>

                      <h4 className="font-bold text-base text-navy-900 dark:text-white">
                        {place.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                        {place.address}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-navy-900 dark:text-slate-300">
                        {place.distance_km} km away
                      </span>
                      <span className={`font-bold ${place.is_open ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {place.is_open ? 'Open Now' : 'Closed'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
