import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, Mail, Smartphone, ArrowRight, ArrowLeft, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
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

        // Redirect to OTP verification page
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
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-white mx-auto shadow-lg shadow-amber-500/30">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">
            Recover Account
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select your preferred verification method to securely reset your password.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-slate-100 dark:bg-navy-950 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setRecoveryMethod('email');
              setError('');
              setSuccessResult(null);
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
              recoveryMethod === 'email'
                ? 'bg-white dark:bg-navy-800 text-navy-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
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
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
              recoveryMethod === 'mobile'
                ? 'bg-white dark:bg-navy-800 text-navy-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile OTP</span>
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successResult && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 text-xs space-y-3">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Request Processed</span>
            </div>
            <p className="text-[11px] text-emerald-800 dark:text-emerald-200">
              {successResult.message}
            </p>

            {successResult.devInfo?.is_dev_mode && (
              <div className="p-3 rounded-xl bg-white dark:bg-navy-950 border border-emerald-300 dark:border-emerald-700 text-slate-700 dark:text-slate-300 space-y-2 mt-2">
                <span className="font-bold text-[10px] uppercase tracking-wider text-teal-600 dark:text-teal-400 block">
                  Dev Mode Output
                </span>
                {successResult.devInfo.reset_url && (
                  <div>
                    <span className="text-[10px] text-slate-400 block">Reset URL:</span>
                    <Link
                      to={`/reset-password?token=${successResult.devInfo.token}`}
                      className="text-blue-600 underline font-mono text-[11px] break-all"
                    >
                      {successResult.devInfo.reset_url}
                    </Link>
                  </div>
                )}
                {successResult.devInfo.otp && (
                  <div>
                    <span className="text-[10px] text-slate-400 block">Simulated OTP:</span>
                    <span className="font-mono text-base font-extrabold text-teal-600 tracking-wider">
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
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="traveler@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                A 15-minute secure password reset link will be sent to your inbox.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Registered Mobile Number</span>
                <span className="text-[10px] text-slate-400">Indian (+91)</span>
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                A 6-digit one-time passcode (valid for 5 minutes) will be sent via SMS.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 disabled:opacity-60 text-white font-bold text-xs shadow-lg shadow-blue-600/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{loading ? 'Sending Request...' : recoveryMethod === 'email' ? 'Send Reset Link' : 'Send 6-Digit OTP'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
