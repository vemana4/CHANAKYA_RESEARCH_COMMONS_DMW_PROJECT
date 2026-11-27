import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useAppStore } from '../../stores/useAppStore';

export const SupabaseCallbackPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { setAuthSession } = useAppStore();
  const processedRef = useRef(false);

  const [statusMessage, setStatusMessage] = useState('Verifying Supabase authentication token...');
  const [error, setError] = useState<string | null>(null);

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
    const tokenHash = hashParams.get('token_hash') || searchParams.get('token_hash') || undefined;
    const tokenType = hashParams.get('type') || searchParams.get('type') || 'magiclink';

    if (!accessToken && !tokenHash) {
      setError('No Supabase authentication token found in the callback URL.');
      return;
    }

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
          const targetRole = res.role || pending.role || 'student';
          navigate(`/auth/${targetRole}/register`, {
            replace: true,
            state: {
              verifiedEmail: res.email,
              verificationToken: res.verification_token,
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
      });
  }, [location, navigate, setAuthSession]);

  return (
    <div className="space-y-5 max-w-md mx-auto py-8 text-center animate-fade-in">
      <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 border border-emerald-200 dark:border-emerald-800">
        {error ? <AlertCircle className="w-6 h-6 text-rose-600" /> : <ShieldCheck className="w-6 h-6" />}
      </div>

      <h2 className="font-serif font-bold text-xl text-chanakya-navy dark:text-white">
        Supabase Email Verification
      </h2>

      {error ? (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
          <Link
            to="/auth"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light transition-colors"
          >
            Return to Role Selection
          </Link>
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
