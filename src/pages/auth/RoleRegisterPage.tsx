import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { UserRole } from '../../types';
import { UNIVERSITY_SCHOOLS } from '../../mock-data';
import { RoleBadge } from '../../components/common/RoleBadge';
import { parseSupabaseRedirectOrToken } from '../../utils/supabaseLinkParser';
import { ArrowLeft, CheckCircle2, AlertCircle, KeyRound, Mail } from 'lucide-react';

interface RoleRegisterPageProps {
  forcedRole?: UserRole;
}

export const RoleRegisterPage: React.FC<RoleRegisterPageProps> = ({ forcedRole }) => {
  const params = useParams<{ role?: string }>();
  const role = (forcedRole || params.role || 'student') as UserRole;
  const location = useLocation();
  const locationState =
    (location.state as { verifiedEmail?: string; verificationToken?: string; prefillEmail?: string } | null) || null;
  const navigate = useNavigate();
  const { setAuthSession } = useAppStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(locationState?.verifiedEmail || locationState?.prefillEmail || '');
  const [preVerifiedToken] = useState<string | null>(locationState?.verificationToken || null);
  const [pastedLink, setPastedLink] = useState('');
  const [showLinkRecovery, setShowLinkRecovery] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [school, setSchool] = useState(UNIVERSITY_SCHOOLS[0]);
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [programOrDesignation, setProgramOrDesignation] = useState('');
  const [semester, setSemester] = useState('6th Semester');
  const [interests, setInterests] = useState('Machine Learning, Data Mining');
  const [publicationLink, setPublicationLink] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [otpCode, setOtpCode] = useState('');
  const [deliveryMessage, setDeliveryMessage] = useState<string | null>(
    locationState?.verificationToken
      ? 'Email verified via Supabase Auth! Fill in your details below to complete account creation.'
      : null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const dashboardPath =
    role === 'faculty'
      ? '/faculty/dashboard'
      : role === 'researcher'
      ? '/researcher/dashboard'
      : '/student/dashboard';

  const handleRequestRegistrationOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !password) {
      setError('Please fill in all mandatory fields.');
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
        const regRes = await api.register({
          name: fullName.trim(),
          email: email.trim(),
          password,
          role,
          department: department.trim(),
          school: String(school),
          identifier: identifier.trim(),
          designation: programOrDesignation.trim() || (role === 'student' ? semester : `${role} Scholar`),
          research_interests: interests
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          verification_token: preVerifiedToken,
        });
        setAuthSession(regRes.user, regRes.access_token);
        setSuccess(true);
        setTimeout(() => navigate(dashboardPath), 600);
        return;
      }

      sessionStorage.setItem(
        'crc_pending_supabase_otp',
        JSON.stringify({ purpose: 'register', role })
      );
      const res = await api.requestOtp(email.trim(), 'register', role);
      setDeliveryMessage(
        `${res.message}${res.delivery_note ? ` ${res.delivery_note}` : ''}`
      );
      setStep('otp');
    } catch (err: any) {
      setError(err?.message || 'Unable to send verification OTP email.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedOtp = otpCode.trim();
    if (!trimmedOtp || trimmedOtp.length < 6 || trimmedOtp.length > 8) {
      setError('Enter the 6 to 8 digit Supabase OTP verification code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const verifyRes = await api.verifyOtp(email.trim(), otpCode.trim(), 'register', role);
      const verificationToken = verifyRes.verification_token;
      const regRes = await api.register({
        name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        department: department.trim(),
        school: String(school),
        identifier: identifier.trim(),
        designation: programOrDesignation.trim() || (role === 'student' ? semester : `${role} Scholar`),
        research_interests: interests
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        verification_token: verificationToken,
      });

      setAuthSession(regRes.user, regRes.access_token);
      setSuccess(true);
      setTimeout(() => navigate(dashboardPath), 600);
    } catch (err: any) {
      setError(err?.message || 'OTP verification or registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterWithPastedLink = async () => {
    setError(null);
    const parsed = parseSupabaseRedirectOrToken(pastedLink);
    if (parsed.errorDescription) {
      setError(parsed.errorDescription);
      return;
    }
    if (!parsed.accessToken && !parsed.tokenHash) {
      setError('Paste the Supabase email verification URL or redirected localhost URL containing #access_token=.');
      return;
    }

    setLoading(true);
    try {
      const ex = await api.exchangeSupabaseCallback({
        access_token: parsed.accessToken,
        token_hash: parsed.tokenHash,
        token_type: parsed.tokenType,
        purpose: 'register',
        role,
      });

      if (ex.access_token && ex.user) {
        setAuthSession(ex.user, ex.access_token);
        setSuccess(true);
        setTimeout(() => navigate(dashboardPath), 600);
        return;
      }

      const token = ex.verification_token;
      if (!token) {
        setError('Unable to obtain verification token from Supabase link.');
        return;
      }

      const regRes = await api.register({
        name: fullName.trim(),
        email: (ex.email || email).trim(),
        password,
        role,
        department: department.trim(),
        school: String(school),
        identifier: identifier.trim(),
        designation: programOrDesignation.trim() || (role === 'student' ? semester : `${role} Scholar`),
        research_interests: interests
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        verification_token: token,
      });
      setAuthSession(regRes.user, regRes.access_token);
      setSuccess(true);
      setTimeout(() => navigate(dashboardPath), 600);
    } catch (err: any) {
      setError(err?.message || 'Supabase link verification or registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-lg mx-auto">
      <div>
        <Link
          to={`/auth/${role}/login`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {role} Sign In</span>
        </Link>
      </div>

      <div className="space-y-1">
        <RoleBadge role={role} size="md" />
        <h2 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
          {role === 'student'
            ? 'Student Scholar Registration'
            : role === 'faculty'
            ? 'Faculty & Advisor Onboarding'
            : 'Researcher Affiliation Register'}
        </h2>
        <p className="text-xs text-chanakya-slate">
          Create your verified institutional profile with 6-digit Email OTP verification.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Account verified and created! Redirecting to your workspace...</span>
        </div>
      )}

      {step === 'otp' ? (
        <form onSubmit={handleVerifyAndRegister} className="space-y-4 text-xs">
          {deliveryMessage && (
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 flex items-start gap-2">
              <Mail className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{deliveryMessage}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold mb-1.5 text-chanakya-text dark:text-slate-200">
              6-Digit Email Verification Code *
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
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono tracking-[0.35em] rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="px-4 py-2.5 rounded-xl font-semibold bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white"
            >
              Edit Details
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition-all disabled:opacity-70"
            >
              {loading ? 'Verifying OTP & Creating Account...' : 'Verify OTP & Complete Registration'}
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
                : 'Got a Supabase verification link instead of a code (or localhost:3000 error)?'}
            </button>
            {showLinkRecovery && (
              <div className="mt-2 space-y-2 p-2.5 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60">
                <p className="text-[11px] text-chanakya-slate">
                  If clicking the link opened <code>localhost:3000/#access_token=...</code>, copy the full URL from your browser address bar and paste it here:
                </p>
                <input
                  type="text"
                  value={pastedLink}
                  onChange={(e) => setPastedLink(e.target.value)}
                  placeholder="http://localhost:3000/#access_token=..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleRegisterWithPastedLink}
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
        <form onSubmit={handleRequestRegistrationOtp} className="space-y-3.5 text-xs">
          {preVerifiedToken && deliveryMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200">
              {deliveryMessage}
            </div>
          )}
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
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            />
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
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                {role === 'student' ? 'Student ID (PRN) *' : role === 'faculty' ? 'Faculty Code *' : 'Affiliation ID'}
              </label>
              <input
                type="text"
                required={role !== 'researcher'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={role === 'student' ? 'CU2024-BTECH-089' : 'FAC-BIO-014'}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Academic School *
            </label>
            <select
              value={school}
              onChange={(e) => setSchool(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            >
              {UNIVERSITY_SCHOOLS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Department *
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Computer Science & Engineering"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                {role === 'student' ? 'Degree Programme' : 'Designation / Rank'}
              </label>
              <input
                type="text"
                value={programOrDesignation}
                onChange={(e) => setProgramOrDesignation(e.target.value)}
                placeholder={role === 'student' ? 'B.Tech CSE' : 'Associate Professor'}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
              />
            </div>
          </div>

          {role === 'student' && (
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Current Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
              >
                <option value="1st Semester">1st Semester</option>
                <option value="2nd Semester">2nd Semester</option>
                <option value="3rd Semester">3rd Semester</option>
                <option value="4th Semester">4th Semester</option>
                <option value="5th Semester">5th Semester</option>
                <option value="6th Semester">6th Semester</option>
                <option value="7th Semester">7th Semester</option>
                <option value="8th Semester">8th Semester</option>
                <option value="Ph.D. Scholar">Ph.D. Scholar</option>
              </select>
            </div>
          )}

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Research Interests (comma separated)
            </label>
            <input
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            />
          </div>

          {(role === 'faculty' || role === 'researcher') && (
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Google Scholar or ORCID Profile URL
              </label>
              <input
                type="url"
                value={publicationLink}
                onChange={(e) => setPublicationLink(e.target.value)}
                placeholder="https://scholar.google.com/citations?user=..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                Create Password (min 8 chars) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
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
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-chanakya-navy hover:bg-chanakya-navy-light text-white dark:bg-chanakya-gold dark:hover:bg-chanakya-gold-hover dark:text-chanakya-navy shadow-md transition-all disabled:opacity-70"
          >
            {loading ? 'Sending Verification OTP...' : 'Continue: Send Email Verification OTP'}
          </button>
        </form>
      )}
    </div>
  );
};
