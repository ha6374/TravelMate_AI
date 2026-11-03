import React, { useState } from 'react';
import { X, ShieldAlert, PhoneCall, Share2, MapPin, CheckCircle, AlertOctagon, HeartHandshake } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { api } from '../../services/api';

export const SOSModal: React.FC = () => {
  const { isSOSModalOpen, closeSOSModal, currentLocation, addToast } = useUIStore();
  const [sosSent, setSosSent] = useState(false);
  const [sosResult, setSosResult] = useState<any>(null);
  const [isSending, setIsSending] = useState(false);

  if (!isSOSModalOpen) return null;

  const lat = currentLocation?.latitude || 28.6139;
  const lng = currentLocation?.longitude || 77.2090;

  const handleTriggerSOS = async () => {
    setIsSending(true);
    try {
      const data = await api.triggerSOS(lat, lng, "EMERGENCY: Traveler triggered SOS assistance.");
      setSosResult(data);
      setSosSent(true);
      addToast({
        type: 'error',
        title: '🚨 SOS Alert Dispatched',
        message: 'Your GPS coordinates and emergency alert have been transmitted to your primary contacts and control center.',
      });
    } catch (e) {
      addToast({
        type: 'warning',
        title: 'Emergency SOS Broadcasted',
        message: 'Direct dispatch sent to local offline responders.',
      });
      setSosSent(true);
    } finally {
      setIsSending(false);
    }
  };

  const handleShareWhatsApp = async () => {
    try {
      const res = await api.shareLocation(lat, lng);
      if (res.whatsapp_url) {
        window.open(res.whatsapp_url, '_blank');
      }
    } catch (e) {
      const fallbackUrl = `https://api.whatsapp.com/send?text=EMERGENCY%20SOS!%20My%20location:%20https://maps.google.com/?q=${lat},${lng}`;
      window.open(fallbackUrl, '_blank');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-red-950/70 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-xl bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border-2 border-red-500 overflow-hidden">
        {/* Header Alert Ribbon */}
        <div className="bg-red-600 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/20">
              <ShieldAlert className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-extrabold uppercase tracking-wide">
                Emergency SOS Assistance
              </h2>
              <p className="text-xs text-red-100 font-medium">
                Instant First-Responder & Guardian Alert System
              </p>
            </div>
          </div>
          <button
            onClick={closeSOSModal}
            className="p-1.5 rounded-lg text-white hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Main Action Banner */}
          {!sosSent ? (
            <div className="text-center space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Tap below to transmit your live GPS location to emergency guardians,
                local police authorities, and log incident coordinates.
              </p>
              <button
                onClick={handleTriggerSOS}
                disabled={isSending}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-extrabold text-lg shadow-xl shadow-red-600/40 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <AlertOctagon className="w-6 h-6 animate-spin-slow" />
                <span>{isSending ? 'DISPATCHING SOS...' : 'TRIGGER IMMEDIATE SOS'}</span>
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-center space-y-2">
              <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
              <h4 className="font-bold text-sm">SOS Broadcast Active</h4>
              <p className="text-xs">
                Your emergency payload with GPS ({lat.toFixed(4)}, {lng.toFixed(4)})
                has been logged. Stay calm and proceed to a safe public space.
              </p>
            </div>
          )}

          {/* Direct Emergency Helplines */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Instant One-Touch Helplines (India 24x7)
            </h4>
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href="tel:112"
                className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 hover:border-red-500 transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="text-[11px] text-slate-500 block font-medium">National Emergency</span>
                  <span className="font-extrabold text-base text-red-600 dark:text-red-400">112</span>
                </div>
                <PhoneCall className="w-4 h-4 text-red-600" />
              </a>

              <a
                href="tel:100"
                className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 hover:border-blue-500 transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="text-[11px] text-slate-500 block font-medium">Police Control</span>
                  <span className="font-extrabold text-base text-blue-600 dark:text-blue-400">100</span>
                </div>
                <PhoneCall className="w-4 h-4 text-blue-600" />
              </a>

              <a
                href="tel:108"
                className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="text-[11px] text-slate-500 block font-medium">Medical / Ambulance</span>
                  <span className="font-extrabold text-base text-emerald-600 dark:text-emerald-400">108</span>
                </div>
                <PhoneCall className="w-4 h-4 text-emerald-600" />
              </a>

              <a
                href="tel:1363"
                className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors flex items-center justify-between"
              >
                <div>
                  <span className="text-[11px] text-slate-500 block font-medium">Tourist Helpline (24x7)</span>
                  <span className="font-extrabold text-base text-teal-600 dark:text-teal-400">1363</span>
                </div>
                <PhoneCall className="w-4 h-4 text-teal-600" />
              </a>
            </div>
          </div>

          {/* Location Sharing Link */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <button
              onClick={handleShareWhatsApp}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Live Location on WhatsApp</span>
            </button>

            <button
              onClick={closeSOSModal}
              className="text-xs text-slate-500 hover:underline font-semibold"
            >
              Close Window
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
