import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Compass, Mail, Lock, LogIn, AlertCircle, Eye, EyeOff, Smartphone, CheckCircle2, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { api } from '../services/api';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isLoading } = useAuthStore();
  const { addToast } = useUIStore();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [showResendVerification, setShowResendVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const sessionExpired = searchParams.get('session_expired');
  const verifiedNotice = searchParams.get('verified');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setShowResendVerification(false);
    setResendMessage('');

    if (!identifier.trim()) {
      setError('Please enter your email address or Indian mobile number.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    const result = await login(identifier.trim(), password, rememberMe);
    if (result.success) {
      addToast({
        type: 'success',
        title: 'Welcome Back!',
        message: 'Successfully logged into TravelMate AI.',
      });
      navigate('/dashboard');
    } else {
      const loginError = result.error || 'Invalid credentials. Please check your email and password.';
      setError(loginError);

      const isUnverified = /not verified|verify your email|email is unverified/i.test(loginError);
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim());

      setShowResendVerification(isUnverified && isEmail);
    }
  };

  const handleResendVerification = async () => {
    const email = identifier.trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setResendMessage('Please enter your registered email address.');
      return;
    }

    setResending(true);
    setResendMessage('');

    try {
      const response = await api.resendVerification(email);
      setResendMessage(response.message || 'Verification email sent. Please check your inbox and spam folder.');
    } catch (err: any) {
      setResendMessage(
        err?.response?.data?.detail || 'Could not resend verification email. Please try again later.'
      );
    } finally {
      setResending(false);
    }
  };



  return (
    <div className="min-h-[82vh] flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-brand-surface dark:bg-dark-card rounded-2xl shadow-sm border border-brand-border dark:border-dark-border p-5 sm:p-8 space-y-6">
        {/* Logo & Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-brand-navy dark:bg-brand-blue flex items-center justify-center text-white mx-auto">
            <Compass className="w-7 h-7 text-brand-teal dark:text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
            Welcome to TravelMate AI
          </h1>
          <p className="text-xs text-brand-muted dark:text-dark-muted">
            Explore Smarter. Travel Better. Sign in to your journey console.
          </p>
        </div>

        {sessionExpired && (
          <div role="status" className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>Your session has expired. Please sign in again to continue.</span>
          </div>
        )}

        {verifiedNotice && (
          <div role="status" className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Email verified successfully! You can now sign in below.</span>
          </div>
        )}

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {showResendVerification && (
          <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 space-y-3">
            <p className="text-xs text-amber-900 dark:text-amber-200">
              Your email address is not verified. Resend a verification link to your registered email.
            </p>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
              className="w-full py-2.5 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${resending ? 'animate-spin' : ''}`} />
              <span>{resending ? 'Sending...' : 'Resend Verification Email'}</span>
            </button>
            {resendMessage && (
              <p role="status" className="text-xs text-brand-text dark:text-dark-text">
                {resendMessage}
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-identifier" className="text-xs font-bold text-brand-text dark:text-dark-text flex flex-wrap items-center justify-between gap-1">
              <span>Email Address or Mobile Number</span>
              <span className="text-[11px] text-brand-muted dark:text-dark-muted font-normal">Email or 10-digit mobile</span>
            </label>
            <div className="relative">
              {identifier.match(/^\+?[0-9\s\-]+$/) ? (
                <Smartphone className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              ) : (
                <Mail className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              )}
              <input
                id="login-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="rohan@example.com or 9876543210"
                className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="login-password" className="text-xs font-bold text-brand-text dark:text-dark-text">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-brand-blue dark:text-blue-400 hover:underline font-semibold"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-11 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-brand-muted hover:text-brand-text dark:text-dark-muted dark:hover:text-dark-text cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none min-h-[36px]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded accent-brand-blue border-brand-border dark:border-dark-border"
              />
              <span className="text-xs text-brand-muted dark:text-dark-muted">Remember me for 7 days</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{isLoading ? 'Signing In...' : 'Sign In to Account'}</span>
          </button>
        </form>

        <div className="pt-3 border-t border-brand-border dark:border-dark-border text-center space-y-3">
          <p className="text-xs text-brand-muted dark:text-dark-muted">
            Don't have an account yet?{' '}
            <Link to="/register" className="text-brand-blue dark:text-blue-400 font-bold hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
