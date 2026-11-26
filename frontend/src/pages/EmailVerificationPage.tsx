import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, Mail, ArrowRight, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { useUIStore } from '../store/uiStore';

export const EmailVerificationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { addToast } = useUIStore();

  const token = searchParams.get('token');
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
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
    <div className="min-h-[82vh] flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-brand-surface dark:bg-dark-card rounded-2xl shadow-sm border border-brand-border dark:border-dark-border p-5 sm:p-8 space-y-6 text-center">
        {status === 'verifying' && (
          <div className="py-8 space-y-4">
            <Loader2 className="w-12 h-12 text-brand-blue animate-spin mx-auto" />
            <h1 className="text-xl font-extrabold text-brand-text dark:text-dark-text">
              Verifying Your Email Address...
            </h1>
            <p className="text-xs text-brand-muted dark:text-dark-muted">
              Please wait while we validate your security token.
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="py-4 space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
                Email Verified!
              </h1>
              <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed">
                {message}
              </p>
            </div>
            <Link
              to="/login?verified=1"
              className="inline-flex items-center justify-center gap-2 w-full py-3 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs transition-colors"
            >
              <span>Sign In to Your Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="py-4 space-y-5">
            <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 flex items-center justify-center text-red-600 dark:text-red-400 mx-auto">
              <XCircle className="w-10 h-10" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
                Verification Failed
              </h1>
              <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed">
                {message}
              </p>
            </div>

            <div className="pt-3 border-t border-brand-border dark:border-dark-border text-left space-y-3">
              <label htmlFor="resend-email-input" className="text-xs font-bold text-brand-text dark:text-dark-text block">
                Request a New Verification Link
              </label>
              <form onSubmit={handleResend} className="space-y-3">
                <div className="relative">
                  <Mail className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="resend-email-input"
                    type="email"
                    required
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resending}
                  className="w-full py-2.5 min-h-[44px] rounded-xl bg-brand-navy dark:bg-brand-blue hover:opacity-95 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-opacity"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  <span>{resending ? 'Dispatching...' : 'Resend Verification Link'}</span>
                </button>
              </form>

              {resendMessage && (
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-brand-text dark:text-dark-text text-xs">
                  {resendMessage}
                </div>
              )}
            </div>

            <div className="pt-2 text-center">
              <Link
                to="/login"
                className="text-xs text-brand-muted dark:text-dark-muted hover:text-brand-blue dark:hover:text-blue-400 font-semibold"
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
