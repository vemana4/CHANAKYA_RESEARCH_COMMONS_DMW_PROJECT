import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, CheckCircle2, ArrowLeft, ShieldAlert, Clock, RefreshCw } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) setSubmitted(true);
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
          Enter your registered Chanakya University email and we'll send a password recovery token.
        </p>
      </div>

      {submitted ? (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-semibold text-xs">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Recovery link transmitted</span>
          </div>
          <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">
            A temporary password reset link has been dispatched to <strong className="font-mono">{email}</strong>. Please check your inbox.
          </p>
          <Link
            to="/auth/reset-password"
            className="inline-block text-xs font-semibold text-chanakya-navy dark:text-chanakya-gold underline"
          >
            Proceed to enter reset token →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              University Email Address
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
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light transition-colors"
          >
            Dispatch Recovery Email
          </button>
        </form>
      )}
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [token, setToken] = useState('CU-TOK-7892');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [done, setDone] = useState(false);

  const handleReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword === confirmPassword) {
      setDone(true);
      setTimeout(() => navigate('/auth'), 1500);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-md mx-auto">
      <div className="space-y-2">
        <h2 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Enter New Password
        </h2>
        <p className="text-xs text-chanakya-slate">
          Verify your university recovery code and define your new credential.
        </p>
      </div>

      {done ? (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>Password updated successfully! Redirecting to sign in...</span>
        </div>
      ) : (
        <form onSubmit={handleReset} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Reset Token
            </label>
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border font-mono text-chanakya-text dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              New Password
            </label>
            <input
              type="password"
              required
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
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light transition-colors"
          >
            Update Credentials & Sign In
          </button>
        </form>
      )}
    </div>
  );
};

export const UnauthorizedPage: React.FC = () => {
  const { currentUser, setCurrentUser } = useAppStore();
  const navigate = useNavigate();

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
          <button
            onClick={() => {
              setCurrentUser('admin');
              navigate('/admin/dashboard');
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light"
          >
            Switch to Administrator Persona
          </button>
          <Link
            to="/"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy"
          >
            Return Home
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
            <span>Re-authenticate to Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
