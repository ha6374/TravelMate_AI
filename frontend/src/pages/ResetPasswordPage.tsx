import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Compass, Lock, Eye, EyeOff, Check, X, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';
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

  // Password Strength Calculation
  const hasLength = newPassword.length >= 8;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);
  const strengthScore = [hasLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  const passwordsMatch = newPassword && confirmPassword && newPassword === confirmPassword;

  if (!isEmailMode && !isMobileMode) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">
            Invalid Password Reset Session
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No valid security token or OTP session was detected. Please request a new recovery link.
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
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
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white dark:bg-navy-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white mx-auto shadow-lg shadow-blue-600/30">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">
            Choose New Password
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isEmailMode
              ? 'Enter your new credentials to finalize email recovery.'
              : `Verified via OTP for ${phoneParam}. Enter your new credentials.`}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Checklist */}
            {newPassword.length > 0 && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 space-y-2 mt-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  <span>Password Security</span>
                  <span className={strengthScore === 5 ? 'text-emerald-500 font-bold' : strengthScore >= 3 ? 'text-amber-500' : 'text-rose-500'}>
                    {strengthScore === 5 ? 'Strong' : strengthScore >= 3 ? 'Moderate' : 'Weak'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      strengthScore === 5
                        ? 'bg-emerald-500 w-full'
                        : strengthScore >= 3
                        ? 'bg-amber-500 w-3/5'
                        : 'bg-rose-500 w-1/5'
                    }`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                  <span className={`flex items-center gap-1 ${hasLength ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                    {hasLength ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />} Min 8 characters
                  </span>
                  <span className={`flex items-center gap-1 ${hasUpper ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                    {hasUpper ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />} Uppercase (A-Z)
                  </span>
                  <span className={`flex items-center gap-1 ${hasLower ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                    {hasLower ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />} Lowercase (a-z)
                  </span>
                  <span className={`flex items-center gap-1 ${hasNumber ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                    {hasNumber ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />} Number (0-9)
                  </span>
                  <span className={`flex items-center gap-1 col-span-2 ${hasSpecial ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                    {hasSpecial ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />} Special symbol (!@#$%^&*)
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border ${
                  confirmPassword && !passwordsMatch
                    ? 'border-red-400 focus:ring-red-400'
                    : 'border-slate-300 dark:border-slate-700 focus:ring-blue-500'
                } bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs outline-none`}
              />
            </div>
            {confirmPassword && !passwordsMatch && (
              <p className="text-[11px] text-red-500 flex items-center gap-1">
                <X className="w-3 h-3" /> Passwords do not match
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || strengthScore < 5 || !passwordsMatch}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs shadow-lg shadow-blue-600/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Updating Password...' : 'Save New Password'}</span>
          </button>
        </form>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
          <Link
            to="/login"
            className="text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 font-semibold"
          >
            Cancel and Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
