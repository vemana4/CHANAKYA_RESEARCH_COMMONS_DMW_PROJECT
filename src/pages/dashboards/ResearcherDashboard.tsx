import React from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { RoleBadge } from '../../components/common/RoleBadge';
import { PaperCard } from '../../components/papers/PaperCard';
import { 
  Microscope, 
  FolderPlus, 
  FileCode, 
  Bookmark, 
  Sparkles, 
  TrendingUp, 
  Share2, 
  PlusCircle, 
  ArrowRight,
  ExternalLink,
  BookOpen
} from 'lucide-react';

export const ResearcherDashboard: React.FC = () => {
  const { currentUser, papers, collections, trends } = useAppStore();

  const user = currentUser || {
    id: 'usr-researcher-001',
    name: 'Dr. Krishna Kurthkoti',
    role: 'researcher' as const,
    school: 'School of Biosciences' as const,
    department: 'Microbiology & Host-Pathogen Biology',
    designationOrProgram: 'Associate Professor & Senior Research Fellow',
    publicationCount: 24,
    citationCount: 680,
    hIndex: 14,
    followersCount: 0,
    followingCount: 0,
    researchInterests: ['Mycobacterial Physiology', 'Host-Pathogen Interactions', 'Metal Homeostasis', 'Antimicrobial Resistance'],
  };

  const quantumPapers = papers.filter(p => p.keywords.some(k => k.toLowerCase().includes('microbiology') || k.toLowerCase().includes('quantum') || k.toLowerCase().includes('structural')));
  const savedPapers = papers.filter(p => p.isSaved);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Researcher Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-chanakya-navy text-white p-6 sm:p-8 relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-indigo-500/10 to-transparent pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="flex items-center gap-2">
            <RoleBadge role="researcher" size="sm" />
            <span className="text-xs text-indigo-300 font-mono">Postdoctoral & Fellowship Workspace</span>
          </div>

          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
            {user.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {user.designationOrProgram} · <strong>{user.school}</strong>. Investigating topological persistence in quantum kernels and high-dimensional manifold learning.
          </p>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link
              to="/library/add"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all shadow-md"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Register Preprint or DOI</span>
            </Link>

            <Link
              to="/library/collections"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Curate Research Collection</span>
            </Link>

            <Link
              to="/community/create"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all"
            >
              <Share2 className="w-4 h-4" />
              <span>Initiate Academic Debate</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <span className="text-xs text-chanakya-slate">Authored Publications</span>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white mt-1">
            {user.publicationCount || 16}
          </p>
          <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mt-1">
            IOP, IEEE, Springer
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <span className="text-xs text-chanakya-slate">Global Citations</span>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white mt-1">
            {user.citationCount || 480}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
            Top 5% in department
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <span className="text-xs text-chanakya-slate">Personal Collections</span>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white mt-1">
            {collections.length}
          </p>
          <p className="text-[11px] text-chanakya-slate mt-1 font-mono">
            {savedPapers.length} saved papers
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <span className="text-xs text-chanakya-slate">Research Fellows</span>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white mt-1">
            {user.followersCount || 192}
          </p>
          <p className="text-[11px] text-chanakya-slate mt-1">
            Peer followers across CU
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (2 Cols): Focused Research Papers & Preprints */}
        <div className="lg:col-span-2 space-y-8">
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif font-bold text-lg sm:text-xl text-chanakya-navy dark:text-white">
                  Specialized Mathematics & Quantum Computing Literature
                </h2>
                <p className="text-xs text-chanakya-slate">
                  Topological data analysis, quantum kernels, and Riemannian geometry papers.
                </p>
              </div>
              <Link
                to="/search?q=quantum"
                className="text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline flex items-center gap-1"
              >
                <span>Search area</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {quantumPapers.map((paper) => (
                <PaperCard key={paper.id} paper={paper} showAddNotes={true} />
              ))}
            </div>
          </div>

          {/* Research Collections Overview */}
          <div className="space-y-4 pt-4 border-t border-chanakya-border dark:border-chanakya-dark-border">
            <div className="flex items-center justify-between">
              <h2 className="font-serif font-bold text-lg sm:text-xl text-chanakya-navy dark:text-white">
                Active Literature Collections
              </h2>
              <Link to="/library/collections" className="text-xs text-chanakya-blue dark:text-chanakya-gold hover:underline">
                Manage Collections →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {collections.map((col) => (
                <div key={col.id} className="p-4 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-chanakya-navy dark:text-white truncate">
                      {col.title}
                    </span>
                    <span className="text-[10px] font-mono bg-chanakya-soft-grey dark:bg-slate-800 px-2 py-0.5 rounded text-chanakya-slate">
                      {col.paperIds.length} papers
                    </span>
                  </div>
                  <p className="text-xs text-chanakya-slate line-clamp-2">
                    {col.description}
                  </p>
                  <div className="pt-2 flex items-center justify-between text-[11px] text-chanakya-slate border-t border-chanakya-border/60 dark:border-slate-800">
                    <span>Updated {col.updatedAt}</span>
                    <Link to={`/library/collections/${col.id}`} className="font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline">
                      Explore →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column: Research Tags & Topics */}
        <div className="space-y-6">
          
          {/* Research Tags */}
          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
              Curated Research Tags
            </h3>
            <p className="text-xs text-chanakya-slate">
              Active topics configured for automated preprint alerts and recommendations:
            </p>
            <div className="flex flex-wrap gap-2">
              {user.researchInterests.map((interest) => (
                <span
                  key={interest}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
                >
                  #{interest}
                </span>
              ))}
            </div>
            <Link
              to="/researcher/profile/edit"
              className="inline-block text-xs text-chanakya-blue dark:text-chanakya-gold hover:underline font-semibold"
            >
              Configure Research Areas →
            </Link>
          </div>

          {/* Department Spikes */}
          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Related Topic Growth
            </h3>
            <div className="space-y-3">
              {trends.slice(0, 3).map((trend) => (
                <div key={trend.id} className="p-2.5 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 text-xs space-y-1">
                  <div className="flex items-center justify-between font-semibold text-chanakya-navy dark:text-white">
                    <span className="truncate">{trend.name}</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-mono">+{trend.growthPercentage}%</span>
                  </div>
                  <p className="text-[11px] text-chanakya-slate">
                    {trend.paperCount} papers · {trend.category}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
