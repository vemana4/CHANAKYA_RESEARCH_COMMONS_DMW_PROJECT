import React, { useState } from 'react';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { 
  Settings, 
  User, 
  Sun, 
  Moon, 
  Bell, 
  ShieldCheck, 
  HelpCircle, 
  Check, 
  Save,
  Lock,
  Eye,
  Camera
} from 'lucide-react';
import { ProfilePhotoEditModal } from '../../components/profile/ProfilePhotoEditModal';

export const SettingsPage: React.FC = () => {
  const { currentUser, updateCurrentUserProfile, theme, toggleTheme } = useAppStore();

  const [activeTab, setActiveTab] = useState<'account' | 'appearance' | 'notifications' | 'security'>('account');
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [saved, setSaved] = useState(false);

  // Notification prefs
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [paperMatches, setPaperMatches] = useState(true);
  const [discussionReplies, setDiscussionReplies] = useState(true);

  // Security password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);
    if (newPassword.length < 8) {
      setPwdFeedback({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }
    setPwdSaving(true);
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      setPwdFeedback({ type: 'success', text: res.message || 'Password updated cleanly.' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPwdFeedback({ type: 'error', text: err?.message || 'Unable to change password.' });
    } finally {
      setPwdSaving(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUserProfile({ name, department });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <div>
        <h1 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Preferences & Scholar Settings (SET-01)
        </h1>
        <p className="text-xs text-chanakya-slate">
          Manage your account profile, dark mode appearance, notification frequencies, and access credentials.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-chanakya-border dark:border-chanakya-dark-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('account')}
          className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 ${
            activeTab === 'account'
              ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
              : 'text-chanakya-slate hover:bg-chanakya-soft-grey'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Account & Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('appearance')}
          className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 ${
            activeTab === 'appearance'
              ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
              : 'text-chanakya-slate hover:bg-chanakya-soft-grey'
          }`}
        >
          {theme === 'light' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>Appearance & Theme (SET-02)</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 ${
            activeTab === 'notifications'
              ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
              : 'text-chanakya-slate hover:bg-chanakya-soft-grey'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Notification Alerts (SET-03)</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 ${
            activeTab === 'security'
              ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
              : 'text-chanakya-slate hover:bg-chanakya-soft-grey'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Security & Passwords</span>
        </button>
      </div>

      {/* Account Tab */}
      {activeTab === 'account' && (
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-6 shadow-card">
          <div>
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
              Scholar Identity & Profile Photo
            </h3>
            <p className="text-xs text-chanakya-slate">
              Your verified academic photo is displayed on research papers, discussions, and the faculty directory.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-4">
              <div 
                className="relative group/photo shrink-0 cursor-pointer" 
                onClick={() => setIsPhotoModalOpen(true)}
                title="Click to edit profile photo"
              >
                <img
                  src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'}
                  alt="Current avatar"
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-chanakya-gold shadow-md"
                />
                <div className="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <Camera className="w-5 h-5 drop-shadow" />
                </div>
              </div>
              <div>
                <h4 className="font-bold text-sm text-chanakya-navy dark:text-white">
                  {currentUser?.name || 'Scholar'}
                </h4>
                <p className="text-xs text-chanakya-slate">
                  {currentUser?.department || 'Computer Science & Engineering'} · {currentUser?.role?.toUpperCase()}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  JPG, PNG, or WebP up to 10 MB
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPhotoModalOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy shadow-xs flex items-center gap-1.5 transition-all"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Change Profile Photo</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-bold text-xs uppercase tracking-wider text-chanakya-navy dark:text-white mb-3">
              Academic Information
            </h4>
            <form onSubmit={handleSave} className="space-y-4 text-xs max-w-md">
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                University Email (Fixed)
              </label>
              <input
                type="email"
                disabled
                value={email}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-chanakya-border text-chanakya-slate font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
              />
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light flex items-center gap-1.5 shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Preferences</span>
              </button>
              {saved && (
                <span className="text-emerald-600 font-semibold text-xs flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Saved!
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
      )}

      {/* Appearance Tab */}
      {activeTab === 'appearance' && (
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-4 shadow-card">
          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            Interface Theme & Readability
          </h3>
          <p className="text-xs text-chanakya-slate">
            Select your preferred visual style for reading long academic papers and reviewing charts:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md pt-2">
            <button
              onClick={() => theme === 'dark' && toggleTheme()}
              className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                theme === 'light'
                  ? 'border-chanakya-navy bg-blue-50/50 shadow-sm'
                  : 'border-chanakya-border hover:bg-chanakya-soft-grey'
              }`}
            >
              <div className="p-2 rounded-xl bg-white shadow-xs text-amber-500">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-xs text-chanakya-navy">Warm Ivory Light</p>
                <p className="text-[11px] text-chanakya-slate mt-0.5">Classic institutional paper aesthetic</p>
              </div>
            </button>

            <button
              onClick={() => theme === 'light' && toggleTheme()}
              className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                theme === 'dark'
                  ? 'border-chanakya-gold bg-slate-800 shadow-sm'
                  : 'border-chanakya-border hover:bg-chanakya-soft-grey'
              }`}
            >
              <div className="p-2 rounded-xl bg-slate-900 shadow-xs text-chanakya-gold">
                <Moon className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-xs text-white">Academic Slate Dark</p>
                <p className="text-[11px] text-slate-400 mt-0.5">High-contrast midnight readability</p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-4 shadow-card">
          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            Platform & Email Notification Toggles
          </h3>

          <div className="space-y-3 max-w-md text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40 cursor-pointer">
              <span>Notify me when a new paper matches my research tags</span>
              <input
                type="checkbox"
                checked={paperMatches}
                onChange={(e) => setPaperMatches(e.target.checked)}
                className="rounded text-chanakya-blue"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40 cursor-pointer">
              <span>Notify me when a scholar comments or replies on my post</span>
              <input
                type="checkbox"
                checked={discussionReplies}
                onChange={(e) => setDiscussionReplies(e.target.checked)}
                className="rounded text-chanakya-blue"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40 cursor-pointer">
              <span>Weekly digest of trending topics in my school</span>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="rounded text-chanakya-blue"
              />
            </label>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-4 shadow-card">
          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            Security & Authentication Keys
          </h3>
          <p className="text-xs text-chanakya-slate">
            Password modification and university single-sign-on (SSO) credentials:
          </p>

          <form onSubmit={handlePasswordChange} className="space-y-3 max-w-md text-xs">
            {pwdFeedback && (
              <div className={`p-3 rounded-xl border text-xs ${
                pwdFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              }`}>
                {pwdFeedback.text}
              </div>
            )}
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border text-chanakya-text dark:text-white"
              />
            </div>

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
                className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border text-chanakya-text dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={pwdSaving}
              className="px-4 py-2 rounded-xl font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light disabled:opacity-60"
            >
              {pwdSaving ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}

      {/* Profile Photo Edit Modal */}
      <ProfilePhotoEditModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
      />

    </div>
  );
};
