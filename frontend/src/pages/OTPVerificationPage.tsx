import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Smartphone, ShieldCheck, ArrowRight, RefreshCw, AlertCircle, ArrowLeft } from 'lucide-react';
import { api } from '../services/api';
import { useUIStore } from '../store/uiStore';

export const OTPVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const phoneParam = searchParams.get('phone') || '';
  const [phone, setPhone] = useState(phoneParam);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(60);

  // Countdown timer for resending OTP
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!phone.trim()) {
      setError('Please provide your registered mobile number.');
      return;
    }
    if (!otp.trim() || otp.trim().length !== 6) {
      setError('Please enter a valid 6-digit numeric OTP.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.verifyOTP({
        phone: phone.trim(),
        otp: otp.trim(),
      });

      if (res.reset_token) {
        addToast({
          type: 'success',
          title: 'OTP Verified',
          message: 'Code confirmed. Proceeding to choose a new password.',
        });
        navigate(
          `/reset-password?phone=${encodeURIComponent(phone.trim())}&reset_token=${encodeURIComponent(
            res.reset_token
          )}`
        );
      } else {
        setError('Verification failed. Reset token not received.');
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Incorrect or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (cooldown > 0) return;
    setError('');
    setResending(true);
    try {
      const res = await api.forgotPasswordMobile(phone.trim());
      setCooldown(res.cooldown_seconds || 60);
      addToast({
        type: 'info',
        title: 'New OTP Dispatched',
        message: 'A fresh 6-digit code has been sent via SMS.',
      });
      if (res.dev_info?.otp) {
        // Show dev hint in development
        console.log('[DEV MODE OTP]:', res.dev_info.otp);
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not resend OTP. Please wait.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-teal-500 to-blue-600 flex items-center justify-center text-white mx-auto shadow-lg shadow-teal-500/30">
            <Smartphone className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">
            Verify Mobile OTP
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter the 6-digit passcode dispatched to{' '}
            <span className="font-bold text-navy-900 dark:text-white">
              {phone || 'your phone number'}
            </span>
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!phoneParam && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Registered Phone Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>6-Digit Verification Code</span>
              <span className="text-[10px] text-slate-400">Expires in 5 mins</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="• • • • • •"
                className="w-full text-center tracking-[1em] font-mono text-2xl py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <p className="text-[10px] text-slate-400 text-center">
              Maximum 5 verification attempts allowed.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs shadow-lg shadow-teal-600/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Verifying Code...' : 'Confirm OTP & Proceed'}</span>
          </button>
        </form>

        {/* Resend Cooldown Section */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-center space-y-2">
          {cooldown > 0 ? (
            <p className="text-xs text-slate-400">
              Resend OTP in <span className="font-mono font-bold text-teal-600">{cooldown}s</span>
            </p>
          ) : (
            <button
              type="button"
              onClick={handleResendOTP}
              disabled={resending}
              className="text-xs text-teal-600 dark:text-teal-400 font-bold hover:underline flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>{resending ? 'Sending...' : 'Resend 6-Digit OTP'}</span>
            </button>
          )}

          <div>
            <Link
              to="/forgot-password"
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Change Recovery Method</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
