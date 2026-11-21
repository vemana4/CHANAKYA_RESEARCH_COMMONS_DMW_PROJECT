import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { UserRole } from '../../types';
import { 
  GraduationCap, 
  Award, 
  Microscope, 
  ShieldCheck, 
  ArrowRight, 
  Zap,
  CheckCircle2
} from 'lucide-react';

export const RoleSelectionPage: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentUser } = useAppStore();

  const handleInstantDemoLogin = (role: UserRole) => {
    setCurrentUser(role);
    if (role === 'admin') navigate('/admin/dashboard');
    else if (role === 'faculty') navigate('/faculty/dashboard');
    else if (role === 'researcher') navigate('/researcher/dashboard');
    else navigate('/student/dashboard');
  };

  const roles = [
    {
      id: 'student' as UserRole,
      title: 'Student Scholar',
      badge: 'Undergraduate & Masters',
      description: 'Discover research papers, save to personal collections, connect with faculty advisors, and discuss academic topics.',
      icon: GraduationCap,
      loginUrl: '/auth/student/login',
      registerUrl: '/auth/student/register',
      color: 'border-blue-200 dark:border-blue-900 hover:border-blue-500 bg-blue-50/30 dark:bg-blue-950/20',
      iconBg: 'bg-blue-600 text-white',
      demoEmail: 'student@demo.edu',
    },
    {
      id: 'faculty' as UserRole,
      title: 'Faculty & Guide',
      badge: 'Professors & Instructors',
      description: 'Share university publications, manage student lab projects, post collaboration calls, and mentor research cohorts.',
      icon: Award,
      loginUrl: '/auth/faculty/login',
      registerUrl: '/auth/faculty/register',
      color: 'border-amber-200 dark:border-amber-900 hover:border-amber-500 bg-amber-50/30 dark:bg-amber-950/20',
      iconBg: 'bg-amber-600 text-white',
      demoEmail: 'faculty@demo.edu',
    },
    {
      id: 'researcher' as UserRole,
      title: 'Research Fellow',
      badge: 'Postdocs & Affiliates',
      description: 'Explore multi-repository scholarly archives, curate literature reviews, link preprints, and join interdisciplinary clusters.',
      icon: Microscope,
      loginUrl: '/auth/researcher/login',
      registerUrl: '/auth/researcher/register',
      color: 'border-indigo-200 dark:border-indigo-900 hover:border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/20',
      iconBg: 'bg-indigo-600 text-white',
      demoEmail: 'researcher@demo.edu',
    },
    {
      id: 'admin' as UserRole,
      title: 'Administrator',
      badge: 'Deanery & Research Directorate',
      description: 'Inspect university-wide bibliometrics, monitor research trends and spikes, review moderation flags, and export reports.',
      icon: ShieldCheck,
      loginUrl: '/auth/admin/login',
      registerUrl: null, // Admin registration restricted as per blueprint
      color: 'border-rose-200 dark:border-rose-900 hover:border-rose-500 bg-rose-50/30 dark:bg-rose-950/20',
      iconBg: 'bg-rose-600 text-white',
      demoEmail: 'admin@demo.edu',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center sm:text-left space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-chanakya-gold">
          Select Your Role
        </span>
        <h2 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
          Welcome to Research Commons
        </h2>
        <p className="text-xs sm:text-sm text-chanakya-slate">
          Please select your university affiliation track to continue to your customized role workspace.
        </p>
      </div>

      {/* Role Options */}
      <div className="space-y-3.5">
        {roles.map((r) => {
          const Icon = r.icon;
          return (
            <div
              key={r.id}
              className={`rounded-2xl border p-4 sm:p-5 transition-all duration-200 hover:shadow-md ${r.color}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className={`p-2.5 rounded-xl ${r.iconBg} shadow-sm shrink-0`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                        {r.title}
                      </h3>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-black/5 dark:bg-white/10 text-chanakya-slate">
                        {r.badge}
                      </span>
                    </div>
                    <p className="text-xs text-chanakya-slate mt-1 leading-relaxed">
                      {r.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons for this Role */}
              <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link
                    to={r.loginUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy transition-colors shadow-xs"
                  >
                    <span>Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {r.registerUrl && (
                    <Link
                      to={r.registerUrl}
                      className="text-xs font-medium text-chanakya-blue dark:text-slate-300 hover:underline px-2 py-1"
                    >
                      Register
                    </Link>
                  )}
                </div>

                {/* Instant Demo Fill & Enter */}
                <button
                  onClick={() => handleInstantDemoLogin(r.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 px-2.5 py-1 rounded-lg"
                  title={`Quick login as ${r.demoEmail}`}
                >
                  <Zap className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  <span>Instant Demo ({r.demoEmail})</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Demo Credentials Info Notice */}
      <div className="rounded-xl p-3 bg-chanakya-soft-grey/60 dark:bg-slate-800/50 border border-chanakya-border dark:border-slate-700 text-xs text-chanakya-slate">
        <p className="font-semibold text-chanakya-text dark:text-white flex items-center gap-1.5 mb-1">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Frontend Evaluation & Demonstration Mode
        </p>
        <p className="text-[11px] leading-relaxed">
          All credentials operate on client-side state with realistic mock data across 6 Chanakya University schools. Use password <code className="font-mono bg-white dark:bg-slate-900 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700">demo123</code> for all roles or click the Instant Demo buttons above.
        </p>
      </div>
    </div>
  );
};
