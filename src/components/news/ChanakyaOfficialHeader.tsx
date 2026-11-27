import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Phone, 
  Search, 
  Globe, 
  Menu, 
  ChevronDown, 
  X,
  MessageCircle,
  ExternalLink,
  GraduationCap,
  Sun,
  Moon,
  ArrowRight
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { ChanakyaSocialFollow } from '../common/ChanakyaSocialFollow';

export const ChanakyaOfficialHeader: React.FC = () => {
  const { theme, toggleTheme, currentUser } = useAppStore();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      {/* 1. Top White Header Bar with Logo and Social/Helpline Coordinates */}
      <header className="w-full bg-white dark:bg-chanakya-dark-surface border-b border-chanakya-border dark:border-chanakya-dark-border py-2 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Official Chanakya University SVG Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src="/official/icons/chanakya-university.svg"
              alt="Chanakya University"
              className="h-10 sm:h-12 w-auto object-contain block dark:hidden group-hover:scale-102 transition-transform"
            />
            <img
              src="/official/icons/chanakya-university-white.svg"
              alt="Chanakya University"
              className="h-10 sm:h-12 w-auto object-contain hidden dark:block group-hover:scale-102 transition-transform"
            />
          </Link>

          {/* Social Icons & Utilities (Facebook, X, Instagram, YouTube, WhatsApp, Phone, Search, Language) */}
          <div className="flex items-center gap-2 sm:gap-3 text-chanakya-slate">
            
            {/* Official Circular Social Icons matching https://chanakyauniversity.edu.in/ */}
            <ChanakyaSocialFollow size="md" variant="header" className="hidden md:flex" />

            {/* Search Icon Trigger */}
            <button
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 hover:border-chanakya-blue flex items-center justify-center text-xs transition-colors"
              title="Search Portal"
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            {/* Language Selector */}
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
              <span>English</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </div>

            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-chanakya-gold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>

            {/* Member Portal Access Link */}
            {currentUser ? (
              <Link
                to={
                  currentUser.role === 'admin' ? '/admin/dashboard' :
                  currentUser.role === 'faculty' ? '/faculty/dashboard' :
                  currentUser.role === 'researcher' ? '/researcher/dashboard' : '/student/dashboard'
                }
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy text-xs font-semibold shadow-xs"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            ) : (
              <Link
                to="/auth"
                className="px-3.5 py-1.5 rounded-xl bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy text-xs font-semibold shadow-xs"
              >
                Scholar Login
              </Link>
            )}

          </div>
        </div>

        {/* Expandable Search Input */}
        {isSearchOpen && (
          <div className="max-w-2xl mx-auto mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 animate-fade-in">
            <form onSubmit={(e) => { e.preventDefault(); if (searchQuery.trim()) window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`; }} className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                placeholder="Search university research, faculty, departments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-chanakya-navy dark:text-white"
              />
              <button type="submit" className="px-3 py-1.5 rounded-xl bg-chanakya-gold text-chanakya-navy font-bold text-xs">
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* 2. Dark Navy Navigation Bar matching Screenshot */}
      <nav className="w-full bg-[#002B49] text-white text-xs font-serif font-semibold border-b border-[#003b64] shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between">
          
          <div className="hidden lg:flex items-center space-x-8 py-3">
            <Link to="/about" className="hover:text-amber-300 transition-colors flex items-center gap-1">
              <span>About</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </Link>

            <a href="https://chanakyauniversity.edu.in/admissions/" target="_blank" rel="noopener noreferrer" className="hover:text-amber-300 transition-colors flex items-center gap-1">
              <span>Admission</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </a>

            <Link to="/research-areas" className="hover:text-amber-300 transition-colors flex items-center gap-1">
              <span>Academics</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </Link>

            <Link to="/publications" className="hover:text-amber-300 transition-colors flex items-center gap-1">
              <span>Research</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </Link>

            <a href="https://events.chanakyauniversity.edu.in" target="_blank" rel="noopener noreferrer" className="hover:text-amber-300 transition-colors">
              Events
            </a>

            <a href="https://chanakyauniversity.edu.in/virtual-tour/" target="_blank" rel="noopener noreferrer" className="hover:text-amber-300 transition-colors">
              Virtual Campus Tour
            </a>
          </div>

          {/* Right Menu Trigger */}
          <div className="flex items-center gap-4 py-3 ml-auto">
            <Link to="/members" className="text-amber-300 hover:underline hidden sm:inline">
              Faculty Directory
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center gap-1.5 text-white hover:text-amber-300 transition-colors uppercase font-sans font-bold text-xs"
            >
              <Menu className="w-4 h-4" />
              <span>MENU</span>
            </button>
          </div>

        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#001f35] border-t border-[#003b64] p-4 space-y-3 text-xs animate-fade-in font-sans">
            <Link to="/about" className="block py-1 text-white hover:text-amber-300">About Chanakya University</Link>
            <Link to="/research-areas" className="block py-1 text-white hover:text-amber-300">Six Constituent Academic Schools</Link>
            <Link to="/publications" className="block py-1 text-white hover:text-amber-300">Scholarly Publications Repository</Link>
            <Link to="/members" className="block py-1 text-white hover:text-amber-300">Verified Faculty & Guide Directory</Link>
            <a href="https://chanakyauniversity.edu.in/admissions/" target="_blank" rel="noopener noreferrer" className="block py-1 text-amber-300 font-semibold">Admissions 2026–27</a>
            <div className="pt-2 border-t border-[#003b64]">
              <span className="block text-[11px] text-slate-300 mb-2">Connect with Chanakya University:</span>
              <ChanakyaSocialFollow size="sm" variant="header" />
            </div>
          </div>
        )}
      </nav>

      {/* 3. Floating Sticky Tabs on Right Edge (Apply for UG / Apply for PG / Enquire now) */}
      <aside className="fixed right-0 top-1/3 z-40 hidden md:flex flex-col gap-1 items-end pointer-events-auto">
        <a
          href="https://chanakyauniversity.edu.in/admissions/"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[#D97706] hover:bg-[#B45309] text-white font-sans font-bold text-[11px] uppercase tracking-wider py-2.5 px-3 rounded-l-xl shadow-xl transition-all transform hover:-translate-x-1 flex items-center gap-1.5"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          <span>Apply for UG</span>
        </a>

        <a
          href="https://chanakyauniversity.edu.in/admissions/"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[#D97706] hover:bg-[#B45309] text-white font-sans font-bold text-[11px] uppercase tracking-wider py-2.5 px-3 rounded-l-xl shadow-xl transition-all transform hover:-translate-x-1 flex items-center gap-1.5"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          <span>Apply for PG</span>
        </a>

        <a
          href="https://chanakyauniversity.edu.in/contact-us/"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[#B45309] hover:bg-[#92400E] text-white font-sans font-bold text-[11px] uppercase tracking-wider py-2.5 px-3 rounded-l-xl shadow-xl transition-all transform hover:-translate-x-1 flex items-center gap-1.5"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          <span>Enquire now</span>
        </a>
      </aside>

      {/* 4. Floating Greetings Chatbot Card at Bottom Right (as in screenshot) */}
      <div className="fixed bottom-4 right-4 z-40">
        {!isChatOpen ? (
          <button
            onClick={() => setIsChatOpen(true)}
            className="flex items-center gap-2 p-2.5 pr-4 rounded-full bg-white dark:bg-chanakya-dark-surface border-2 border-amber-500 shadow-2xl hover:shadow-amber-500/20 transition-all text-xs text-chanakya-navy dark:text-white"
          >
            <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              🙏
            </div>
            <div className="text-left text-[11px] leading-tight">
              <span className="font-bold block">Namaste, Greetings!</span>
              <span className="text-chanakya-slate text-[10px]">How are you today?</span>
            </div>
          </button>
        ) : (
          <div className="w-72 sm:w-80 rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-700 shadow-2xl p-4 space-y-3 animate-scale-up text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-lg">🙏</span>
                <span className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">Chanakya Commons</span>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-chanakya-slate leading-relaxed">
              Welcome to Chanakya University's Research Commons. How can we guide your scholarly investigation?
            </p>

            <div className="space-y-1.5 pt-1">
              <Link
                to="/assistant"
                className="block p-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-chanakya-navy dark:text-white font-semibold transition-colors"
              >
                🤖 Ask AI Research Assistant
              </Link>
              <Link
                to="/members"
                className="block p-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-chanakya-navy dark:text-white font-semibold transition-colors"
              >
                🎓 Find Faculty Research Guide
              </Link>
              <Link
                to="/publications"
                className="block p-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-chanakya-navy dark:text-white font-semibold transition-colors"
              >
                📚 Search 3,400+ University Papers
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
