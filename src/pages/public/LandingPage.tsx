import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { PaperCard } from '../../components/papers/PaperCard';
import { RoleBadge } from '../../components/common/RoleBadge';
import { 
  Search, 
  Sparkles, 
  ArrowRight, 
  BookOpen, 
  Users, 
  TrendingUp, 
  ShieldCheck, 
  GraduationCap, 
  Award, 
  Microscope,
  Bot,
  Building2,
  CheckCircle2,
  Bookmark,
  MapPin,
  ExternalLink
} from 'lucide-react';
import { UserRole } from '../../types';
import { UniversityNewsSection } from '../../components/news/UniversityNewsSection';
import { ChanakyaHeroCarousel } from '../../components/news/ChanakyaHeroCarousel';
import { ChanakyaAnnouncementTicker } from '../../components/news/ChanakyaAnnouncementTicker';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { papers, members, trends, currentUser } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/search');
    }
  };

  const handleQuickRole = (role: UserRole) => {
    if (currentUser?.role === role) {
      if (role === 'admin') navigate('/admin/dashboard');
      else if (role === 'faculty') navigate('/faculty/dashboard');
      else if (role === 'researcher') navigate('/researcher/dashboard');
      else navigate('/student/dashboard');
      return;
    }
    navigate(`/auth/${role}/login`);
  };

  return (
    <div className="space-y-12 animate-fade-in pb-12">
      
      {/* Official Hero Banner Carousel (Ascent Newsletter, CLaWS Space-Based Lake Monitoring) */}
      <ChanakyaHeroCarousel />

      {/* Continuous Scrolling Official Announcements Ticker */}
      <ChanakyaAnnouncementTicker />

      {/* Hero Section with Campus Background */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pb-24 border-b border-chanakya-border dark:border-chanakya-dark-border shadow-inner">
        {/* Campus Background Image with Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src="/chanakya-college.png"
            alt="Chanakya University Sitaram Jindal Administration Block"
            className="w-full h-full object-cover object-center filter brightness-95"
          />
          {/* Dual gradient overlay: Keeps the campus building architecture visibly identifiable while ensuring AAA text contrast */}
          <div className="absolute inset-0 bg-gradient-to-b from-chanakya-navy/85 via-chanakya-navy/75 to-chanakya-navy/92 dark:from-slate-950/92 dark:via-chanakya-navy/85 dark:to-slate-950/95" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 relative z-10">
          
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 dark:bg-white/10 backdrop-blur-md border border-white/25 text-xs font-semibold text-white shadow-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Chanakya University, Bangalore · Research Commons Platform</span>
          </div>

          <h1 className="font-serif font-extrabold text-3xl sm:text-5xl lg:text-6xl text-white tracking-tight max-w-4xl mx-auto leading-tight drop-shadow-md">
            Centralized Scholarly Discovery & Research Collaboration
          </h1>

          <p className="text-sm sm:text-base text-slate-100 max-w-2xl mx-auto leading-relaxed drop-shadow-xs">
            Bridging students, faculty advisors, and postdoctoral fellows. Discover external preprints, manage personal libraries, publish research calls, and track university analytics.
          </p>

          {/* Unified Search Bar */}
          <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto relative">
            <Search className="w-5 h-5 absolute left-4 top-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search papers, faculty, topics (e.g. Graph Neural Networks, Quantum Kernels)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-28 py-3.5 text-xs sm:text-sm bg-white/95 dark:bg-chanakya-dark-surface/95 backdrop-blur-md rounded-2xl border-2 border-white/80 dark:border-chanakya-dark-border focus:border-chanakya-gold text-chanakya-navy dark:text-white shadow-2xl focus:outline-none transition-all placeholder:text-slate-400"
            />
            <button
              type="submit"
              className="absolute right-2 top-2 px-4 py-2 rounded-xl text-xs font-bold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all shadow-md"
            >
              Search
            </button>
          </form>

          {/* Four Role Access Cards */}
          <div className="pt-8">
            <p className="text-xs font-bold uppercase tracking-wider text-chanakya-gold drop-shadow-xs mb-4">
              Select Your University Track for Tailored Workspace
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              
              <button
                onClick={() => handleQuickRole('student')}
                className="p-4 rounded-2xl bg-white/95 dark:bg-chanakya-dark-surface/90 backdrop-blur-md border border-white/50 dark:border-chanakya-dark-border hover:border-blue-400 hover:shadow-2xl hover:bg-white dark:hover:bg-chanakya-dark-surface transition-all text-left space-y-2 group"
              >
                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 w-fit group-hover:scale-105 transition-transform">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                  Student Scholar
                </h3>
                <p className="text-[11px] text-chanakya-slate dark:text-slate-300 line-clamp-2">
                  Find guides, save papers, join discussions, build portfolio.
                </p>
              </button>

              <button
                onClick={() => handleQuickRole('faculty')}
                className="p-4 rounded-2xl bg-white/95 dark:bg-chanakya-dark-surface/90 backdrop-blur-md border border-white/50 dark:border-chanakya-dark-border hover:border-amber-400 hover:shadow-2xl hover:bg-white dark:hover:bg-chanakya-dark-surface transition-all text-left space-y-2 group"
              >
                <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 w-fit group-hover:scale-105 transition-transform">
                  <Award className="w-5 h-5" />
                </div>
                <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400">
                  Faculty & Guide
                </h3>
                <p className="text-[11px] text-chanakya-slate dark:text-slate-300 line-clamp-2">
                  Broadcast RA calls, track citations, mentor research cohorts.
                </p>
              </button>

              <button
                onClick={() => handleQuickRole('researcher')}
                className="p-4 rounded-2xl bg-white/95 dark:bg-chanakya-dark-surface/90 backdrop-blur-md border border-white/50 dark:border-chanakya-dark-border hover:border-indigo-400 hover:shadow-2xl hover:bg-white dark:hover:bg-chanakya-dark-surface transition-all text-left space-y-2 group"
              >
                <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 w-fit group-hover:scale-105 transition-transform">
                  <Microscope className="w-5 h-5" />
                </div>
                <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                  Research Fellow
                </h3>
                <p className="text-[11px] text-chanakya-slate dark:text-slate-300 line-clamp-2">
                  Curate collections, register preprints, explore similar research.
                </p>
              </button>

              <button
                onClick={() => handleQuickRole('admin')}
                className="p-4 rounded-2xl bg-white/95 dark:bg-chanakya-dark-surface/90 backdrop-blur-md border border-white/50 dark:border-chanakya-dark-border hover:border-rose-400 hover:shadow-2xl hover:bg-white dark:hover:bg-chanakya-dark-surface transition-all text-left space-y-2 group"
              >
                <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 w-fit group-hover:scale-105 transition-transform">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400">
                  Administrator
                </h3>
                <p className="text-[11px] text-chanakya-slate dark:text-slate-300 line-clamp-2">
                  University bibliometrics, spam watchdog, institutional reports.
                </p>
              </button>

            </div>
          </div>

        </div>
      </section>


      {/* Institutional Statistics Row */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="p-5 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
            <p className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white font-mono">3,418+</p>
            <p className="text-xs text-chanakya-slate mt-1">Scholarly Papers Indexed</p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
            <p className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white font-mono">1,482</p>
            <p className="text-xs text-chanakya-slate mt-1">Students, Faculty & Fellows</p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
            <p className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white font-mono">6</p>
            <p className="text-xs text-chanakya-slate mt-1">Chanakya Academic Schools</p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
            <p className="font-serif font-bold text-3xl text-chanakya-navy dark:text-white font-mono">14,920</p>
            <p className="text-xs text-chanakya-slate mt-1">Library Annotations & Saves</p>
          </div>
        </div>
      </section>

      {/* Official Chanakya Pillars & Initiatives with Authentic Icons */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Global Engagement */}
          <a
            href="https://chanakyauniversity.edu.in/global-engagement/"
            target="_blank"
            rel="noopener noreferrer"
            className="p-6 rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border hover:border-amber-400 dark:hover:border-amber-400 shadow-xs hover:shadow-md transition-all flex items-start gap-4 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 p-2.5 shrink-0 border border-amber-200/60 dark:border-amber-800/60 group-hover:scale-105 transition-transform flex items-center justify-center">
              <img
                src="/official/icons/icon-global-engagement.png"
                alt="Global Engagement"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors flex items-center gap-1">
                <span>Global Engagement</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </h3>
              <p className="text-xs text-chanakya-slate leading-relaxed">
                International research consortia, bilateral university partnerships, and scholar exchange programs.
              </p>
            </div>
          </a>

          {/* Scholarships & Fellowships */}
          <a
            href="https://chanakyauniversity.edu.in/admissions/scholarships/"
            target="_blank"
            rel="noopener noreferrer"
            className="p-6 rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border hover:border-blue-400 dark:hover:border-blue-400 shadow-xs hover:shadow-md transition-all flex items-start gap-4 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 p-2.5 shrink-0 border border-blue-200/60 dark:border-blue-800/60 group-hover:scale-105 transition-transform flex items-center justify-center">
              <img
                src="/official/icons/icon-sholarship.png"
                alt="Scholarships & Fellowships"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors flex items-center gap-1">
                <span>Scholarships & Grants</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </h3>
              <p className="text-xs text-chanakya-slate leading-relaxed">
                Merit-based research stipends, ICMR grants, doctoral research fellowships, and institutional aid.
              </p>
            </div>
          </a>

          {/* Careers & Research Placement */}
          <a
            href="https://chanakyauniversity.edu.in/careers/"
            target="_blank"
            rel="noopener noreferrer"
            className="p-6 rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border hover:border-emerald-400 dark:hover:border-emerald-400 shadow-xs hover:shadow-md transition-all flex items-start gap-4 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 p-2.5 shrink-0 border border-emerald-200/60 dark:border-emerald-800/60 group-hover:scale-105 transition-transform flex items-center justify-center">
              <img
                src="/official/icons/icon-career.png"
                alt="Career & Innovation"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors flex items-center gap-1">
                <span>Careers & R&D Hub</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </h3>
              <p className="text-xs text-chanakya-slate leading-relaxed">
                Industry research placements, enterprise innovation labs, and academic faculty openings.
              </p>
            </div>
          </a>

          {/* Social Observatory & Sustainability */}
          <a
            href="https://chanakyauniversity.edu.in/centres/centre-for-sustainable-development/"
            target="_blank"
            rel="noopener noreferrer"
            className="p-6 rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border hover:border-cyan-400 dark:hover:border-cyan-400 shadow-xs hover:shadow-md transition-all flex items-start gap-4 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 p-2.5 shrink-0 border border-cyan-200/60 dark:border-cyan-800/60 group-hover:scale-105 transition-transform flex items-center justify-center">
              <img
                src="/official/icons/social-observatory-icon.png"
                alt="Social Observatory"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors flex items-center gap-1">
                <span>Social Observatory</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </h3>
              <p className="text-xs text-chanakya-slate leading-relaxed">
                Space-based lake monitoring (CLaWS), climate observation data, and sustainable development index.
              </p>
            </div>
          </a>

        </div>
      </section>

      {/* Happenings at Chanakya University (University News & Events with Photography) */}
      <UniversityNewsSection />

      {/* Featured University Publications */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
              Featured Research from Chanakya University
            </h2>
            <p className="text-xs text-chanakya-slate">
              Recent high-impact publications authored by faculty, research fellows, and student scholars.
            </p>
          </div>
          <Link
            to="/publications"
            className="text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline flex items-center gap-1"
          >
            <span>Explore all publications</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {papers.slice(0, 4).map((p) => (
            <PaperCard key={p.id} paper={p} />
          ))}
        </div>
      </section>

      {/* The 9 Architecture Subsystems (F1 to F9) Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-8 sm:p-10 space-y-6 shadow-card">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-chanakya-gold">
              Complete Subsystem Inventory
            </span>
            <h2 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
              Nine Integrated Research Pillars (F1–F9)
            </h2>
            <p className="text-xs text-chanakya-slate">
              Engineered according to the Data Mining & Warehousing Mini-Project specifications.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-xs">
            <div className="p-4 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 space-y-1.5 border border-chanakya-border/60">
              <span className="font-mono font-bold text-[10px] text-blue-600 block">F1 · Accounts & Profiles</span>
              <p className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">Role-Based Identity</p>
              <p className="text-chanakya-slate">Four separate logins, scholar badges, research interest tagging, and following.</p>
            </div>

            <div className="p-4 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 space-y-1.5 border border-chanakya-border/60">
              <span className="font-mono font-bold text-[10px] text-emerald-600 block">F2 · Posts & Discussions</span>
              <p className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">Academic Community</p>
              <p className="text-chanakya-slate">Feed filters, attached paper cards, upvotes, nested comments, and reporting.</p>
            </div>

            <div className="p-4 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 space-y-1.5 border border-chanakya-border/60">
              <span className="font-mono font-bold text-[10px] text-amber-600 block">F3 · Research Library</span>
              <p className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">Institutional Library</p>
              <p className="text-chanakya-slate">Themed collections, private notes, DOI/arXiv import, and reading history.</p>
            </div>

            <div className="p-4 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 space-y-1.5 border border-chanakya-border/60">
              <span className="font-mono font-bold text-[10px] text-indigo-600 block">F4 · External Content</span>
              <p className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">Scholarly Open Sources</p>
              <p className="text-chanakya-slate">arXiv, OpenAlex, Semantic Scholar, Curated RSS cards with source labels.</p>
            </div>

            <div className="p-4 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 space-y-1.5 border border-chanakya-border/60">
              <span className="font-mono font-bold text-[10px] text-chanakya-gold block">F5 · Centerpiece Search</span>
              <p className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">Unified Research Search</p>
              <p className="text-chanakya-slate">Four result panels, keyword vs. semantic search, filters, and merged duplicates.</p>
            </div>

            <div className="p-4 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 space-y-1.5 border border-chanakya-border/60">
              <span className="font-mono font-bold text-[10px] text-purple-600 block">F6 · Recommendations</span>
              <p className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">Smart Matchmaking</p>
              <p className="text-chanakya-slate">Papers by interest, mentor pairing, and co-save association patterns.</p>
            </div>

            <div className="p-4 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 space-y-1.5 border border-chanakya-border/60">
              <span className="font-mono font-bold text-[10px] text-rose-600 block">F7 · Trends & Monitoring</span>
              <p className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">Topic Spikes & Audits</p>
              <p className="text-chanakya-slate">Growth indicators, weekly charts, spike alerts, and moderator controls.</p>
            </div>

            <div className="p-4 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 space-y-1.5 border border-chanakya-border/60">
              <span className="font-mono font-bold text-[10px] text-teal-600 block">F8 · Research Assistant</span>
              <p className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">AI Scholarly Copilot</p>
              <p className="text-chanakya-slate">Conversation history, retrieved passages, citation numbers, and copy action.</p>
            </div>

            <div className="p-4 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 space-y-1.5 border border-chanakya-border/60">
              <span className="font-mono font-bold text-[10px] text-cyan-600 block">F9 · Institutional Analytics</span>
              <p className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">Admin Intelligence</p>
              <p className="text-chanakya-slate">Donut, line, bar charts, cross-school matrix, and client-side CSV downloads.</p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};
