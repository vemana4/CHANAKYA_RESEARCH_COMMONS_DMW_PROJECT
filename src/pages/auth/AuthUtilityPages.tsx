import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, CheckCircle2, ArrowLeft, ShieldAlert, Clock, RefreshCw, AlertCircle, KeyRound } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locState = (location.state as { verifiedEmail?: string; resetToken?: string } | null) || null;
  const [email, setEmail] = useState(locState?.verifiedEmail || '');
  const [preVerifiedResetToken] = useState<string | null>(locState?.resetToken || null);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState<'email' | 'verify' | 'done'>(
    locState?.resetToken ? 'verify' : 'email'
  );
  const [infoMessage, setInfoMessage] = useState<string | null>(
    locState?.resetToken ? 'Verified via Supabase Auth! Enter your new password below.' : null
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) return;
    setLoading(true);
    try {
      sessionStorage.setItem(
        'crc_pending_supabase_otp',
        JSON.stringify({ purpose: 'reset_password' })
      );
      const res = await api.requestOtp(email.trim(), 'reset_password');
      setInfoMessage(`${res.message}${res.delivery_note ? ` ${res.delivery_note}` : ''}`);
      setStep('verify');
    } catch (err: any) {
      setError(err?.message || 'Unable to send password recovery OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetWithOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedOtp = otp.trim();
    if (!preVerifiedResetToken && (!trimmedOtp || trimmedOtp.length < 6 || trimmedOtp.length > 8)) {
      setError('Enter the 6 to 8 digit Supabase verification code sent to your email.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      let tokenToUse = preVerifiedResetToken;
      if (!tokenToUse) {
        const verified = await api.verifyOtp(email.trim(), trimmedOtp, 'reset_password');
        tokenToUse = verified.reset_token;
      }
      await api.resetPassword(tokenToUse!, newPassword);
      setStep('done');
      setTimeout(() => navigate('/auth'), 1500);
    } catch (err: any) {
      setError(err?.message || 'OTP verification or password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-md mx-auto">
      <Link to="/auth" className="inline-flex items-center gap-1.5 text-xs text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Login</span>
      </Link>

      <div className="space-y-2">
        <h2 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Reset Portal Password
        </h2>
        <p className="text-xs text-chanakya-slate">
          Enter your registered email to receive a 6-digit OTP verification code and set a new password.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 'done' ? (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>Password updated securely! Redirecting to Sign In...</span>
        </div>
      ) : step === 'verify' ? (
        <form onSubmit={handleResetWithOtp} className="space-y-3.5 text-xs">
          {infoMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200">
              {infoMessage}
            </div>
          )}

          {!preVerifiedResetToken && (
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Supabase Email OTP Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3.5 top-3 text-chanakya-slate" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="123456"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border font-mono tracking-[0.35em] text-chanakya-text dark:text-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light transition-colors disabled:opacity-70"
          >
            {loading ? 'Verifying OTP & Updating Password...' : 'Verify OTP & Update Password'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Registered Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-chanakya-slate" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="scholar@chanakyauniversity.edu.in"
                className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light transition-colors disabled:opacity-70"
          >
            {loading ? 'Sending Reset OTP...' : 'Send 6-Digit Recovery OTP'}
          </button>
        </form>
      )}
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => <ForgotPasswordPage />;

export const UnauthorizedPage: React.FC = () => {
  const { currentUser } = useAppStore();

  const homePath =
    currentUser?.role === 'admin'
      ? '/admin/dashboard'
      : currentUser?.role === 'faculty'
      ? '/faculty/dashboard'
      : currentUser?.role === 'researcher'
      ? '/researcher/dashboard'
      : currentUser
      ? '/student/dashboard'
      : '/';

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 mx-auto flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          403 — Restricted University Access
        </h2>
        <p className="text-xs text-chanakya-slate leading-relaxed">
          The requested page requires higher institutional privileges. Your current active role is <strong className="capitalize">{currentUser?.role || 'Guest'}</strong>.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/auth"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light"
          >
            Sign In with Authorized Account
          </Link>
          <Link
            to={homePath}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy"
          >
            Return to Workspace
          </Link>
        </div>
      </div>
    </div>
  );
};

export const SessionExpiredPage: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 mx-auto flex items-center justify-center">
          <Clock className="w-8 h-8" />
        </div>
        <h2 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Session Terminated
        </h2>
        <p className="text-xs text-chanakya-slate leading-relaxed">
          For university network security, your authentication ticket has expired after a period of inactivity.
        </p>
        <div className="pt-2">
          <Link
            to="/auth"
            className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Sign In Again</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
