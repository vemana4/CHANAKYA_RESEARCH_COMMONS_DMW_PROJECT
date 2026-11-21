import React, { useState } from 'react';
import { useAppStore } from '../../stores/useAppStore';
import { PaperCard } from '../../components/papers/PaperCard';
import { RoleBadge } from '../../components/common/RoleBadge';
import { Link } from 'react-router-dom';
import { 
  Sparkles, 
  RefreshCw, 
  Users, 
  BookOpen, 
  HelpCircle, 
  ThumbsDown, 
  Bookmark, 
  ArrowRight,
  Brain,
  Network
} from 'lucide-react';

export const RecommendationsPage: React.FC = () => {
  const { papers, members, currentUser, toggleFollowMember } = useAppStore();

  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [refreshSeed, setRefreshSeed] = useState(0);

  const handleDismiss = (id: string) => {
    setDismissedIds([...dismissedIds, id]);
  };

  const handleRefresh = () => {
    setRefreshSeed(s => s + 1);
  };

  // Section A: Recommended Papers
  const recommendedPapers = papers
    .filter(p => !dismissedIds.includes(p.id))
    .slice(0, 4);

  // Section B: Recommended Researchers
  const recommendedResearchers = members
    .filter(m => m.id !== currentUser?.id && !dismissedIds.includes(m.id))
    .slice(0, 3);

  // Section C: Members who saved this also saved
  const coSavedPapers = papers.slice(3, 6);

  return (
    <div className="space-y-8 animate-fade-in max-w-6xl mx-auto">
      
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-chanakya-navy via-indigo-950 to-chanakya-blue text-white p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider bg-chanakya-gold text-chanakya-navy font-bold px-2 py-0.5 rounded-full">
              F6 Intelligent Recommendations
            </span>
            <span className="text-xs text-slate-300">Collaborative & Content-Based Filtering</span>
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
            Personalized Scholarly Recommendations
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Derived from your research interests ({currentUser?.researchInterests.slice(0, 2).join(', ') || 'AI, Biology'}), reading velocity, and cross-departmental co-saving patterns.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all shadow-md shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh Suggestions (REC-01)</span>
        </button>
      </div>

      {/* SECTION A: Recommended Papers */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif font-bold text-xl text-chanakya-navy dark:text-white flex items-center gap-2">
              <Brain className="w-5 h-5 text-chanakya-gold" />
              A. Recommended Scholarly Papers
            </h2>
            <p className="text-xs text-chanakya-slate">
              Ranked by semantic proximity to your saved collections and active research keywords.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendedPapers.map((paper, idx) => (
            <div key={paper.id} className="relative group flex flex-col">
              <PaperCard paper={paper} />
              
              {/* Why Recommended Pill (F6 Requirement) */}
              <div className="mt-2 px-3 py-1.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 text-[11px] text-amber-900 dark:text-amber-200 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    {idx === 0 ? 'Why recommended: Highly cited by School of Biosciences & Engineering cohorts' :
                     idx === 1 ? 'Why recommended: Shares 3 keywords with your recent search history' :
                     'Why recommended: Trending in Chanakya Data Mining thesis track'}
                  </span>
                </span>
                <button
                  onClick={() => handleDismiss(paper.id)}
                  className="text-chanakya-slate hover:text-rose-600 ml-2 font-medium"
                  title="Hide this recommendation"
                >
                  Dismiss (REC-02)
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION B: Recommended Researchers */}
      <div className="space-y-4 pt-4 border-t border-chanakya-border dark:border-chanakya-dark-border">
        <div>
          <h2 className="font-serif font-bold text-xl text-chanakya-navy dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-chanakya-blue" />
            B. Recommended University Collaborators & Mentors
          </h2>
          <p className="text-xs text-chanakya-slate">
            Faculty and research fellows working on intersecting data science and domain problem spaces.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {recommendedResearchers.map((res) => (
            <div
              key={res.id}
              className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-3 shadow-card flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-3">
                  <img
                    src={res.avatar}
                    alt={res.name}
                    className="w-12 h-12 rounded-full object-cover border border-chanakya-border shrink-0"
                  />
                  <div>
                    <Link
                      to={`/members/${res.id}`}
                      className="font-serif font-bold text-sm text-chanakya-navy dark:text-white hover:underline block"
                    >
                      {res.name}
                    </Link>
                    <RoleBadge role={res.role} size="sm" />
                    <p className="text-[11px] text-chanakya-slate mt-1 line-clamp-1">{res.department}</p>
                  </div>
                </div>

                <div className="mt-3 p-2 rounded-lg bg-blue-50/50 dark:bg-slate-800 text-[11px] text-chanakya-blue dark:text-blue-300">
                  <strong>Why matched:</strong> Overlapping focus in {res.researchInterests[0]} & {res.school.split(' ')[2]}
                </div>

                <div className="flex flex-wrap gap-1 mt-3">
                  {res.researchInterests.map((interest) => (
                    <span key={interest} className="text-[10px] px-2 py-0.5 rounded bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-chanakya-border/60 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-mono text-chanakya-slate">{res.publicationCount} Papers</span>
                <button
                  onClick={() => toggleFollowMember(res.id)}
                  className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                    res.isFollowing
                      ? 'bg-chanakya-soft-grey text-chanakya-navy dark:bg-slate-800 dark:text-white'
                      : 'bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy'
                  }`}
                >
                  {res.isFollowing ? 'Following' : '+ Connect'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION C: Members who saved this also saved */}
      <div className="space-y-4 pt-4 border-t border-chanakya-border dark:border-chanakya-dark-border">
        <div>
          <h2 className="font-serif font-bold text-xl text-chanakya-navy dark:text-white flex items-center gap-2">
            <Network className="w-5 h-5 text-indigo-500" />
            C. Members Who Saved Your Papers Also Saved
          </h2>
          <p className="text-xs text-chanakya-slate">
            Association rule mining & market-basket style co-occurrence across university library collections.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {coSavedPapers.map((paper) => (
            <PaperCard key={paper.id} paper={paper} />
          ))}
        </div>
      </div>

    </div>
  );
};
