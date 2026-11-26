import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Lock, Eye, EyeOff, Check, X, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { useUIStore } from '../store/uiStore';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const tokenParam = searchParams.get('token');
  const phoneParam = searchParams.get('phone');
  const resetTokenParam = searchParams.get('reset_token');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isEmailMode = Boolean(tokenParam);
  const isMobileMode = Boolean(phoneParam && resetTokenParam);

  const hasLength = newPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);
  const strengthScore = [hasLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  const passwordsMatch = newPassword && confirmPassword && newPassword === confirmPassword;

  if (!isEmailMode && !isMobileMode) {
    return (
      <div className="min-h-[82vh] flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12">
        <div className="w-full max-w-md bg-brand-surface dark:bg-dark-card rounded-2xl shadow-sm border border-brand-border dark:border-dark-border p-5 sm:p-8 text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
          <h1 className="text-xl font-extrabold text-brand-text dark:text-dark-text">
            Invalid Password Reset Session
          </h1>
          <p className="text-xs text-brand-muted dark:text-dark-muted">
            No valid security token or OTP session was detected. Please request a new recovery link.
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex items-center justify-center gap-2 w-full py-3 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs"
          >
            <span>Request Password Reset</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (strengthScore < 5) {
      setError('Please satisfy all password complexity requirements before updating.');
      return;
    }

    if (!passwordsMatch) {
      setError('Passwords do not match. Please verify both fields.');
      return;
    }

    setLoading(true);
    try {
      if (isEmailMode && tokenParam) {
        await api.resetPasswordEmail({
          token: tokenParam,
          new_password: newPassword,
          confirm_password: confirmPassword,
        });
      } else if (isMobileMode && phoneParam && resetTokenParam) {
        await api.resetPasswordMobile({
          phone: phoneParam,
          reset_token: resetTokenParam,
          new_password: newPassword,
          confirm_password: confirmPassword,
        });
      }

      addToast({
        type: 'success',
        title: 'Password Updated',
        message: 'Your account credentials have been reset successfully.',
      });

      navigate('/reset-password-success');
    } catch (err: any) {
      setError(
        err?.response?.data?.detail || 'Could not reset password. Your link or OTP session may have expired.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-brand-surface dark:bg-dark-card rounded-2xl shadow-sm border border-brand-border dark:border-dark-border p-5 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-brand-blue dark:text-blue-400 mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
            Choose New Password
          </h1>
          <p className="text-xs text-brand-muted dark:text-dark-muted">
            {isEmailMode
              ? 'Enter your new credentials to finalize email recovery.'
              : `Verified via OTP for ${phoneParam}. Enter your new credentials.`}
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reset-new-password" className="text-xs font-bold text-brand-text dark:text-dark-text">
              New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reset-new-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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

            {newPassword.length > 0 && (
              <div className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-2 mt-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-brand-muted dark:text-dark-muted">
                  <span>Password Security</span>
                  <span className={strengthScore === 5 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : strengthScore >= 3 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}>
                    {strengthScore === 5 ? 'Strong' : strengthScore >= 3 ? 'Moderate' : 'Weak'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 dark:bg-dark-border rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      strengthScore === 5
                        ? 'bg-emerald-500 w-full'
                        : strengthScore >= 3
                        ? 'bg-amber-500 w-3/5'
                        : 'bg-red-500 w-1/5'
                    }`}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-brand-muted dark:text-dark-muted">
                  <span className={`flex items-center gap-1 ${hasLength ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}`}>
                    {hasLength ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} Min 8 characters
                  </span>
                  <span className={`flex items-center gap-1 ${hasUpper ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}`}>
                    {hasUpper ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} Uppercase (A-Z)
                  </span>
                  <span className={`flex items-center gap-1 ${hasLower ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}`}>
                    {hasLower ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} Lowercase (a-z)
                  </span>
                  <span className={`flex items-center gap-1 ${hasNumber ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}`}>
                    {hasNumber ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} Number (0-9)
                  </span>
                  <span className={`flex items-center gap-1 sm:col-span-2 ${hasSpecial ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}`}>
                    {hasSpecial ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} Special symbol (!@#$%^&*)
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reset-confirm-password" className="text-xs font-bold text-brand-text dark:text-dark-text">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reset-confirm-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={`w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input ${
                  confirmPassword && !passwordsMatch ? 'border-red-500' : ''
                }`}
              />
            </div>
            {confirmPassword && !passwordsMatch && (
              <p className="text-[11px] text-red-600 dark:text-red-400 flex items-center gap-1">
                <X className="w-3 h-3" /> Passwords do not match
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || strengthScore < 5 || !passwordsMatch}
            className="w-full py-3 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Updating Password...' : 'Save New Password'}</span>
          </button>
        </form>

        <div className="pt-3 border-t border-brand-border dark:border-dark-border text-center">
          <Link
            to="/login"
            className="text-xs text-brand-muted dark:text-dark-muted hover:text-brand-blue dark:hover:text-blue-400 font-semibold"
          >
            Cancel and Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
