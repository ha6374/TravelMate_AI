import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

export const PasswordResetSuccessPage: React.FC = () => {
  useEffect(() => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch (e) {
      // Ignored if canvas not available
    }
  }, []);

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-brand-surface dark:bg-dark-card rounded-2xl shadow-sm border border-brand-border dark:border-dark-border p-5 sm:p-8 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Account Recovered</span>
          </div>
          <h1 className="text-2xl font-extrabold text-brand-text dark:text-dark-text">
            Password Changed!
          </h1>
          <p className="text-xs text-brand-muted dark:text-dark-muted leading-relaxed">
            Your TravelMate AI password has been securely updated. You can now log into your account using your new credentials.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-left flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-brand-teal shrink-0 mt-0.5" />
          <div className="text-xs text-brand-muted dark:text-dark-muted space-y-0.5">
            <span className="font-bold block text-brand-text dark:text-dark-text">
              Security Notice
            </span>
            <span>
              All prior recovery tokens and temporary OTP sessions have been invalidated.
            </span>
          </div>
        </div>

        <Link
          to="/login"
          className="inline-flex items-center justify-center gap-2 w-full py-3 min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs transition-colors"
        >
          <span>Sign In to Your Account</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
