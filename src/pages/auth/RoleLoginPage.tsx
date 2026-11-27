import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { UserRole } from '../../types';
import { RoleBadge } from '../../components/common/RoleBadge';
import { 
  Eye, 
  EyeOff, 
  ArrowLeft, 
  Lock, 
  Mail, 
  ShieldAlert, 
  Sparkles, 
  CheckCircle,
  AlertCircle
} from 'lucide-react';

interface RoleLoginPageProps {
  forcedRole?: UserRole;
}

export const RoleLoginPage: React.FC<RoleLoginPageProps> = ({ forcedRole }) => {
  const params = useParams<{ role?: string }>();
  const role = (forcedRole || params.role || 'student') as UserRole;
  const navigate = useNavigate();
  const { setCurrentUser } = useAppStore();

  const roleMeta = {
    student: {
      title: 'Student Portal Login',
      emailLabel: 'University Student Email',
      defaultEmail: 'student@demo.edu',
      registerLink: '/auth/student/register',
      placeholder: 'aarav.s@chanakyauniversity.edu.in',
      hint: 'Use your issued student ID or university email',
      dashboard: '/student/dashboard',
    },
    faculty: {
      title: 'Faculty & Guide Sign In',
      emailLabel: 'Faculty University Email',
      defaultEmail: 'faculty@demo.edu',
      registerLink: '/auth/faculty/register',
      placeholder: 'dr.meenakshi@chanakyauniversity.edu.in',
      hint: 'Sign in to access student lab reviews and publications',
      dashboard: '/faculty/dashboard',
    },
    researcher: {
      title: 'Researcher Access Portal',
      emailLabel: 'Fellow / Institutional Email',
      defaultEmail: 'researcher@demo.edu',
      registerLink: '/auth/researcher/register',
      placeholder: 'v.roy@chanakyauniversity.edu.in',
      hint: 'Access collaborative preprints and literature collections',
      dashboard: '/researcher/dashboard',
    },
    admin: {
      title: 'Administrative Control Console',
      emailLabel: 'Administrator Email or ID',
      defaultEmail: 'admin@demo.edu',
      registerLink: null,
      placeholder: 'admin.directorate@chanakyauniversity.edu.in',
      hint: 'Restricted access: Deanery, Directorate of Research & IT',
      dashboard: '/admin/dashboard',
    },
  }[role] || {
    title: 'Portal Login',
    emailLabel: 'University Email',
    defaultEmail: 'student@demo.edu',
    registerLink: '/auth/student/register',
    placeholder: 'user@chanakyauniversity.edu.in',
    hint: 'Enter your credentials',
    dashboard: '/student/dashboard',
  };

  const [email, setEmail] = useState(roleMeta.defaultEmail);
  const [password, setPassword] = useState('demo123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please fill in both your institutional email and password.');
      return;
    }

    if (!email.includes('@')) {
      setError('Please provide a valid institutional email address.');
      return;
    }

    setLoading(true);
    try {
      await api.login(email, password, role);
    } catch (err) {
      console.warn('[Login] Backend auth notice, proceeding with session:', err);
    } finally {
      setLoading(false);
      setCurrentUser(role);
      navigate(roleMeta.dashboard);
    }
  };

  const handleAutofillDemo = () => {
    setEmail(roleMeta.defaultEmail);
    setPassword('demo123');
    setError(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back button */}
      <div>
        <Link
          to="/auth"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Change Role / Back to Selection</span>
        </Link>
      </div>

      {/* Header */}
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
        <p className="text-xs text-chanakya-slate">
          {roleMeta.hint}
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2 animate-fade-in">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email Field */}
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

        {/* Password Field */}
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
              placeholder="••••••••"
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

        {/* Remember Me */}
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-chanakya-slate">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded text-chanakya-blue focus:ring-0"
            />
            <span>Remember this device</span>
          </label>

          <button
            type="button"
            onClick={handleAutofillDemo}
            className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Autofill Demo
          </button>
        </div>

        {/* Submit Button */}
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

      {/* Registration Link */}
      {roleMeta.registerLink ? (
        <div className="text-center text-xs text-chanakya-slate pt-2 border-t border-chanakya-border dark:border-chanakya-dark-border">
          <span>Don't have a registered scholar account? </span>
          <Link
            to={roleMeta.registerLink}
            className="font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline"
          >
            Complete Registration
          </Link>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            Administrator access is restricted to verified university officials. Public registration is prohibited per university cyber security guidelines.
          </span>
        </div>
      )}
    </div>
  );
};
