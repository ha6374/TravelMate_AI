import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, Mail, Lock, User, Phone, ArrowRight, AlertCircle, Eye, EyeOff, Check, X, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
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

  // Password Strength Calculations
  const hasLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const strengthScore = [hasLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;

  const passwordsMatch = password && confirmPassword && password === confirmPassword;

  // Indian Phone Validation Check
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
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-white dark:bg-navy-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-600 flex items-center justify-center text-white mx-auto shadow-lg shadow-teal-600/30">
            <Compass className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">
            Join TravelMate AI
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create your traveler profile and access autonomous AI journey planning.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successInfo ? (
          <div className="space-y-5 p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <h3 className="font-extrabold text-sm">Account Created Successfully!</h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {successInfo.message}
                </p>
              </div>
            </div>

            {successInfo.devInfo?.is_dev_mode && (
              <div className="p-4 rounded-xl bg-white dark:bg-navy-950 border border-emerald-300 dark:border-emerald-700 text-xs space-y-2 text-slate-700 dark:text-slate-200">
                <span className="font-bold text-[11px] uppercase tracking-wider text-teal-600 dark:text-teal-400 block">
                  Development Mode Simulation
                </span>
                <p className="text-[11px] text-slate-500">
                  SMTP credentials are not active in this test environment. Use this generated verification link to activate your account:
                </p>
                <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-navy-900 font-mono text-[11px] break-all border border-slate-200 dark:border-slate-800">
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
                className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all"
              >
                <span>Proceed to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Rohan Sharma"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rohan@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Mobile Number</span>
                  <span className="text-[10px] text-slate-400">Indian (+91)</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border ${
                      phone && !isIndianPhoneValid
                        ? 'border-red-400 focus:ring-red-400'
                        : 'border-slate-300 dark:border-slate-700 focus:ring-teal-500'
                    } bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs outline-none`}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars with uppercase, number & symbol"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Checklist */}
              {password.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 space-y-2 mt-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>Password Strength</span>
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
                      {hasLength ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />} At least 8 characters
                    </span>
                    <span className={`flex items-center gap-1 ${hasUpper ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      {hasUpper ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />} Uppercase letter (A-Z)
                    </span>
                    <span className={`flex items-center gap-1 ${hasLower ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      {hasLower ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />} Lowercase letter (a-z)
                    </span>
                    <span className={`flex items-center gap-1 ${hasNumber ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      {hasNumber ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />} Number digit (0-9)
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
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border ${
                    confirmPassword && !passwordsMatch
                      ? 'border-red-400 focus:ring-red-400'
                      : 'border-slate-300 dark:border-slate-700 focus:ring-teal-500'
                  } bg-white dark:bg-navy-950 text-navy-900 dark:text-white text-xs outline-none`}
                />
              </div>
              {confirmPassword && !passwordsMatch && (
                <p className="text-[11px] text-red-500 flex items-center gap-1">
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
                  className="mt-0.5 w-4 h-4 rounded text-teal-600 focus:ring-teal-500 border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300 leading-tight">
                  I agree to the TravelMate AI{' '}
                  <span className="text-teal-600 dark:text-teal-400 font-semibold underline">
                    Terms & Conditions
                  </span>{' '}
                  and Privacy Policy.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs shadow-lg shadow-teal-600/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isLoading ? 'Creating Profile...' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <p className="text-center text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 dark:text-blue-400 font-bold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};
