import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Smartphone, ShieldCheck, RefreshCw, AlertCircle, ArrowLeft } from 'lucide-react';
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
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not resend OTP. Please wait.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-brand-surface dark:bg-dark-card rounded-2xl shadow-sm border border-brand-border dark:border-dark-border p-5 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-700 dark:text-brand-teal mx-auto">
            <Smartphone className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
            Verify Mobile OTP
          </h1>
          <p className="text-xs text-brand-muted dark:text-dark-muted">
            Enter the 6-digit passcode dispatched to{' '}
            <span className="font-bold text-brand-text dark:text-dark-text">
              {phone || 'your phone number'}
            </span>
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!phoneParam && (
            <div className="space-y-1.5">
              <label htmlFor="otp-phone" className="text-xs font-bold text-brand-text dark:text-dark-text">
                Registered Phone Number
              </label>
              <input
                id="otp-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input"
              />
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="otp-code" className="text-xs font-bold text-brand-text dark:text-dark-text flex items-center justify-between gap-2">
              <span>6-Digit Verification Code</span>
              <span className="text-[11px] text-brand-muted dark:text-dark-muted">Expires in 5 mins</span>
            </label>
            <input
              id="otp-code"
              type="text"
              inputMode="numeric"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="• • • • • •"
              className="w-full text-center tracking-[0.45em] sm:tracking-[0.8em] font-mono text-xl sm:text-2xl py-3 px-2 tm-input"
            />
            <p className="text-[11px] text-brand-muted dark:text-dark-muted text-center">
              Maximum 5 verification attempts allowed.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full py-3 min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Verifying Code...' : 'Confirm OTP & Proceed'}</span>
          </button>
        </form>

        {/* Resend Cooldown Section */}
        <div className="pt-3 border-t border-brand-border dark:border-dark-border text-center space-y-2.5">
          {cooldown > 0 ? (
            <p className="text-xs text-brand-muted dark:text-dark-muted">
              Resend OTP in <span className="font-mono font-bold text-teal-700 dark:text-brand-teal">{cooldown}s</span>
            </p>
          ) : (
            <button
              type="button"
              onClick={handleResendOTP}
              disabled={resending}
              className="text-xs text-teal-700 dark:text-brand-teal font-bold hover:underline flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>{resending ? 'Sending...' : 'Resend 6-Digit OTP'}</span>
            </button>
          )}

          <div>
            <Link
              to="/forgot-password"
              className="inline-flex items-center gap-1.5 text-xs text-brand-muted dark:text-dark-muted hover:text-brand-blue dark:hover:text-blue-400 font-semibold"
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
