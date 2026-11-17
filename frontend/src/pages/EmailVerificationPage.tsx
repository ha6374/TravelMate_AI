import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { Compass, CheckCircle2, XCircle, Loader2, Mail, ArrowRight, RefreshCw, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { useUIStore } from '../store/uiStore';

export const EmailVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const token = searchParams.get('token');
  const [status, setStatus] = useState<'verifying' | 'success' | 'error' | 'resend_mode'>('verifying');
  const [message, setMessage] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('No verification token found in URL. Please use the link provided in your email.');
      return;
    }

    const verify = async () => {
      try {
        const res = await api.verifyEmail(token);
        setStatus('success');
        setMessage(res.message || 'Your email address has been successfully verified!');
        addToast({
          type: 'success',
          title: 'Email Verified',
          message: 'You can now sign in to TravelMate AI.',
        });
      } catch (err: any) {
        setStatus('error');
        setMessage(
          err?.response?.data?.detail || 'This verification link is invalid, expired, or has already been used.'
        );
      }
    };

    verify();
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail) return;

    setResending(true);
    setResendMessage('');
    try {
      const res = await api.resendVerification(resendEmail.trim().toLowerCase());
      setResendMessage(res.message || 'Verification email has been re-dispatched.');
      addToast({
        type: 'info',
        title: 'Verification Link Sent',
        message: 'Please check your email inbox.',
      });
    } catch (err: any) {
      setResendMessage(err?.response?.data?.detail || 'Could not send verification email. Please try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 space-y-6 text-center">
        {/* Verifying State */}
        {status === 'verifying' && (
          <div className="py-8 space-y-4">
            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto" />
            <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">
              Verifying Your Email Address...
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Please wait while we validate your security token.
            </p>
          </div>
        )}

        {/* Success State */}
        {status === 'success' && (
          <div className="py-4 space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">
                Email Verified!
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {message}
              </p>
            </div>
            <Link
              to="/login?verified=1"
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-600/25 transition-all"
            >
              <span>Sign In to Your Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Error / Resend State */}
        {status === 'error' && (
          <div className="py-4 space-y-5">
            <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400 mx-auto">
              <XCircle className="w-10 h-10" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">
                Verification Failed
              </h2>
              <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed">
                {message}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-left space-y-3">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Request a New Verification Link
              </span>
              <form onSubmit={handleResend} className="space-y-3">
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resending}
                  className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  <span>{resending ? 'Dispatching...' : 'Resend Verification Link'}</span>
                </button>
              </form>

              {resendMessage && (
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 text-xs">
                  {resendMessage}
                </div>
              )}
            </div>

            <div className="pt-2 text-center">
              <Link
                to="/login"
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 font-semibold"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
