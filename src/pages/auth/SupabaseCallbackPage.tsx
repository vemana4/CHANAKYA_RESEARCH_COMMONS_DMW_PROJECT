import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAppStore } from '../../stores/useAppStore';
import { parseSupabaseRedirectOrToken } from '../../utils/supabaseLinkParser';

export const SupabaseCallbackPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { setAuthSession } = useAppStore();
  const processedRef = useRef(false);

  const [statusMessage, setStatusMessage] = useState('Verifying Supabase authentication token...');
  const [error, setError] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState('');
  const [manualLoading, setManualLoading] = useState(false);

  const handleExchange = (accessToken?: string, tokenHash?: string, tokenType: string = 'magiclink') => {
    let pending: { purpose?: 'login' | 'register' | 'reset_password'; role?: string } = {};
    try {
      const raw = sessionStorage.getItem('crc_pending_supabase_otp');
      if (raw) pending = JSON.parse(raw);
    } catch {
      // ignore storage errors
    }

    const purpose = pending.purpose || (tokenType === 'recovery' ? 'reset_password' : 'login');

    api
      .exchangeSupabaseCallback({
        access_token: accessToken,
        token_hash: tokenHash,
        token_type: tokenType,
        purpose,
        role: pending.role,
      })
      .then((res) => {
        sessionStorage.removeItem('crc_pending_supabase_otp');

        if (res.access_token && res.user) {
          setAuthSession(res.user, res.access_token);
          setStatusMessage('Verified with Supabase Auth! Redirecting to your dashboard...');
          const dashMap: Record<string, string> = {
            student: '/student/dashboard',
            faculty: '/faculty/dashboard',
            researcher: '/researcher/dashboard',
            admin: '/admin/dashboard',
          };
          navigate(dashMap[res.user.role] || '/student/dashboard', { replace: true });
          return;
        }

        if (res.status === 'needs_registration' && res.verification_token) {
          const targetRole = (res.role || pending.role || 'student') as any;
          navigate('/auth', {
            replace: true,
            state: {
              initialMode: 'register',
              verifiedEmail: res.email,
              verificationToken: res.verification_token,
              defaultRole: targetRole,
            },
          });
          return;
        }

        if (res.status === 'reset_ready' && res.reset_token) {
          navigate('/auth/forgot-password', {
            replace: true,
            state: {
              verifiedEmail: res.email,
              resetToken: res.reset_token,
            },
          });
          return;
        }

        setError('Unable to complete Supabase verification.');
      })
      .catch((err: any) => {
        setError(err?.message || 'Supabase token verification failed.');
      })
      .finally(() => {
        setManualLoading(false);
      });
  };

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    const hashStr = (location.hash || window.location.hash || '').replace(/^#/, '');
    const hashParams = new URLSearchParams(hashStr);
    const searchParams = new URLSearchParams(location.search || window.location.search);

    const errDesc =
      hashParams.get('error_description') ||
      searchParams.get('error_description') ||
      hashParams.get('error') ||
      searchParams.get('error');

    if (errDesc) {
      setError(decodeURIComponent(errDesc.replace(/\+/g, ' ')));
      return;
    }

    const accessToken = hashParams.get('access_token') || searchParams.get('access_token') || undefined;
    const tokenHash = hashParams.get('token_hash') || searchParams.get('token_hash') || searchParams.get('token') || undefined;
    const tokenType = hashParams.get('type') || searchParams.get('type') || 'magiclink';

    if (!accessToken && !tokenHash) {
      setError('No Supabase authentication token found in the callback URL. You can paste a redirected URL below to recover.');
      return;
    }

    handleExchange(accessToken, tokenHash, tokenType);
  }, [location]);

  const handleManualRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseSupabaseRedirectOrToken(manualUrl);
    if (parsed.errorDescription) {
      setError(parsed.errorDescription);
      return;
    }
    if (!parsed.accessToken && !parsed.tokenHash) {
      setError('Could not find #access_token= or token_hash= in the pasted URL.');
      return;
    }
    setError(null);
    setManualLoading(true);
    handleExchange(parsed.accessToken, parsed.tokenHash, parsed.tokenType);
  };

  return (
    <div className="space-y-5 max-w-md mx-auto py-8 text-center animate-fade-in">
      <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 border border-emerald-200 dark:border-emerald-800">
        {error ? <AlertCircle className="w-6 h-6 text-rose-600" /> : <ShieldCheck className="w-6 h-6" />}
      </div>

      <h2 className="font-serif font-bold text-xl text-chanakya-navy dark:text-white">
        Supabase Email Verification
      </h2>

      {error ? (
        <div className="space-y-4 text-left">
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-1">
            <p className="font-semibold">{error}</p>
            <p className="text-[11px] opacity-90">
              In Supabase Dashboard -&gt; Authentication -&gt; URL Configuration, set Site URL to{' '}
              <code>https://chanakya-research-commons-dmw-proje.vercel.app</code> and add{' '}
              <code>{'{{ .Token }}'}</code> to your email templates so both numeric OTPs and links succeed directly.
            </p>
          </div>

          <form onSubmit={handleManualRecovery} className="space-y-2">
            <label className="block text-[11px] font-semibold text-chanakya-text dark:text-slate-200">
              Paste redirected Supabase URL (e.g. localhost:3000/#access_token=...)
            </label>
            <input
              type="text"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="http://localhost:3000/#access_token=..."
              className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
            />
            <button
              type="submit"
              disabled={manualLoading}
              className="w-full py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-70"
            >
              {manualLoading ? 'Verifying...' : 'Verify Pasted Link'}
            </button>
          </form>

          <div className="text-center">
            <Link
              to="/auth"
              className="inline-flex items-center justify-center px-5 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light transition-colors"
            >
              Return to Role Selection
            </Link>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 animate-pulse" />
          <span>{statusMessage}</span>
        </div>
      )}
    </div>
  );
};
