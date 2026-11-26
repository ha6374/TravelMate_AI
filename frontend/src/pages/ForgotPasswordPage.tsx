import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Smartphone, ArrowRight, ArrowLeft, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { useUIStore } from '../store/uiStore';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const [recoveryMethod, setRecoveryMethod] = useState<'email' | 'mobile'>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successResult, setSuccessResult] = useState<{ message: string; devInfo?: any } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (recoveryMethod === 'email') {
        if (!email.trim()) {
          setError('Please enter your registered email address.');
          setLoading(false);
          return;
        }
        const data = await api.forgotPasswordEmail(email.trim().toLowerCase());
        setSuccessResult({ message: data.message, devInfo: data.dev_info });
        addToast({
          type: 'info',
          title: 'Recovery Email Sent',
          message: 'If the email exists, password reset instructions have been dispatched.',
        });
      } else {
        if (!phone.trim()) {
          setError('Please enter your registered Indian mobile number.');
          setLoading(false);
          return;
        }
        const data = await api.forgotPasswordMobile(phone.trim());
        setSuccessResult({ message: data.message, devInfo: data.dev_info });
        addToast({
          type: 'info',
          title: 'OTP Dispatched',
          message: '6-digit verification OTP has been sent.',
        });

        setTimeout(() => {
          navigate(`/verify-otp?phone=${encodeURIComponent(phone.trim())}`);
        }, 1500);
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not process password recovery. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-brand-surface dark:bg-dark-card rounded-2xl shadow-sm border border-brand-border dark:border-dark-border p-5 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
            Recover Account
          </h1>
          <p className="text-xs text-brand-muted dark:text-dark-muted">
            Select your preferred verification method to securely reset your password.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border rounded-xl">
          <button
            type="button"
            onClick={() => {
              setRecoveryMethod('email');
              setError('');
              setSuccessResult(null);
            }}
            className={`flex-1 py-2.5 min-h-[40px] text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              recoveryMethod === 'email'
                ? 'bg-brand-surface dark:bg-dark-card text-brand-text dark:text-dark-text shadow-xs border border-brand-border dark:border-dark-border'
                : 'text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email Link</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRecoveryMethod('mobile');
              setError('');
              setSuccessResult(null);
            }}
            className={`flex-1 py-2.5 min-h-[40px] text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              recoveryMethod === 'mobile'
                ? 'bg-brand-surface dark:bg-dark-card text-brand-text dark:text-dark-text shadow-xs border border-brand-border dark:border-dark-border'
                : 'text-brand-muted dark:text-dark-muted hover:text-brand-text dark:hover:text-dark-text'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile OTP</span>
          </button>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successResult && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 text-xs space-y-3">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Request Processed</span>
            </div>
            <p className="text-[11px] text-emerald-800 dark:text-emerald-200">
              {successResult.message}
            </p>

            {successResult.devInfo?.is_dev_mode && (
              <div className="p-3 rounded-xl bg-brand-surface dark:bg-dark-bg border border-emerald-300 dark:border-emerald-700 text-brand-text dark:text-dark-text space-y-2 mt-2">
                <span className="font-bold text-[10px] uppercase tracking-wider text-teal-700 dark:text-brand-teal block">
                  Dev Mode Output
                </span>
                {successResult.devInfo.reset_url && (
                  <div>
                    <span className="text-[10px] text-brand-muted dark:text-dark-muted block">Reset URL:</span>
                    <Link
                      to={`/reset-password?token=${successResult.devInfo.token}`}
                      className="text-brand-blue dark:text-blue-400 underline font-mono text-[11px] break-all"
                    >
                      {successResult.devInfo.reset_url}
                    </Link>
                  </div>
                )}
                {successResult.devInfo.otp && (
                  <div>
                    <span className="text-[10px] text-brand-muted dark:text-dark-muted block">Simulated OTP:</span>
                    <span className="font-mono text-base font-extrabold text-teal-700 dark:text-brand-teal tracking-wider">
                      {successResult.devInfo.otp}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {recoveryMethod === 'email' ? (
            <div className="space-y-1.5">
              <label htmlFor="recover-email" className="text-xs font-bold text-brand-text dark:text-dark-text">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="recover-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="traveler@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input"
                />
              </div>
              <p className="text-[11px] text-brand-muted dark:text-dark-muted">
                A 15-minute secure password reset link will be sent to your inbox.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="recover-phone" className="text-xs font-bold text-brand-text dark:text-dark-text flex items-center justify-between">
                <span>Registered Mobile Number</span>
                <span className="text-[10px] text-brand-muted dark:text-dark-muted">Indian (+91)</span>
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="recover-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input"
                />
              </div>
              <p className="text-[11px] text-brand-muted dark:text-dark-muted">
                A 6-digit one-time passcode (valid for 5 minutes) will be sent via SMS.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{loading ? 'Sending Request...' : recoveryMethod === 'email' ? 'Send Reset Link' : 'Send 6-Digit OTP'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-brand-border dark:border-dark-border text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs text-brand-muted dark:text-dark-muted hover:text-brand-blue dark:hover:text-blue-400 font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
