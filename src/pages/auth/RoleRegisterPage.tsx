import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { UserRole } from '../../types';
import { UNIVERSITY_SCHOOLS } from '../../mock-data';
import { RoleBadge } from '../../components/common/RoleBadge';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';

interface RoleRegisterPageProps {
  forcedRole?: UserRole;
}

export const RoleRegisterPage: React.FC<RoleRegisterPageProps> = ({ forcedRole }) => {
  const params = useParams<{ role?: string }>();
  const role = (forcedRole || params.role || 'student') as UserRole;
  const navigate = useNavigate();
  const { setCurrentUser } = useAppStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState(''); // Student ID or Faculty ID
  const [school, setSchool] = useState(UNIVERSITY_SCHOOLS[0]);
  const [department, setDepartment] = useState('Computer Science & AI');
  const [programOrDesignation, setProgramOrDesignation] = useState('');
  const [semester, setSemester] = useState('6th Semester');
  const [interests, setInterests] = useState('Machine Learning, Bioinformatics, Data Mining');
  const [publicationLink, setPublicationLink] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName || !email || !password) {
      setError('Please fill in all mandatory fields.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSuccess(true);
    setTimeout(() => {
      // Simulate registering new account and logging in
      setCurrentUser(role);
      if (role === 'faculty') navigate('/faculty/dashboard');
      else if (role === 'researcher') navigate('/researcher/dashboard');
      else navigate('/student/dashboard');
    }, 1000);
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
          {role === 'student' ? 'Student Scholar Registration' :
           role === 'faculty' ? 'Faculty & Advisor Onboarding' : 'Researcher Affiliation Register'}
        </h2>
        <p className="text-xs text-chanakya-slate">
          Create your verified institutional profile at Chanakya Research Commons.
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
          <span>Registration submitted successfully! Redirecting to your dashboard...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {/* Full Name */}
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

        {/* Email & ID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              University Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@chanakyauniversity.edu.in"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              {role === 'student' ? 'Student ID (PRN) *' : role === 'faculty' ? 'Faculty Code *' : 'Affiliation ID'}
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={role === 'student' ? 'CU2024-BTECH-089' : 'FAC-BIO-014'}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            />
          </div>
        </div>

        {/* Academic School */}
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

        {/* Department & Program/Designation */}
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
              placeholder="e.g. Computer Science & AI"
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
              placeholder={role === 'student' ? 'B.Tech / M.Sc / Ph.D' : 'Associate Professor'}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            />
          </div>
        </div>

        {/* Semester for students */}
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

        {/* Research Interests Tags */}
        <div>
          <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
            Research Interests (comma separated)
          </label>
          <input
            type="text"
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            placeholder="e.g. Graph Neural Networks, CRISPR, Quantum Information"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
          />
        </div>

        {/* Publication link for faculty / researcher */}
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

        {/* Passwords */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Create Password *
            </label>
            <input
              type="password"
              required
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
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full mt-4 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-chanakya-navy hover:bg-chanakya-navy-light text-white dark:bg-chanakya-gold dark:hover:bg-chanakya-gold-hover dark:text-chanakya-navy shadow-md transition-all"
        >
          Submit Scholar Registration
        </button>
      </form>
    </div>
  );
};
