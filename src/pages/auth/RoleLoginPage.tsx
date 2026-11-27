import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { UserRole } from '../../types';
import { RoleBadge } from '../../components/common/RoleBadge';
import { parseSupabaseRedirectOrToken } from '../../utils/supabaseLinkParser';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  Lock,
  Mail,
  ShieldAlert,
  KeyRound,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

interface RoleLoginPageProps {
  forcedRole?: UserRole;
}

export const RoleLoginPage: React.FC<RoleLoginPageProps> = ({ forcedRole }) => {
  const params = useParams<{ role?: string }>();
  const role = (forcedRole || params.role || 'student') as UserRole;
  const navigate = useNavigate();
  const { setAuthSession } = useAppStore();

  const roleMeta = {
    student: {
      title: 'Student Portal Login',
      emailLabel: 'University Student Email',
      registerLink: '/auth/student/register',
      placeholder: 'aarav.s@chanakyauniversity.edu.in',
      hint: 'Sign in with your verified email & password or 6-digit Mail OTP',
      dashboard: '/student/dashboard',
    },
    faculty: {
      title: 'Faculty & Guide Sign In',
      emailLabel: 'Faculty University Email',
      registerLink: '/auth/faculty/register',
      placeholder: 'dr.subramanya@chanakyauniversity.edu.in',
      hint: 'Access student lab reviews, grants, and university publications',
      dashboard: '/faculty/dashboard',
    },
    researcher: {
      title: 'Researcher Access Portal',
      emailLabel: 'Fellow / Institutional Email',
      registerLink: '/auth/researcher/register',
      placeholder: 'fellow@chanakyauniversity.edu.in',
      hint: 'Access collaborative preprints and literature collections',
      dashboard: '/researcher/dashboard',
    },
    admin: {
      title: 'Administrative Control Console',
      emailLabel: 'Administrator Email',
      registerLink: null,
      placeholder: 'admin@chanakyauniversity.edu.in',
      hint: 'Restricted access: Deanery, Directorate of Research & IT',
      dashboard: '/admin/dashboard',
    },
  }[role] || {
    title: 'Portal Login',
    emailLabel: 'University Email',
    registerLink: '/auth/student/register',
    placeholder: 'user@chanakyauniversity.edu.in',
    hint: 'Enter your registered credentials',
    dashboard: '/student/dashboard',
  };

  const [authMode, setAuthMode] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDeliveryInfo, setOtpDeliveryInfo] = useState<string | null>(null);
  const [pastedLink, setPastedLink] = useState('');
  const [showLinkRecovery, setShowLinkRecovery] = useState(false);
  const [notRegisteredHint, setNotRegisteredHint] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.login(cleanEmail, password, role);
      setAuthSession(res.user, res.access_token);
      navigate(roleMeta.dashboard);
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async () => {
    setError(null);
    setNotRegisteredHint(false);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid registered email address first.');
      return;
    }

    setLoading(true);
    try {
      sessionStorage.setItem(
        'crc_pending_supabase_otp',
        JSON.stringify({ purpose: 'login', role })
      );
      const res = await api.requestOtp(cleanEmail, 'login', role);
      setOtpSent(true);
      setCooldown(res.cooldown_seconds || 30);
      setOtpDeliveryInfo(
        `${res.message}${res.delivery_note ? ` ${res.delivery_note}` : ''}`
      );
    } catch (err: any) {
      const msg = err?.message || 'Failed to send verification OTP email.';
      setError(msg);
      if (msg.toLowerCase().includes('no registered account') && roleMeta.registerLink) {
        setNotRegisteredHint(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPastedLink = async () => {
    setError(null);
    const parsed = parseSupabaseRedirectOrToken(pastedLink);
    if (parsed.errorDescription) {
      setError(parsed.errorDescription);
      return;
    }
    if (!parsed.accessToken && !parsed.tokenHash) {
      setError('Paste the Supabase email verification link or redirected URL containing #access_token= or token=.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.exchangeSupabaseCallback({
        access_token: parsed.accessToken,
        token_hash: parsed.tokenHash,
        token_type: parsed.tokenType,
        purpose: 'login',
        role,
      });
      if (res.access_token && res.user) {
        setAuthSession(res.user, res.access_token);
        navigate(roleMeta.dashboard);
        return;
      }
      if (res.status === 'needs_registration' && res.verification_token && roleMeta.registerLink) {
        navigate(roleMeta.registerLink, {
          state: { verifiedEmail: res.email, verificationToken: res.verification_token },
        });
        return;
      }
      setError('Unable to complete Supabase link sign-in.');
    } catch (err: any) {
      setError(err?.message || 'Supabase link verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!otpSent) {
      await handleRequestOtp();
      return;
    }

    const trimmedOtp = otpCode.trim();
    if (!trimmedOtp || trimmedOtp.length < 6 || trimmedOtp.length > 8) {
      setError('Enter the 6 to 8 digit Supabase OTP code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.verifyOtp(email.trim(), otpCode.trim(), 'login', role);
      setAuthSession(res.user, res.access_token);
      navigate(roleMeta.dashboard);
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired OTP verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link
          to="/auth"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Change Role / Back to Selection</span>
        </Link>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <RoleBadge role={role} size="md" />
          {role === 'admin' && (
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-900">
              Restricted Console
            </span>
          )}
        </div>
        <h2 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
          {roleMeta.title}
        </h2>
        <p className="text-xs text-chanakya-slate">{roleMeta.hint}</p>
      </div>

      {/* Authentication Mode Tabs */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800/80 border border-chanakya-border dark:border-slate-700 text-xs font-semibold">
        <button
          type="button"
          onClick={() => {
            setAuthMode('password');
            setError(null);
          }}
          className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            authMode === 'password'
              ? 'bg-white dark:bg-chanakya-dark-surface text-chanakya-navy dark:text-white shadow-xs'
              : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Password Login</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setAuthMode('otp');
            setError(null);
          }}
          className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            authMode === 'otp'
              ? 'bg-white dark:bg-chanakya-dark-surface text-chanakya-navy dark:text-white shadow-xs'
              : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>Supabase OTP Login</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-1.5 animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          {notRegisteredHint && roleMeta.registerLink && (
            <Link
              to={roleMeta.registerLink}
              state={{ prefillEmail: email.trim() }}
              className="inline-block font-semibold underline text-chanakya-navy dark:text-chanakya-gold"
            >
              Complete {role} registration with Supabase OTP -&gt;
            </Link>
          )}
        </div>
      )}

      {otpDeliveryInfo && authMode === 'otp' && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>{otpDeliveryInfo}</span>
        </div>
      )}

      {authMode === 'password' ? (
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-chanakya-text dark:text-slate-200">
              {roleMeta.emailLabel}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-chanakya-slate" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={roleMeta.placeholder}
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border rounded-xl text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue dark:focus:border-chanakya-gold shadow-xs transition-all"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-chanakya-text dark:text-slate-200">
                Password
              </label>
              <Link
                to="/auth/forgot-password"
                className="text-xs text-chanakya-blue dark:text-chanakya-gold hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-chanakya-slate" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border rounded-xl text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue dark:focus:border-chanakya-gold shadow-xs transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-chanakya-navy hover:bg-chanakya-navy-light text-white dark:bg-chanakya-gold dark:hover:bg-chanakya-gold-hover dark:text-chanakya-navy shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-75"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>Sign In to {roleMeta.title}</span>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-chanakya-text dark:text-slate-200">
              {roleMeta.emailLabel}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-chanakya-slate" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setOtpSent(false);
                  setOtpCode('');
                }}
                placeholder={roleMeta.placeholder}
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border rounded-xl text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue dark:focus:border-chanakya-gold shadow-xs transition-all"
                required
              />
            </div>
          </div>

          {!otpSent ? (
            <button
              type="button"
              onClick={handleRequestOtp}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-chanakya-navy hover:bg-chanakya-navy-light text-white dark:bg-chanakya-gold dark:hover:bg-chanakya-gold-hover dark:text-chanakya-navy shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-75"
            >
              {loading ? (
                <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>Send Supabase Mail OTP</span>
              )}
            </button>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-chanakya-text dark:text-slate-200">
                    Supabase Email OTP Code
                  </label>
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={handleRequestOtp}
                    className="text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline disabled:opacity-50"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-3 text-chanakya-slate" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    placeholder="Enter 6 to 8 digit code"
                    className="w-full pl-10 pr-4 py-2.5 text-sm font-mono tracking-[0.35em] bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border rounded-xl text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue dark:focus:border-chanakya-gold shadow-xs"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-75"
              >
                {loading ? (
                  <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Verify Supabase OTP & Sign In</span>
                )}
              </button>

              <div className="pt-1 border-t border-chanakya-border/60 dark:border-slate-700 text-[11px]">
                <button
                  type="button"
                  onClick={() => setShowLinkRecovery((v) => !v)}
                  className="text-chanakya-blue dark:text-chanakya-gold font-semibold hover:underline"
                >
                  {showLinkRecovery
                    ? 'Hide Supabase link recovery'
                    : 'Got a Supabase link instead of a code (or localhost:3000 error)?'}
                </button>
                {showLinkRecovery && (
                  <div className="mt-2 space-y-2 p-2.5 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60">
                    <p className="text-[11px] text-chanakya-slate leading-relaxed">
                      If the email link opened <code>localhost:3000/#access_token=...</code>, copy the full URL from your browser bar and paste it below:
                    </p>
                    <input
                      type="text"
                      value={pastedLink}
                      onChange={(e) => setPastedLink(e.target.value)}
                      placeholder="http://localhost:3000/#access_token=... or token_hash"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyPastedLink}
                      disabled={loading || !pastedLink.trim()}
                      className="w-full py-2 rounded-lg text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light disabled:opacity-60"
                    >
                      Verify via Pasted Supabase Link
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </form>
      )}

      {roleMeta.registerLink ? (
        <div className="text-center text-xs text-chanakya-slate pt-2 border-t border-chanakya-border dark:border-chanakya-dark-border">
          <span>Don't have a registered scholar account? </span>
          <Link
            to={roleMeta.registerLink}
            className="font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline"
          >
            Complete Registration with Email OTP
          </Link>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            Administrator access is restricted to verified university officials. Public registration is prohibited per institutional security policy.
          </span>
        </div>
      )}
    </div>
  );
};
