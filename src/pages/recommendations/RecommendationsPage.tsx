import React, { useEffect, useState } from 'react';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { PaperCard } from '../../components/papers/PaperCard';
import { RoleBadge } from '../../components/common/RoleBadge';
import { Link } from 'react-router-dom';
import { ResearchPaper, UserProfile } from '../../types';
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
  const [livePaperRecs, setLivePaperRecs] = useState<Array<{ paper: ResearchPaper; reason: string; algorithm: string; score: number }> | null>(null);
  const [liveMemberRecs, setLiveMemberRecs] = useState<Array<{ member: UserProfile; reason: string }> | null>(null);
  const [liveAlsoSaved, setLiveAlsoSaved] = useState<Array<{ paper: ResearchPaper; support_score: number; lift_score?: number; co_save_frequency: number }> | null>(null);

  const mapPaper = (p: any): ResearchPaper => ({
    id: p.id,
    title: p.title,
    abstract: p.abstract || '',
    authors: Array.isArray(p.authors) ? p.authors : ['Faculty Researcher'],
    publicationYear: p.year || 2025,
    journalOrConference: 'Chanakya University Repository',
    source: p.primary_source || 'arXiv',
    sources: p.sources || [p.primary_source || 'arXiv'],
    keywords: p.tags || [],
    citationCount: p.citation_count || 0,
    savedByCount: p.saved_by_count || 0,
    school: p.school || 'School of Engineering',
    department: p.department || 'Computer Science & Engineering',
    primaryTopic: 'Recommended Literature',
    url: p.pdf_url || (p.doi ? `https://doi.org/${p.doi}` : undefined),
    doi: p.doi,
    addedDate: '2026-11-22',
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getPaperRecommendations(6),
      api.getMemberRecommendations(3),
    ])
      .then(([pRecs, mRecs]) => {
        if (!active) return;
        const mappedPapers = (pRecs || []).map((r) => ({
          paper: mapPaper(r.paper),
          reason: r.reason,
          algorithm: r.algorithm,
          score: r.score,
        }));
        setLivePaperRecs(mappedPapers);
        setLiveMemberRecs(
          (mRecs || []).map((r) => ({
            member: {
              id: r.member.id,
              name: r.member.name || 'Scholar',
              email: '',
              role: r.member.role || 'faculty',
              school: r.member.school || 'School of Engineering',
              department: r.member.department || 'CSE',
              avatar:
                r.member.avatar ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(r.member.name || 'CU')}&background=002561&color=fff`,
              designationOrProgram: r.member.designation || 'Faculty',
              bio: '',
              joinedDate: '2026-11-22',
              researchInterests: r.member.research_interests || [],
              publicationCount: r.member.publications_count || 0,
              citationCount: 0,
              followersCount: 0,
              followingCount: 0,
            },
            reason: r.reason,
          }))
        );

        const anchorId = papers.find((p) => p.isSaved)?.id || mappedPapers[0]?.paper?.id || papers[0]?.id;
        if (anchorId) {
          api
            .getAlsoSavedPapers(anchorId, 3)
            .then((also) => {
              if (!active) return;
              setLiveAlsoSaved(
                (also || []).map((a) => ({
                  paper: mapPaper(a.paper),
                  support_score: a.support_score,
                  lift_score: a.lift_score,
                  co_save_frequency: a.co_save_frequency,
                }))
              );
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [refreshSeed]);

  const handleDismiss = (id: string) => {
    setDismissedIds([...dismissedIds, id]);
    api.submitRecommendationFeedback(id, 'dismiss').catch(() => {});
  };

  const handleRefresh = () => {
    setRefreshSeed(s => s + 1);
  };

  // Section A: Recommended Papers
  const recommendedPaperEntries = (
    livePaperRecs ||
    papers.map((paper, idx) => ({
      paper,
      reason:
        idx === 0
          ? 'Highly cited by School of Biosciences & Engineering cohorts'
          : 'Shares keywords with your research focus',
      algorithm: 'content_hybrid',
      score: 1,
    }))
  )
    .filter((entry) => !dismissedIds.includes(entry.paper.id))
    .slice(0, 4);

  // Section B: Recommended Researchers
  const recommendedMemberEntries = (
    liveMemberRecs ||
    members
      .filter((m) => m.id !== currentUser?.id)
      .map((member) => ({
        member,
        reason: `Overlapping focus in ${member.researchInterests[0] || member.department}`,
      }))
  )
    .filter((e) => !dismissedIds.includes(e.member.id))
    .slice(0, 3);

  // Section C: Members who saved this also saved
  const coSavedEntries =
    liveAlsoSaved && liveAlsoSaved.length > 0
      ? liveAlsoSaved
      : papers.slice(3, 6).map((paper) => ({
          paper,
          support_score: 0.25,
          lift_score: 1.4,
          co_save_frequency: 2,
        }));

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
          {recommendedPaperEntries.map(({ paper, reason, algorithm }) => (
            <div key={paper.id} className="relative group flex flex-col">
              <PaperCard paper={paper} />
              
              {/* Why Recommended Pill (F6 Requirement) */}
              <div className="mt-2 px-3 py-1.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 text-[11px] text-amber-900 dark:text-amber-200 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    Why recommended: {reason} <span className="font-mono opacity-75">[{algorithm}]</span>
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
          {recommendedMemberEntries.map(({ member: res, reason }) => (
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
                  <strong>Why matched:</strong> {reason}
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
            Association rule mining &amp; market-basket co-occurrence across university library collections.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {coSavedEntries.map(({ paper, support_score, lift_score, co_save_frequency }) => (
            <div key={paper.id} className="space-y-1.5">
              <PaperCard paper={paper} />
              <div className="px-3 py-1 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/40 text-[10px] font-mono text-indigo-800 dark:text-indigo-200">
                Co-saved: {co_save_frequency} · Support: {support_score} · Lift: {lift_score ?? 1.0}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
