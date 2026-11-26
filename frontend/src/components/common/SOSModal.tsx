import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, PhoneCall, Share2, AlertOctagon, AlertTriangle, Copy } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { api } from '../../services/api';

export const SOSModal: React.FC = () => {
  const { isSOSModalOpen, closeSOSModal, currentLocation, addToast } = useUIStore();
  const [sosSent, setSosSent] = useState(false);
  const [sosResult, setSosResult] = useState<any>(null);
  const [sosError, setSosError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (!isSOSModalOpen) {
      setSosSent(false);
      setSosResult(null);
      setSosError(null);
      setIsSending(false);
    }
  }, [isSOSModalOpen]);

  if (!isSOSModalOpen) return null;

  const lat = currentLocation?.latitude || 28.6139;
  const lng = currentLocation?.longitude || 77.2090;

  const handleTriggerSOS = async () => {
    setIsSending(true);
    setSosError(null);
    try {
      const data = await api.triggerSOS(lat, lng, 'EMERGENCY: Traveler triggered SOS assistance.');
      setSosResult(data);
      setSosSent(true);

      const externalSent = Boolean(
        data?.sms_sent === true ||
          data?.email_sent === true ||
          data?.external_delivery_status === 'sent'
      );

      if (externalSent) {
        addToast({
          type: 'success',
          title: 'SOS Notification Sent',
          message: 'Emergency alert and GPS coordinates were transmitted to your registered contacts.',
        });
      } else {
        addToast({
          type: 'warning',
          title: 'SOS Recorded Locally — External SMS/Email Unavailable',
          message:
            'Your GPS payload was logged, but automated SMS/email dispatch is not configured. Please dial 112 or share on WhatsApp.',
        });
      }
    } catch (e: any) {
      const status = e?.response?.status;
      const errMsg =
        status === 401
          ? 'Sign in required to log SOS with your saved emergency contacts. No alert was sent — please dial 112 directly or share on WhatsApp below.'
          : e?.response?.data?.detail ||
            'Could not reach the SOS backend service. No emergency alert was sent — please dial 112 directly or share via WhatsApp.';
      setSosSent(false);
      setSosResult(null);
      setSosError(errMsg);
      addToast({
        type: 'error',
        title: 'SOS Delivery Failed',
        message: errMsg,
      });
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

  const handleCopyPayload = async () => {
    if (!sosResult?.sms_payload) return;
    try {
      await navigator.clipboard.writeText(sosResult.sms_payload);
      addToast({
        type: 'info',
        title: 'SOS Message Copied',
        message: 'Paste into SMS or messaging app to send immediately.',
      });
    } catch {
      // Clipboard API unavailable
    }
  };

  const externalDelivered = Boolean(
    sosResult?.sms_sent === true ||
      sosResult?.email_sent === true ||
      sosResult?.external_delivery_status === 'sent'
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-brand-navy/70 backdrop-blur-xs animate-fade-in"
    >
      <div className="relative w-full max-w-xl bg-brand-surface dark:bg-dark-card rounded-2xl shadow-xl border-2 border-red-600 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header Alert Ribbon */}
        <div className="bg-red-600 text-white px-4 sm:px-6 py-4 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-white/15 shrink-0">
              <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <h2 id="sos-modal-title" className="text-sm sm:text-base font-extrabold uppercase tracking-wide truncate">
                Emergency SOS Assistance
              </h2>
              <p className="text-xs text-red-100 font-medium truncate">
                Instant First-Responder & Guardian Alert System
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeSOSModal}
            aria-label="Close SOS modal"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-white hover:bg-white/20 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
          {sosError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 text-xs space-y-1.5"
            >
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>SOS Backend Request Failed</span>
              </div>
              <p>{sosError}</p>
            </div>
          )}

          {/* Main Action Banner */}
          {!sosSent ? (
            <div className="text-center space-y-4">
              <p className="text-sm text-brand-muted dark:text-dark-muted">
                Tap below to prepare your live GPS SOS payload for registered emergency guardians
                and log incident coordinates.
              </p>
              <button
                type="button"
                onClick={handleTriggerSOS}
                disabled={isSending}
                className="w-full py-4 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <AlertOctagon className="w-5 h-5 shrink-0" />
                <span>{isSending ? 'PREPARING SOS...' : 'TRIGGER IMMEDIATE SOS'}</span>
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100 space-y-3 text-left">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-sm">
                    {externalDelivered
                      ? 'SOS Notification Dispatched'
                      : 'SOS Logged Locally (External SMS/Email Delivery Unavailable)'}
                  </h4>
                  <p className="text-xs leading-relaxed">
                    {externalDelivered
                      ? `Your GPS (${lat.toFixed(4)}, ${lng.toFixed(4)}) was sent to ${sosResult?.notified_contacts_count ?? 0} contact(s).`
                      : `Your GPS (${lat.toFixed(4)}, ${lng.toFixed(4)}) and SOS payload were recorded by the backend (${sosResult?.notified_contacts_count ?? 0} registered contact(s) listed), but automated external SMS/email/police dispatch is not configured. Please dial 112 directly or share via WhatsApp below.`}
                  </p>
                </div>
              </div>

              {sosResult?.sms_payload && (
                <div className="p-2.5 rounded-xl bg-brand-surface dark:bg-dark-bg border border-amber-200 dark:border-amber-800 text-[11px] text-brand-text dark:text-dark-text flex items-center justify-between gap-2">
                  <span className="font-mono break-all">{sosResult.sms_payload}</span>
                  <button
                    type="button"
                    onClick={handleCopyPayload}
                    aria-label="Copy SOS message"
                    className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900 text-amber-900 dark:text-amber-100 shrink-0 cursor-pointer"
                    title="Copy SOS message"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Direct Emergency Helplines */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-muted dark:text-dark-muted">
              Instant One-Touch Helplines (India 24x7)
            </h4>
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-2.5">
              <a
                href="tel:112"
                className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:border-red-500 transition-colors flex items-center justify-between min-h-[56px]"
              >
                <div>
                  <span className="text-[11px] text-brand-muted dark:text-dark-muted block font-medium">National Emergency</span>
                  <span className="font-extrabold text-base text-red-600 dark:text-red-400">112</span>
                </div>
                <PhoneCall className="w-4 h-4 text-red-600 dark:text-red-400" />
              </a>

              <a
                href="tel:100"
                className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:border-brand-blue transition-colors flex items-center justify-between min-h-[56px]"
              >
                <div>
                  <span className="text-[11px] text-brand-muted dark:text-dark-muted block font-medium">Police Control</span>
                  <span className="font-extrabold text-base text-brand-blue dark:text-blue-400">100</span>
                </div>
                <PhoneCall className="w-4 h-4 text-brand-blue dark:text-blue-400" />
              </a>

              <a
                href="tel:108"
                className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:border-emerald-500 transition-colors flex items-center justify-between min-h-[56px]"
              >
                <div>
                  <span className="text-[11px] text-brand-muted dark:text-dark-muted block font-medium">Medical / Ambulance</span>
                  <span className="font-extrabold text-base text-emerald-700 dark:text-emerald-400">108</span>
                </div>
                <PhoneCall className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </a>

              <a
                href="tel:1363"
                className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border hover:border-brand-teal transition-colors flex items-center justify-between min-h-[56px]"
              >
                <div>
                  <span className="text-[11px] text-brand-muted dark:text-dark-muted block font-medium">Tourist Helpline (24x7)</span>
                  <span className="font-extrabold text-base text-teal-700 dark:text-brand-teal">1363</span>
                </div>
                <PhoneCall className="w-4 h-4 text-teal-700 dark:text-brand-teal" />
              </a>
            </div>
          </div>

          {/* Location Sharing Link */}
          <div className="pt-3 border-t border-brand-border dark:border-dark-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Live Location on WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={closeSOSModal}
              className="text-xs text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text font-semibold py-2.5 px-4 rounded-xl border border-brand-border dark:border-dark-border cursor-pointer"
            >
              Close Window
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
