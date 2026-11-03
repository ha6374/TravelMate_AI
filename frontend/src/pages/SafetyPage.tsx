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
  Trash2,
  AlertTriangle,
  Clock,
  Compass,
  CheckCircle2
} from 'lucide-react';
import { api } from '../services/api';
import { SafetyHubData } from '../types';
import { useUIStore } from '../store/uiStore';
import { MapViewer, MarkerPoint } from '../components/common/MapViewer';

export const SafetyPage: React.FC = () => {
  const { currentLocation, openSOSModal, addToast } = useUIStore();
  const [safetyData, setSafetyData] = useState<SafetyHubData | null>(null);
  const [contacts, setContacts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // New Contact Form
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactRelation, setNewContactRelation] = useState('Parent');

  useEffect(() => {
    fetchSafetyHub();
    fetchContacts();
  }, []);

  const fetchSafetyHub = async () => {
    setIsLoading(true);
    try {
      const lat = currentLocation?.latitude || 28.6139;
      const lng = currentLocation?.longitude || 77.2090;
      const data = await api.getSafetyHub(lat, lng);
      setSafetyData(data);
    } catch (e) {
      console.warn('Could not fetch safety hub data', e);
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
        message: `${newContactName} registered for instant SOS notifications.`,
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

  const handleShareLiveLocation = async () => {
    const lat = currentLocation?.latitude || 28.6139;
    const lng = currentLocation?.longitude || 77.2090;
    try {
      const res = await api.shareLocation(lat, lng);
      if (res.whatsapp_url) {
        window.open(res.whatsapp_url, '_blank');
      }
    } catch (e) {
      window.open(`https://api.whatsapp.com/send?text=Live%20Travel%20Location:%20https://maps.google.com/?q=${lat},${lng}`, '_blank');
    }
  };

  // Convert emergency facilities to map markers
  const emergencyMarkers: MarkerPoint[] = [
    ...(safetyData?.hospitals?.map((h) => ({
      id: h.id,
      title: h.name,
      latitude: h.latitude,
      longitude: h.longitude,
      address: h.address,
      category: 'hospital',
    })) || []),
    ...(safetyData?.police_stations?.map((p) => ({
      id: p.id,
      title: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      address: p.address,
      category: 'police',
    })) || []),
  ];

  const mapCenter = currentLocation || { latitude: 28.6139, longitude: 77.2090 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 text-xs font-bold mb-2">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Module 8 — Real-Time Safety & SOS Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
            Traveler Safety, SOS & Emergency Services
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            One-touch 112 dispatch, verified 24x7 hospitals & police, live location sharing, and emergency contacts.
          </p>
        </div>

        {/* Big Red SOS Button */}
        <button
          onClick={openSOSModal}
          className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-extrabold text-sm shadow-xl shadow-red-600/35 active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <ShieldAlert className="w-5 h-5 animate-pulse" />
          <span>TRIGGER SOS EMERGENCY</span>
        </button>
      </div>

      {/* Safety Score & Advisory Hero Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-navy-900 via-slate-900 to-navy-900 text-white shadow-xl border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider font-extrabold text-teal-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Location Safety Assessment</span>
            </span>
            <h2 className="text-2xl font-extrabold">Zone Safety Index: 92 / 100 (Safe)</h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              {safetyData?.safety_advisory}
            </p>
          </div>

          <button
            onClick={handleShareLiveLocation}
            className="self-start sm:self-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/25 active:scale-95 transition-all flex items-center gap-2"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Location on WhatsApp</span>
          </button>
        </div>

        {/* Emergency AI Guidance */}
        {safetyData?.emergency_ai_guidance && (
          <div className="pt-4 border-t border-slate-800 flex items-start gap-3 text-xs text-slate-300">
            <Sparkles className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Emergency AI Guidance:</strong> {safetyData.emergency_ai_guidance}
            </p>
          </div>
        )}
      </div>

      {/* Emergency Helplines Grid (Feature 78) */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-navy-900 dark:text-white flex items-center gap-2">
          <PhoneCall className="w-4 h-4 text-red-600" />
          <span>National Emergency Helplines (24x7 India)</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {safetyData?.helplines?.map((h) => (
            <a
              key={h.number}
              href={`tel:${h.number}`}
              className="p-4 rounded-2xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-red-500 transition-colors flex flex-col justify-between space-y-2 text-center"
            >
              <span className="text-[10px] text-slate-400 font-bold uppercase truncate">
                {h.name}
              </span>
              <span className="text-xl font-extrabold text-red-600 dark:text-red-400">
                {h.number}
              </span>
              <span className="text-[10px] text-slate-500 leading-tight">
                {h.description}
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* Interactive Emergency Infrastructure Map (Features 75-76) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Nearby 24x7 Hospitals & Police Stations on Map</span>
          </h3>
          <span className="text-slate-500">
            {emergencyMarkers.length} Emergency facilities plotted
          </span>
        </div>
        <MapViewer
          center={mapCenter}
          markers={emergencyMarkers}
          zoom={14}
          height="320px"
        />
      </div>

      {/* Grid: Hospitals/Police Directory (Left) & Contacts Manager (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Hospitals & Police Lists */}
        <div className="lg:col-span-7 space-y-6">
          {/* Hospitals */}
          <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <HeartPulse className="w-5 h-5" />
              <h4 className="font-extrabold text-base text-navy-900 dark:text-white">
                Nearby 24x7 Emergency Hospitals
              </h4>
            </div>

            <div className="space-y-3">
              {safetyData?.hospitals?.map((h) => (
                <div
                  key={h.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-0.5">
                    <h5 className="font-bold text-navy-900 dark:text-white">{h.name}</h5>
                    <p className="text-[11px] text-slate-500">{h.address}</p>
                    <span className="text-[10px] text-teal-600 font-semibold block">
                      {h.distance_km} km away • 24x7 Trauma Care
                    </span>
                  </div>
                  <a
                    href={`tel:${h.phone}`}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold flex items-center gap-1.5 shrink-0 hover:bg-rose-700 transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Police Stations */}
          <div className="p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
              <ShieldCheck className="w-5 h-5" />
              <h4 className="font-extrabold text-base text-navy-900 dark:text-white">
                Nearby Police Stations & Tourist Desks
              </h4>
            </div>

            <div className="space-y-3">
              {safetyData?.police_stations?.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-0.5">
                    <h5 className="font-bold text-navy-900 dark:text-white">{p.name}</h5>
                    <p className="text-[11px] text-slate-500">{p.address}</p>
                    <span className="text-[10px] text-blue-600 font-semibold block">
                      {p.distance_km} km away • Active Patrol
                    </span>
                  </div>
                  <a
                    href={`tel:${p.phone}`}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold flex items-center gap-1.5 shrink-0 hover:bg-blue-700 transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Emergency Contacts Manager (Feature 77) */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-base text-navy-900 dark:text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-teal-600" />
              <span>Emergency Guardians ({contacts.length})</span>
            </h4>
          </div>

          <form onSubmit={handleAddContact} className="space-y-3">
            <input
              type="text"
              required
              value={newContactName}
              onChange={(e) => setNewContactName(e.target.value)}
              placeholder="Guardian Name"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
            />
            <input
              type="tel"
              required
              value={newContactPhone}
              onChange={(e) => setNewContactPhone(e.target.value)}
              placeholder="Phone Number (+91...)"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none"
            />
            <select
              value={newContactRelation}
              onChange={(e) => setNewContactRelation(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="Parent">Parent</option>
              <option value="Spouse">Spouse / Partner</option>
              <option value="Sibling">Sibling</option>
              <option value="Friend">Friend / Colleague</option>
            </select>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow transition-all"
            >
              Add Emergency Contact
            </button>
          </form>

          {/* List */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {contacts.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <h6 className="font-bold text-navy-900 dark:text-white">
                    {c.name} {c.is_primary && <span className="text-[10px] text-teal-600 font-extrabold">(Primary)</span>}
                  </h6>
                  <p className="text-[11px] text-slate-500">{c.relationship || c.relation} • {c.phone_number}</p>
                </div>
                <button
                  onClick={() => handleDeleteContact(c.id)}
                  className="text-slate-400 hover:text-red-500 p-1"
                  title="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
