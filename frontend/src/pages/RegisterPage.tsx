import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Mail, Lock, User, Phone, ArrowRight, AlertCircle, Eye, EyeOff, Check, X, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';

export const RegisterPage: React.FC = () => {
  const { register, isLoading } = useAuthStore();
  const { addToast } = useUIStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState<{ message: string; devInfo?: any } | null>(null);

  const hasLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const strengthScore = [hasLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;

  const passwordsMatch = password && confirmPassword && password === confirmPassword;

  const cleanedPhone = phone.replace(/[\s\-\(\)]/g, '');
  const isIndianPhoneValid = /^(?:\+?91|0)?[6-9]\d{9}$/.test(cleanedPhone);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!acceptTerms) {
      setError('Please accept the Terms and Conditions to register.');
      return;
    }

    if (!isIndianPhoneValid) {
      setError('Please enter a valid 10-digit Indian mobile number (e.g. 9876543210 or +919876543210).');
      return;
    }

    if (strengthScore < 5) {
      setError('Please meet all password strength requirements before proceeding.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please ensure both fields are identical.');
      return;
    }

    const res = await register({
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      confirm_password: confirmPassword,
      accept_terms: acceptTerms,
    });

    if (res.success) {
      setSuccessInfo({ message: res.message || 'Registration successful!', devInfo: res.devInfo });
      addToast({
        type: 'success',
        title: 'Account Registered',
        message: 'Verification link has been dispatched to your email.',
      });
    } else {
      setError(res.error || 'Registration failed. Email or mobile number may already be registered.');
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12">
      <div className="w-full max-w-lg bg-brand-surface dark:bg-dark-card rounded-2xl shadow-sm border border-brand-border dark:border-dark-border p-5 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-brand-navy dark:bg-brand-teal flex items-center justify-center text-white mx-auto">
            <Compass className="w-7 h-7 text-brand-teal dark:text-brand-navy" />
          </div>
          <h1 className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
            Join TravelMate AI
          </h1>
          <p className="text-xs text-brand-muted dark:text-dark-muted">
            Create your traveler profile and access autonomous AI journey planning.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successInfo ? (
          <div className="space-y-5 p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <h2 className="font-extrabold text-sm">Account Created Successfully!</h2>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {successInfo.message}
                </p>
              </div>
            </div>

            {successInfo.devInfo?.is_dev_mode && (
              <div className="p-4 rounded-xl bg-brand-surface dark:bg-dark-bg border border-emerald-300 dark:border-emerald-700 text-xs space-y-2 text-brand-text dark:text-dark-text">
                <span className="font-bold text-[11px] uppercase tracking-wider text-teal-700 dark:text-brand-teal block">
                  Development Mode Simulation
                </span>
                <p className="text-[11px] text-brand-muted dark:text-dark-muted">
                  SMTP credentials are not active in this test environment. Use this generated verification link to activate your account:
                </p>
                <div className="p-2.5 rounded-lg bg-brand-bg dark:bg-dark-card font-mono text-[11px] break-all border border-brand-border dark:border-dark-border">
                  {successInfo.devInfo.verification_url || `/verify-email?token=${successInfo.devInfo.token}`}
                </div>
                <Link
                  to={`/verify-email?token=${successInfo.devInfo.token}`}
                  className="inline-block mt-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs"
                >
                  Verify Now (1-Click)
                </Link>
              </div>
            )}

            <div className="pt-2 text-center">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 w-full py-3 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs transition-colors"
              >
                <span>Proceed to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-fullname" className="text-xs font-bold text-brand-text dark:text-dark-text">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Rohan Sharma"
                  className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="text-xs font-bold text-brand-text dark:text-dark-text">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rohan@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-phone" className="text-xs font-bold text-brand-text dark:text-dark-text flex items-center justify-between">
                  <span>Mobile Number</span>
                  <span className="text-[10px] text-brand-muted dark:text-dark-muted">Indian (+91)</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className={`w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm sm:text-xs tm-input ${
                      phone && !isIndianPhoneValid ? 'border-red-500' : ''
                    }`}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="text-xs font-bold text-brand-text dark:text-dark-text">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars with uppercase, number & symbol"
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

              {password.length > 0 && (
                <div className="p-3 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border space-y-2 mt-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-brand-muted dark:text-dark-muted">
                    <span>Password Strength</span>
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
                      {hasLength ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} At least 8 characters
                    </span>
                    <span className={`flex items-center gap-1 ${hasUpper ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}`}>
                      {hasUpper ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} Uppercase letter (A-Z)
                    </span>
                    <span className={`flex items-center gap-1 ${hasLower ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}`}>
                      {hasLower ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} Lowercase letter (a-z)
                    </span>
                    <span className={`flex items-center gap-1 ${hasNumber ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}`}>
                      {hasNumber ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} Number digit (0-9)
                    </span>
                    <span className={`flex items-center gap-1 sm:col-span-2 ${hasSpecial ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}`}>
                      {hasSpecial ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} Special symbol (!@#$%^&*)
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-confirm" className="text-xs font-bold text-brand-text dark:text-dark-text">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-brand-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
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

            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  required
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-teal-600 border-brand-border dark:border-dark-border"
                />
                <span className="text-xs text-brand-muted dark:text-dark-muted leading-snug">
                  I agree to the TravelMate AI{' '}
                  <span className="text-teal-700 dark:text-brand-teal font-semibold underline">
                    Terms & Conditions
                  </span>{' '}
                  and Privacy Policy.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isLoading ? 'Creating Profile...' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <p className="text-center text-xs text-brand-muted dark:text-dark-muted pt-3 border-t border-brand-border dark:border-dark-border">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-blue dark:text-blue-400 font-bold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};
