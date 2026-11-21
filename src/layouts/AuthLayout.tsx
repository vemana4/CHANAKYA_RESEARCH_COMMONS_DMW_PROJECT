import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useAppStore } from '../stores/useAppStore';
import { UniversityLogo } from '../components/common/UniversityLogo';
import { Sun, Moon, ArrowLeft, Shield, GraduationCap, Award, Microscope } from 'lucide-react';

export const AuthLayout: React.FC = () => {
  const { theme, toggleTheme } = useAppStore();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-chanakya-ivory dark:bg-chanakya-dark-bg text-chanakya-text dark:text-chanakya-dark-text transition-colors">
      
      {/* Left Academic Branding Panel */}
      <div className="hidden md:flex md:w-5/12 lg:w-4/12 bg-chanakya-navy text-white p-8 lg:p-12 flex-col justify-between relative overflow-hidden">
        {/* Subtle decorative background circles */}
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-chanakya-navy-light/40 pointer-events-none blur-2xl" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 rounded-full bg-chanakya-gold/10 pointer-events-none blur-3xl" />

        {/* Top: Logo & Back to Home */}
        <div className="relative z-10 space-y-4">
          <Link to="/" className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-white transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Public Commons</span>
          </Link>

          <div className="pt-4 space-y-2">
            <img
              src="/chanakya-full-logo-dark.png"
              alt="Chanakya University"
              className="h-12 w-auto object-contain"
            />
            <div className="pl-1 border-l-2 border-chanakya-gold">
              <h2 className="font-serif font-bold text-lg text-white leading-tight">
                Research Commons
              </h2>
              <p className="text-[11px] text-slate-300">
                Centralized University Collaboration Platform
              </p>
            </div>
          </div>
        </div>

        {/* Middle: Academic Philosophy & Values */}
        <div className="relative z-10 my-8 space-y-6">
          <div className="border-l-2 border-chanakya-gold pl-4 space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-chanakya-gold">
              Knowledge · Inquiry · Discovery
            </p>
            <blockquote className="font-serif italic text-sm text-slate-200 leading-relaxed">
              "The highest education is that which does not merely give us information but makes our life in harmony with all existence."
            </blockquote>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 text-xs text-slate-300">
              <GraduationCap className="w-4 h-4 text-chanakya-gold shrink-0 mt-0.5" />
              <span>Dedicated research tracks for undergraduate & postgraduate scholars</span>
            </div>
            <div className="flex items-start gap-3 text-xs text-slate-300">
              <Award className="w-4 h-4 text-chanakya-gold shrink-0 mt-0.5" />
              <span>Cross-disciplinary mentorship and grant collaboration workflows</span>
            </div>
            <div className="flex items-start gap-3 text-xs text-slate-300">
              <Microscope className="w-4 h-4 text-chanakya-gold shrink-0 mt-0.5" />
              <span>Integrated open scholarly indexing with arXiv, OpenAlex, and local repositories</span>
            </div>
          </div>
        </div>

        {/* Bottom: University Notice */}
        <div className="relative z-10 text-[11px] text-slate-400 border-t border-white/10 pt-4">
          <p>Chanakya University, Bangalore Campus</p>
          <p>Data Mining & Warehousing Project 2026–27</p>
        </div>
      </div>

      {/* Right Content Panel (Forms) */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-16 overflow-y-auto">
        <div className="flex justify-end items-center mb-6">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl text-chanakya-slate hover:text-chanakya-navy dark:hover:text-chanakya-gold bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border transition-colors shadow-xs"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-4">
          <Outlet />
        </div>

        <div className="text-center text-[11px] text-chanakya-slate mt-8">
          <p>© 2026–2027 Chanakya University. Protected under institutional data governance policy.</p>
        </div>
      </div>

    </div>
  );
};
