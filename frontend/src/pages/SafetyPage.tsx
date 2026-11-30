import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  PhoneCall,
  Share2,
  MapPin,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Trash2
} from 'lucide-react';
import { api } from '../services/api';
import { SafetyHubData } from '../types';
import { useUIStore } from '../store/uiStore';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';

export const SafetyPage: React.FC = () => {
  const { currentLocation, setCurrentLocation, setLocationPermissionGranted, openSOSModal, addToast } = useUIStore();
  const [safetyData, setSafetyData] = useState<SafetyHubData | null>(null);
  const [contacts, setContacts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEmergencyId, setSelectedEmergencyId] = useState<string | number | null>(null);

  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactRelation, setNewContactRelation] = useState('Parent');

  useEffect(() => {
    if (currentLocation) {
      fetchSafetyHub();
    } else {
      setSafetyData(null);
    }
    fetchContacts();
  }, [currentLocation?.latitude, currentLocation?.longitude]);

  const fetchSafetyHub = async () => {
    if (!currentLocation) {
      setSafetyData(null);
      return;
    }
    setIsLoading(true);
    try {
      const lat = currentLocation.latitude;
      const lng = currentLocation.longitude;
      const data = await api.getSafetyHub(lat, lng);
      setSafetyData(data);
    } catch (e) {
      console.warn('Could not fetch safety hub data', e);
      const apiMessage = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
      addToast({
        type: 'error',
        title: 'Safety services unavailable',
        message: typeof apiMessage === 'string'
          ? apiMessage
          : 'Nearby emergency facilities could not be loaded. Please retry later.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchContacts = async () => {
    try {
      const list = await api.getEmergencyContacts();
      setContacts(list);
    } catch (e) {
      console.warn('Could not fetch contacts', e);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName || !newContactPhone) return;

    try {
      const added = await api.addEmergencyContact({
        name: newContactName,
        relationship: newContactRelation,
        phone_number: newContactPhone,
        is_primary: contacts.length === 0,
      });

      setContacts((prev) => [...prev, added]);
      setNewContactName('');
      setNewContactPhone('');
      addToast({
        type: 'success',
        title: 'Emergency Contact Added',
        message: `${newContactName} saved as an emergency contact. Automated notifications are not configured.`,
      });
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Failed to Add',
        message: 'Please try again.',
      });
    }
  };

  const handleDeleteContact = async (id: number) => {
    try {
      await api.deleteEmergencyContact(id);
      setContacts((prev) => prev.filter((c) => c.id !== id));
      addToast({
        type: 'info',
        title: 'Contact Removed',
        message: 'Emergency contact removed.',
      });
    } catch (e) {
      console.warn('Delete contact error', e);
    }
  };

  const handleShareLocation = async () => {
    if (!currentLocation) {
      addToast({
        type: 'warning',
        title: 'Location unavailable',
        message: 'Enable location access before sharing your coordinates.',
      });
      return;
    }
    const lat = currentLocation.latitude;
    const lng = currentLocation.longitude;
    try {
      const res = await api.shareLocation(lat, lng);
      if (res.whatsapp_url) {
        window.open(res.whatsapp_url, '_blank');
      }
    } catch (e) {
      addToast({
        type: 'error',
        title: 'Could not prepare location link',
        message: 'Please try again.',
      });
    }
  };

  const emergencyMarkers: MarkerPoint[] = [
    ...(safetyData?.hospitals?.map((h) => ({
      id: `hospital-${h.id}`,
      title: h.name,
      latitude: h.latitude,
      longitude: h.longitude,
      address: h.address ?? undefined,
      category: 'hospital',
    })) || []),
    ...(safetyData?.police_stations?.map((p) => ({
      id: `police-${p.id}`,
      title: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      address: p.address ?? undefined,
      category: 'police',
    })) || []),
  ];

  const mapCenter = currentLocation;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Emergency Information & Safety Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
            Traveler Safety, SOS & Emergency Services
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
            Emergency helpline information, nearby facility lookup, manual location sharing, and your saved emergency contacts.
          </p>
        </div>

        <button
          type="button"
          onClick={openSOSModal}
          className="self-start md:self-auto px-6 py-3 min-h-[46px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <ShieldAlert className="w-5 h-5" />
          <span>OPEN EMERGENCY ASSISTANCE</span>
        </button>
      </div>

      {/* Nearby Facility Provider Status and Advisory */}
      <div className="p-5 sm:p-8 rounded-2xl bg-brand-navy text-white border border-dark-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-xs uppercase tracking-wider font-extrabold text-brand-teal flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Nearby Facility Lookup</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              Nearby Facility Lookup: {isLoading ? 'Checking...' : safetyData?.status === 'provider_available' ? 'Provider available' : 'Unavailable'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {safetyData?.safety_advisory || 'Keep emergency contacts updated and verify local surroundings.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleShareLocation}
            className="self-start sm:self-auto px-5 py-2.5 min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Static Location on WhatsApp</span>
          </button>
        </div>

        {safetyData?.emergency_ai_guidance && (
          <div className="pt-4 border-t border-white/15 flex items-start gap-3 text-xs text-slate-200">
            <Sparkles className="w-4 h-4 text-brand-teal shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">
              <strong>Emergency AI Guidance:</strong> {safetyData.emergency_ai_guidance}
            </p>
          </div>
        )}
      </div>

      {/* Emergency Helplines Grid */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-brand-text dark:text-dark-text flex items-center gap-2">
          <PhoneCall className="w-4 h-4 text-red-600 dark:text-red-400" />
          <span>Emergency Helpline Information</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <a href="tel:112" className="p-4 rounded-2xl bg-brand-surface dark:bg-dark-card border border-red-300 dark:border-red-800 flex flex-col justify-between space-y-2 text-center min-h-[104px]">
            <span className="text-[11px] font-bold uppercase">National Emergency Number</span>
            <span className="text-xl font-extrabold text-red-600">112</span>
            <span className="text-[11px]">Call directly for urgent emergency assistance in India.</span>
          </a>
          {safetyData?.helplines?.filter((h) => h.number !== '112').map((h) => (
            <a
              key={h.number}
              href={`tel:${h.number}`}
              className="p-4 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border hover:border-red-500 transition-colors flex flex-col justify-between space-y-2 text-center min-h-[104px]"
            >
              <span className="text-[11px] text-brand-muted dark:text-dark-muted font-bold uppercase truncate">
                {h.name}
              </span>
              <span className="text-xl font-extrabold text-red-600 dark:text-red-400">
                {h.number}
              </span>
              <span className="text-[11px] text-brand-muted dark:text-dark-muted leading-tight">
                {h.description}
              </span>
            </a>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-brand-border dark:border-dark-border bg-brand-surface dark:bg-dark-card">
        <div className="text-sm text-brand-text dark:text-dark-text">
          <strong>Device location:</strong>{' '}
          {currentLocation
            ? `${currentLocation.latitude.toFixed(5)}, ${currentLocation.longitude.toFixed(5)}`
            : 'Not available. Nearby facilities are not loaded.'}
        </div>
        <button
          type="button"
          onClick={() => {
            if (!navigator.geolocation) {
              addToast({ type: 'error', title: 'Location unavailable', message: 'This browser does not support device geolocation.' });
              return;
            }
            navigator.geolocation.getCurrentPosition(
              (position) => {
                setCurrentLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
                setLocationPermissionGranted(true);
                addToast({ type: 'success', title: 'Location updated', message: 'Nearby facility lookup will use your device coordinates.' });
              },
              () => {
                setLocationPermissionGranted(false);
                addToast({ type: 'warning', title: 'Location permission not granted', message: 'Allow location access in your browser to load nearby facilities.' });
              },
              { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
            );
          }}
          className="px-4 py-2.5 min-h-[42px] rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-blue-700"
        >
          {currentLocation ? 'Refresh Device Location' : 'Use Device Location'}
        </button>
      </div>

      {/* Interactive Emergency Infrastructure Map */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <h3 className="font-bold text-brand-text dark:text-dark-text flex items-center gap-2">
            <MapPin className="w-4 h-4 text-brand-blue dark:text-blue-400" />
            <span>Nearby Hospitals & Police Stations</span>
          </h3>
          <span className="text-brand-muted dark:text-dark-muted">
            {emergencyMarkers.length} Emergency facilities plotted
          </span>
        </div>
        {mapCenter ? (
          <MapViewer
            center={mapCenter}
            markers={emergencyMarkers}
            zoom={14}
            height="320px"
            selectedMarkerId={selectedEmergencyId}
            onMarkerClick={(marker) => setSelectedEmergencyId(marker.id)}
          />
        ) : (
          <div className="p-6 rounded-xl border border-dashed border-brand-border dark:border-dark-border text-sm text-brand-muted dark:text-dark-muted">
            Enable device location to view nearby emergency facilities. No default location is being used.
          </div>
        )}
      </div>

      {/* Grid: Hospitals/Police Directory & Contacts Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Hospitals */}
          <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <HeartPulse className="w-5 h-5" />
              <h4 className="font-extrabold text-base text-brand-text dark:text-dark-text">
                Nearby Hospitals
              </h4>
            </div>

            {safetyData?.hospitals && safetyData.hospitals.length > 0 ? (
              <div className="space-y-3">
                {safetyData.hospitals.map((h) => (
                  <div
                    key={`hospital-${h.id}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedEmergencyId(`hospital-${h.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedEmergencyId(`hospital-${h.id}`);
                      }
                    }}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs cursor-pointer transition-colors ${
                      selectedEmergencyId === `hospital-${h.id}`
                        ? 'border-brand-blue ring-2 ring-brand-blue/25 bg-blue-50 dark:bg-blue-950/30'
                        : 'bg-brand-bg dark:bg-dark-subtle border-brand-border dark:border-dark-border hover:border-brand-blue/60'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <h5 className="font-bold text-brand-text dark:text-dark-text">{h.name}</h5>
                      <p className="text-[11px] text-brand-muted dark:text-dark-muted">{h.address}</p>
                      <span className="text-[11px] text-teal-700 dark:text-brand-teal font-semibold block">
                        {h.distance_km != null ? `~${h.distance_km} km (straight-line)` : 'Distance unavailable'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${h.latitude},${h.longitude}`)}&travelmode=driving`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="px-3 py-2 min-h-[38px] rounded-xl border border-brand-blue text-brand-blue dark:text-blue-400 font-bold hover:bg-blue-50 dark:hover:bg-blue-950/40"
                      >
                        Get Directions
                      </a>
                      {h.phone && (
                        <a
                          href={`tel:${h.phone}`}
                          onClick={(event) => event.stopPropagation()}
                          className="self-start sm:self-auto px-3.5 py-2 min-h-[38px] rounded-xl bg-red-600 text-white font-bold flex items-center gap-1.5 shrink-0 hover:bg-red-700 transition-colors"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Call</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-brand-muted dark:text-dark-muted">
                No nearby hospital records loaded yet.
              </p>
            )}
          </div>

          {/* Police Stations */}
          <div className="p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-4">
            <div className="flex items-center gap-2 text-brand-blue dark:text-blue-400">
              <ShieldCheck className="w-5 h-5" />
              <h4 className="font-extrabold text-base text-brand-text dark:text-dark-text">
                Nearby Police Stations
              </h4>
            </div>

            {safetyData?.police_stations && safetyData.police_stations.length > 0 ? (
              <div className="space-y-3">
                {safetyData.police_stations.map((p) => (
                  <div
                    key={`police-${p.id}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedEmergencyId(`police-${p.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedEmergencyId(`police-${p.id}`);
                      }
                    }}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs cursor-pointer transition-colors ${
                      selectedEmergencyId === `police-${p.id}`
                        ? 'border-brand-blue ring-2 ring-brand-blue/25 bg-blue-50 dark:bg-blue-950/30'
                        : 'bg-brand-bg dark:bg-dark-subtle border-brand-border dark:border-dark-border hover:border-brand-blue/60'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <h5 className="font-bold text-brand-text dark:text-dark-text">{p.name}</h5>
                      <p className="text-[11px] text-brand-muted dark:text-dark-muted">{p.address}</p>
                      <span className="text-[11px] text-brand-blue dark:text-blue-400 font-semibold block">
                        {p.distance_km != null ? `~${p.distance_km} km (straight-line)` : 'Distance unavailable'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${p.latitude},${p.longitude}`)}&travelmode=driving`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="px-3 py-2 min-h-[38px] rounded-xl border border-brand-blue text-brand-blue dark:text-blue-400 font-bold hover:bg-blue-50 dark:hover:bg-blue-950/40"
                      >
                        Get Directions
                      </a>
                      {p.phone && (
                        <a
                          href={`tel:${p.phone}`}
                          onClick={(event) => event.stopPropagation()}
                          className="self-start sm:self-auto px-3.5 py-2 min-h-[38px] rounded-xl bg-brand-blue text-white font-bold flex items-center gap-1.5 shrink-0 hover:bg-blue-700 transition-colors"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Call</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-brand-muted dark:text-dark-muted">
                No nearby police station records loaded yet.
              </p>
            )}
          </div>
        </div>

        {/* Emergency Contacts Manager */}
        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border space-y-5">
          <h4 className="font-bold text-base text-brand-text dark:text-dark-text flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-brand-teal" />
            <span>Emergency Contacts ({contacts.length})</span>
          </h4>

          <p className="text-xs text-amber-700 dark:text-amber-300">
            Saved contacts are stored in your account only. TravelMate AI does not automatically notify them during an emergency.
          </p>
          <form onSubmit={handleAddContact} className="space-y-3">
            <input
              type="text"
              aria-label="Guardian Name"
              required
              value={newContactName}
              onChange={(e) => setNewContactName(e.target.value)}
              placeholder="Guardian Name"
              className="w-full px-3.5 py-2.5 min-h-[40px] text-xs tm-input"
            />
            <input
              type="tel"
              aria-label="Guardian Phone Number"
              required
              value={newContactPhone}
              onChange={(e) => setNewContactPhone(e.target.value)}
              placeholder="Phone Number (+91...)"
              className="w-full px-3.5 py-2.5 min-h-[40px] text-xs tm-input"
            />
            <select
              aria-label="Guardian Relationship"
              value={newContactRelation}
              onChange={(e) => setNewContactRelation(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[40px] text-xs tm-input cursor-pointer"
            >
              <option value="Parent">Parent</option>
              <option value="Spouse">Spouse / Partner</option>
              <option value="Sibling">Sibling</option>
              <option value="Friend">Friend / Colleague</option>
            </select>
            <button
              type="submit"
              className="w-full py-2.5 min-h-[42px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Add Emergency Contact
            </button>
          </form>

          <div className="space-y-2 pt-3 border-t border-brand-border dark:border-dark-border">
            {contacts.length > 0 ? (
              contacts.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <h6 className="font-bold text-brand-text dark:text-dark-text truncate">
                      {c.name}{' '}
                      {c.is_primary && (
                        <span className="text-[10px] text-teal-700 dark:text-brand-teal font-extrabold">
                          (Primary)
                        </span>
                      )}
                    </h6>
                    <p className="text-[11px] text-brand-muted dark:text-dark-muted">
                      {c.relationship || c.relation} • {c.phone_number}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${c.name}`}
                    onClick={() => handleDeleteContact(c.id)}
                    className="text-brand-muted dark:text-dark-muted hover:text-red-600 p-2 rounded-lg cursor-pointer"
                    title="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-xs text-brand-muted dark:text-dark-muted text-center py-2">
                No emergency guardians added yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
