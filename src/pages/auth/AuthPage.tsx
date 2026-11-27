import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  UserPlus,
  LogIn,
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { UserRole } from '../../types';
import { UNIVERSITY_SCHOOLS } from '../../mock-data';
import { parseSupabaseRedirectOrToken } from '../../utils/supabaseLinkParser';

const DASHBOARD_BY_ROLE: Record<string, string> = {
  student: '/student/dashboard',
  faculty: '/faculty/dashboard',
  researcher: '/researcher/dashboard',
  admin: '/admin/dashboard',
};

interface AuthLocationState {
  initialMode?: 'login' | 'register';
  verifiedEmail?: string;
  verificationToken?: string;
  prefillEmail?: string;
  defaultRole?: UserRole;
}

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { currentUser, setAuthSession } = useAppStore();

  const locState = (location.state as AuthLocationState | null) || null;
  const queryMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  const [mode, setMode] = useState<'login' | 'register'>(
    locState?.initialMode || (locState?.verificationToken ? 'register' : queryMode)
  );
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');

  // Shared / Login state (no role picker!)
  const [email, setEmail] = useState(
    locState?.verifiedEmail || locState?.prefillEmail || ''
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // OTP state
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpDeliveryInfo, setOtpDeliveryInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [showLinkRecovery, setShowLinkRecovery] = useState(false);
  const [pastedLink, setPastedLink] = useState('');
  const [notRegisteredHint, setNotRegisteredHint] = useState(false);

  // Registration state
  const [regRole, setRegRole] = useState<'student' | 'faculty' | 'researcher'>(
    locState?.defaultRole && locState.defaultRole !== 'admin'
      ? (locState.defaultRole as 'student' | 'faculty' | 'researcher')
      : 'student'
  );
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [school, setSchool] = useState(UNIVERSITY_SCHOOLS[0]);
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [programOrDesignation, setProgramOrDesignation] = useState('');
  const [semester, setSemester] = useState('6th Semester');
  const [interests, setInterests] = useState('Machine Learning, Data Mining');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [regStep, setRegStep] = useState<'form' | 'otp'>('form');
  const [preVerifiedToken] = useState<string | null>(locState?.verificationToken || null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(
    locState?.verificationToken
      ? 'Email verified via Supabase Auth! Complete your profile below to create your account.'
      : null
  );

  useEffect(() => {
    if (currentUser && currentUser.role) {
      navigate(DASHBOARD_BY_ROLE[currentUser.role] || '/student/dashboard', { replace: true });
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
    setSuccessMsg(null);
    setNotRegisteredHint(false);
    setOtpSent(false);
    setOtpCode('');
    setOtpDeliveryInfo(null);
    setRegStep('form');
  };

  // --- Password Sign In (determines role automatically from backend account) ---
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotRegisteredHint(false);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Enter your registered email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.login(cleanEmail, password);
      setAuthSession(res.user, res.access_token);
      navigate(DASHBOARD_BY_ROLE[res.user.role] || '/student/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  // --- Supabase OTP Sign In (determines role automatically from backend account) ---
  const handleRequestLoginOtp = async () => {
    setError(null);
    setNotRegisteredHint(false);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter your registered email address first.');
      return;
    }

    setLoading(true);
    try {
      sessionStorage.setItem('crc_pending_supabase_otp', JSON.stringify({ purpose: 'login' }));
      const res = await api.requestOtp(cleanEmail, 'login');
      setOtpSent(true);
      setCooldown(res.cooldown_seconds || 30);
      setOtpDeliveryInfo(`${res.message}${res.delivery_note ? ` ${res.delivery_note}` : ''}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to send OTP verification email.';
      setError(msg);
      if (msg.toLowerCase().includes('no registered account')) {
        setNotRegisteredHint(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!otpSent) {
      await handleRequestLoginOtp();
      return;
    }

    const trimmedOtp = otpCode.trim();
    if (!trimmedOtp || trimmedOtp.length < 6 || trimmedOtp.length > 8) {
      setError('Enter the 6 to 8 digit Supabase OTP code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.verifyOtp(email.trim(), trimmedOtp, 'login');
      setAuthSession(res.user, res.access_token);
      navigate(DASHBOARD_BY_ROLE[res.user.role] || '/student/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginViaPastedLink = async () => {
    setError(null);
    const parsed = parseSupabaseRedirectOrToken(pastedLink);
    if (parsed.errorDescription) {
      setError(parsed.errorDescription);
      return;
    }
    if (!parsed.accessToken && !parsed.tokenHash) {
      setError('Paste the Supabase verification URL containing #access_token= or token=.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.exchangeSupabaseCallback({
        access_token: parsed.accessToken,
        token_hash: parsed.tokenHash,
        token_type: parsed.tokenType,
        purpose: 'login',
      });
      if (res.access_token && res.user) {
        setAuthSession(res.user, res.access_token);
        navigate(DASHBOARD_BY_ROLE[res.user.role] || '/student/dashboard');
        return;
      }
      if (res.status === 'needs_registration' && res.verification_token) {
        setEmail(res.email || email);
        setMode('register');
        setSuccessMsg('Email verified via Supabase! Complete your profile details below.');
        return;
      }
      setError('Unable to complete Supabase link sign-in.');
    } catch (err: any) {
      setError(err?.message || 'Supabase link verification failed.');
    } finally {
      setLoading(false);
    }
  };

  // --- Registration (with Supabase OTP verification) ---
  const completeRegistration = async (verificationToken: string, overrideEmail?: string) => {
    const regRes = await api.register({
      name: fullName.trim(),
      email: (overrideEmail || email).trim(),
      password,
      role: regRole,
      department: department.trim(),
      school: String(school),
      identifier: identifier.trim(),
      designation: programOrDesignation.trim() || (regRole === 'student' ? semester : `${regRole} Scholar`),
      research_interests: interests
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      verification_token: verificationToken,
    });
    setAuthSession(regRes.user, regRes.access_token);
    setSuccessMsg('Account verified and created! Entering your workspace...');
    setTimeout(() => {
      navigate(DASHBOARD_BY_ROLE[regRes.user.role] || '/student/dashboard');
    }, 500);
  };

  const handleRequestRegisterOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !password) {
      setError('Please fill in your name, email address, and password.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (preVerifiedToken) {
        await completeRegistration(preVerifiedToken);
        return;
      }
      sessionStorage.setItem(
        'crc_pending_supabase_otp',
        JSON.stringify({ purpose: 'register', role: regRole })
      );
      const res = await api.requestOtp(email.trim(), 'register', regRole);
      setOtpDeliveryInfo(`${res.message}${res.delivery_note ? ` ${res.delivery_note}` : ''}`);
      setRegStep('otp');
    } catch (err: any) {
      setError(err?.message || 'Unable to send Supabase registration verification OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedOtp = otpCode.trim();
    if (!trimmedOtp || trimmedOtp.length < 6 || trimmedOtp.length > 8) {
      setError('Enter the 6 to 8 digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const verifyRes = await api.verifyOtp(email.trim(), trimmedOtp, 'register', regRole);
      await completeRegistration(verifyRes.verification_token);
    } catch (err: any) {
      setError(err?.message || 'OTP verification or registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterViaPastedLink = async () => {
    setError(null);
    const parsed = parseSupabaseRedirectOrToken(pastedLink);
    if (parsed.errorDescription) {
      setError(parsed.errorDescription);
      return;
    }
    if (!parsed.accessToken && !parsed.tokenHash) {
      setError('Paste the Supabase URL containing #access_token= or token=.');
      return;
    }

    setLoading(true);
    try {
      const ex = await api.exchangeSupabaseCallback({
        access_token: parsed.accessToken,
        token_hash: parsed.tokenHash,
        token_type: parsed.tokenType,
        purpose: 'register',
        role: regRole,
      });
      if (ex.access_token && ex.user) {
        setAuthSession(ex.user, ex.access_token);
        navigate(DASHBOARD_BY_ROLE[ex.user.role] || '/student/dashboard');
        return;
      }
      if (ex.verification_token) {
        await completeRegistration(ex.verification_token, ex.email);
        return;
      }
      setError('Unable to obtain registration verification from Supabase link.');
    } catch (err: any) {
      setError(err?.message || 'Supabase link verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="space-y-1.5">
        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-chanakya-navy/10 dark:bg-chanakya-gold/15 text-chanakya-navy dark:text-chanakya-gold">
          Chanakya University · Single Sign-On Portal
        </span>
        <h2 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
          {mode === 'login' ? 'Sign In to Research Commons' : 'Create Scholar Account'}
        </h2>
        <p className="text-xs text-chanakya-slate">
          {mode === 'login'
            ? 'Enter your email — your Student, Faculty, Researcher, or Admin workspace opens automatically.'
            : 'Register your institutional scholar profile with Supabase email verification.'}
        </p>
      </div>

      {/* Top Switcher: Sign In vs Create Account */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800/80 border border-chanakya-border dark:border-slate-700 text-xs font-semibold">
        <button
          type="button"
          onClick={() => switchMode('login')}
          className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            mode === 'login'
              ? 'bg-white dark:bg-chanakya-dark-surface text-chanakya-navy dark:text-white shadow-xs'
              : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
          }`}
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>Sign In</span>
        </button>
        <button
          type="button"
          onClick={() => switchMode('register')}
          className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            mode === 'register'
              ? 'bg-white dark:bg-chanakya-dark-surface text-chanakya-navy dark:text-white shadow-xs'
              : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Create Account</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-1.5 animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          {notRegisteredHint && (
            <button
              type="button"
              onClick={() => switchMode('register')}
              className="font-semibold underline text-chanakya-navy dark:text-chanakya-gold"
            >
              Create account with this email -&gt;
            </button>
          )}
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {mode === 'login' ? (
        <div className="space-y-4">
          {/* Sub-toggle: Password vs Supabase OTP */}
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setLoginMethod('password');
                setError(null);
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                loginMethod === 'password'
                  ? 'border-chanakya-navy bg-chanakya-navy/5 text-chanakya-navy dark:border-chanakya-gold dark:text-chanakya-gold'
                  : 'border-transparent text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
              }`}
            >
              Password Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMethod('otp');
                setError(null);
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                loginMethod === 'otp'
                  ? 'border-chanakya-navy bg-chanakya-navy/5 text-chanakya-navy dark:border-chanakya-gold dark:text-chanakya-gold'
                  : 'border-transparent text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
              }`}
            >
              Supabase OTP Login
            </button>
          </div>

          {otpDeliveryInfo && loginMethod === 'otp' && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{otpDeliveryInfo}</span>
            </div>
          )}

          {loginMethod === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-chanakya-text dark:text-slate-200">
                  University / Institutional Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-3 text-chanakya-slate" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@chanakyauniversity.edu.in"
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border rounded-xl text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue dark:focus:border-chanakya-gold shadow-xs"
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
                    className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border rounded-xl text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue dark:focus:border-chanakya-gold shadow-xs"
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
                  <span>Sign In</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyLoginOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-chanakya-text dark:text-slate-200">
                  Registered Email Address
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
                    placeholder="name@chanakyauniversity.edu.in"
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border rounded-xl text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue dark:focus:border-chanakya-gold shadow-xs"
                    required
                  />
                </div>
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleRequestLoginOtp}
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
                        onClick={handleRequestLoginOtp}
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
                      <span>Verify OTP & Sign In</span>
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
                        : 'Got a Supabase sign-in link instead of a code?'}
                    </button>
                    {showLinkRecovery && (
                      <div className="mt-2 space-y-2 p-2.5 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60">
                        <input
                          type="text"
                          value={pastedLink}
                          onChange={(e) => setPastedLink(e.target.value)}
                          placeholder="Paste redirected URL (#access_token=...) or verify link"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={handleLoginViaPastedLink}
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
        </div>
      ) : regStep === 'otp' ? (
        <form onSubmit={handleVerifyAndRegister} className="space-y-4 text-xs">
          {otpDeliveryInfo && (
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 flex items-start gap-2">
              <Mail className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{otpDeliveryInfo}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold mb-1.5 text-chanakya-text dark:text-slate-200">
              Supabase Email OTP Code *
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3.5 top-3 text-chanakya-slate" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="123456"
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono tracking-[0.35em] rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRegStep('form')}
              className="px-4 py-2.5 rounded-xl font-semibold bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white"
            >
              Edit Details
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition-all disabled:opacity-70"
            >
              {loading ? 'Verifying & Creating Account...' : 'Verify OTP & Complete Registration'}
            </button>
          </div>

          <div className="pt-2 border-t border-chanakya-border/60 dark:border-slate-700 text-[11px]">
            <button
              type="button"
              onClick={() => setShowLinkRecovery((v) => !v)}
              className="text-chanakya-blue dark:text-chanakya-gold font-semibold hover:underline"
            >
              {showLinkRecovery
                ? 'Hide Supabase link recovery'
                : 'Got a Supabase verification link instead of a code?'}
            </button>
            {showLinkRecovery && (
              <div className="mt-2 space-y-2 p-2.5 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60">
                <input
                  type="text"
                  value={pastedLink}
                  onChange={(e) => setPastedLink(e.target.value)}
                  placeholder="http://localhost:3000/#access_token=... or verify URL"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleRegisterViaPastedLink}
                  disabled={loading || !pastedLink.trim()}
                  className="w-full py-2 rounded-lg text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light disabled:opacity-60"
                >
                  Verify Link & Complete Registration
                </button>
              </div>
            )}
          </div>
        </form>
      ) : (
        <form onSubmit={handleRequestRegisterOtp} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Academic Affiliation *
              </label>
              <select
                value={regRole}
                onChange={(e) => setRegRole(e.target.value as 'student' | 'faculty' | 'researcher')}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              >
                <option value="student">Student Scholar</option>
                <option value="faculty">Faculty &amp; Guide</option>
                <option value="researcher">Research Fellow</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Email Address (for OTP) *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@chanakyauniversity.edu.in"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                {regRole === 'student' ? 'Student ID (PRN) *' : 'Institutional ID'}
              </label>
              <input
                type="text"
                required={regRole === 'student'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={regRole === 'student' ? 'CU2026-BTECH-104' : 'FAC-CU-042'}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Academic School *
              </label>
              <select
                value={school}
                onChange={(e) => setSchool(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              >
                {UNIVERSITY_SCHOOLS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Department *
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                {regRole === 'student' ? 'Program / Semester' : 'Designation'}
              </label>
              <input
                type="text"
                value={regRole === 'student' ? semester : programOrDesignation}
                onChange={(e) =>
                  regRole === 'student' ? setSemester(e.target.value) : setProgramOrDesignation(e.target.value)
                }
                placeholder={regRole === 'student' ? 'B.Tech 6th Sem' : 'Assistant Professor / Postdoc'}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Research Interests
              </label>
              <input
                type="text"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Password (min 8 chars) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Confirm Password *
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
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-chanakya-navy hover:bg-chanakya-navy-light text-white dark:bg-chanakya-gold dark:hover:bg-chanakya-gold-hover dark:text-chanakya-navy shadow-md transition-all disabled:opacity-70"
          >
            {loading
              ? preVerifiedToken
                ? 'Creating Account...'
                : 'Sending Supabase Verification Email...'
              : preVerifiedToken
              ? 'Complete Verified Registration'
              : 'Send Verification OTP & Register'}
          </button>
        </form>
      )}
    </div>
  );
};
