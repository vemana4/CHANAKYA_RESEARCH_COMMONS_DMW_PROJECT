import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAppStore } from '../stores/useAppStore';
import { Footer } from '../components/layout/Footer';
import { UniversityLogo } from '../components/common/UniversityLogo';
import { Sun, Moon, ArrowRight, ShieldCheck, Sparkles, BookOpen } from 'lucide-react';
import { ChanakyaOfficialHeader } from '../components/news/ChanakyaOfficialHeader';

export const PublicLayout: React.FC = () => {
  const { theme, toggleTheme, currentUser } = useAppStore();
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  const navLinks = [
    { label: 'Overview', path: '/' },
    { label: 'About', path: '/about' },
    { label: 'Research Areas', path: '/research-areas' },
    { label: 'Scholars Directory', path: '/members' },
    { label: 'Publications', path: '/publications' },
    { label: 'Help Centre', path: '/help' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-chanakya-ivory dark:bg-chanakya-dark-bg text-chanakya-text dark:text-chanakya-dark-text transition-colors">
      {/* Top Banner Notice */}
      <div className="bg-chanakya-navy text-white text-[11px] py-1.5 px-4 text-center font-medium flex items-center justify-center gap-2">
        <span className="bg-chanakya-gold text-chanakya-navy font-bold px-1.5 py-0.2 rounded text-[10px]">
          DMW 2026–27
        </span>
        <span>Chanakya University Research Commons — Centralized Data Mining & Scholarly Collaboration Platform</span>
      </div>

      {/* Official Chanakya Header on Homepage, Standard Clean Header on Subpages */}
      {isHomePage ? (
        <ChanakyaOfficialHeader />
      ) : (
        <header className="sticky top-0 z-40 w-full h-[72px] bg-white/90 dark:bg-chanakya-dark-surface/90 backdrop-blur-md border-b border-chanakya-border dark:border-chanakya-dark-border transition-colors">
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
            
            {/* University Branding */}
            <Link to="/" className="flex items-center group">
              <UniversityLogo variant="full" size="lg" showSubtitle={true} className="group-hover:opacity-95 transition-opacity" />
            </Link>

            {/* Nav links */}
            <nav className="hidden md:flex items-center gap-6">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`text-xs font-medium transition-colors ${
                    location.pathname === link.path
                      ? 'text-chanakya-blue dark:text-chanakya-gold font-bold'
                      : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Right actions: Theme + Sign In / Dashboard */}
            <div className="flex items-center gap-3">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-chanakya-gold hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
              </button>

              {currentUser ? (
                <Link
                  to={
                    currentUser.role === 'admin' ? '/admin/dashboard' :
                    currentUser.role === 'faculty' ? '/faculty/dashboard' :
                    currentUser.role === 'researcher' ? '/researcher/dashboard' : '/student/dashboard'
                  }
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light shadow-sm transition-all"
                >
                  <span>My Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <Link
                  to="/auth"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light shadow-sm transition-all"
                >
                  <span>Portal Sign In</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

          </div>
        </header>
      )}

      {/* Page Body */}
      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
};
