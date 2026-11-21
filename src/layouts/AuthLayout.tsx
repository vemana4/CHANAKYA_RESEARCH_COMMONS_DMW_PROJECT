import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useAppStore } from '../stores/useAppStore';
import { Sun, Moon, ArrowLeft, GraduationCap, Award, Microscope } from 'lucide-react';

export const AuthLayout: React.FC = () => {
  const { theme, toggleTheme } = useAppStore();

  return (
    <div className="min-h-screen relative flex flex-col justify-between overflow-x-hidden text-chanakya-text dark:text-chanakya-dark-text">
      
      {/* Full-Screen College Campus Background Photo */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="/chanakya-college.png"
          alt="Chanakya University Sitaram Jindal Administration Block"
          className="w-full h-full object-cover object-center filter brightness-95"
        />
        {/* Full-screen balanced gradient overlay ensuring the building architecture is clearly visible while keeping text contrast AAA */}
        <div className="absolute inset-0 bg-gradient-to-r from-chanakya-navy/95 via-chanakya-navy/85 to-chanakya-navy/90 dark:from-slate-950/96 dark:via-chanakya-navy/90 dark:to-slate-950/96 backdrop-blur-[0.5px]" />
      </div>

      {/* Main Container */}
      <div className="relative z-10 min-h-screen flex flex-col md:flex-row">
        
        {/* Left Academic Branding Panel */}
        <div className="hidden md:flex md:w-5/12 lg:w-4/12 p-8 lg:p-12 flex-col border-r border-white/10 text-white">
          
          <div className="space-y-7">
            {/* Top: Logo & Back to Home */}
            <div className="space-y-4">
              <Link to="/" className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-white transition-colors">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Public Commons</span>
              </Link>

              <div className="pt-2 space-y-2">
                <img
                  src="/chanakya-full-logo-dark.png"
                  alt="Chanakya University"
                  className="h-12 w-auto object-contain drop-shadow-md"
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

            {/* Pulled Up: Academic Philosophy & Values */}
            <div className="space-y-5 pt-1">
              <div className="border-l-2 border-chanakya-gold pl-4 space-y-2">
                <p className="text-xs font-mono uppercase tracking-wider text-chanakya-gold font-bold">
                  Knowledge · Inquiry · Discovery
                </p>
                <blockquote className="font-serif italic text-sm text-slate-100 leading-relaxed drop-shadow-xs">
                  "The highest education is that which does not merely give us information but makes our life in harmony with all existence."
                </blockquote>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <GraduationCap className="w-4 h-4 text-chanakya-gold shrink-0 mt-0.5" />
                  <span>Dedicated research tracks for undergraduate & postgraduate scholars</span>
                </div>
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <Award className="w-4 h-4 text-chanakya-gold shrink-0 mt-0.5" />
                  <span>Cross-disciplinary mentorship and grant collaboration workflows</span>
                </div>
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <Microscope className="w-4 h-4 text-chanakya-gold shrink-0 mt-0.5" />
                  <span>Integrated open scholarly indexing with arXiv, OpenAlex, and local repositories</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom: University Notice */}
          <div className="mt-auto text-[11px] text-slate-300 border-t border-white/10 pt-6">
            <p className="font-medium text-white">Chanakya University, Bangalore Campus</p>
            <p className="text-slate-400">Data Mining & Warehousing Project 2026–27</p>
          </div>
        </div>

        {/* Right Content Panel (Forms / Role Selection) */}
        <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-12 overflow-y-auto">
          {/* Top Navbar in Auth: Back to Home on mobile, Theme toggle */}
          <div className="flex justify-between md:justify-end items-center mb-6">
            <Link 
              to="/" 
              className="md:hidden inline-flex items-center gap-1.5 text-xs text-white hover:text-chanakya-gold transition-colors bg-black/40 px-3 py-1.5 rounded-xl border border-white/20 backdrop-blur-md"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </Link>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-white hover:text-chanakya-gold bg-black/30 hover:bg-black/50 border border-white/20 backdrop-blur-md transition-colors shadow-xs"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-300" />}
            </button>
          </div>

          {/* Elevated Glassmorphic Card Container for Forms */}
          <div className="w-full max-w-xl mx-auto my-auto py-4">
            <div className="bg-white/95 dark:bg-chanakya-dark-surface/95 backdrop-blur-xl rounded-3xl border border-white/40 dark:border-white/10 shadow-2xl p-6 sm:p-8">
              <Outlet />
            </div>
          </div>

          {/* Footer Notice */}
          <div className="text-center text-[11px] text-slate-200 mt-6 drop-shadow-sm">
            <p>© 2026–2027 Chanakya University. Protected under institutional data governance policy.</p>
          </div>
        </div>

      </div>

    </div>
  );
};
