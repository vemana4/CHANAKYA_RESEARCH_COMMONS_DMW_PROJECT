import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { PaperCard } from '../../components/papers/PaperCard';
import { PostCard } from '../../components/posts/PostCard';
import { RoleBadge } from '../../components/common/RoleBadge';
import { 
  Search, 
  Sparkles, 
  Bookmark, 
  MessageSquare, 
  TrendingUp, 
  BookOpen, 
  Users, 
  ArrowRight, 
  PlusCircle, 
  Bot,
  GraduationCap
} from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, papers, posts, members, trends } = useAppStore();

  const user = currentUser || {
    name: 'Ananya Deshpande',
    role: 'student',
    school: 'School of Engineering',
    department: 'Computer Science & Engineering',
    designationOrProgram: 'B.Tech CSE (Year III)',
    researchInterests: ['Distributed Systems', 'Cloud Databases', 'Vector Search', 'Information Retrieval'],
  };

  const savedPapers = papers.filter((p) => p.isSaved);
  const recommendedPapers = papers.slice(0, 3);
  const suggestedFaculty = members.filter((m) => m.role === 'faculty').slice(0, 3);
  const recentPost = posts[0];

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-chanakya-navy via-chanakya-navy-light to-chanakya-blue text-white p-6 sm:p-8 relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-chanakya-gold/20 to-transparent pointer-events-none" />
        
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="flex items-center gap-2">
            <RoleBadge role="student" size="sm" />
            <span className="text-xs text-slate-300 font-mono">Chanakya Research Commons</span>
          </div>

          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
            Welcome back, {user.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Track scholarly literature in <strong>{user.department}</strong>, explore faculty research calls, and curate your data mining thesis collections.
          </p>

          {/* Quick Search Action */}
          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link
              to="/search"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all shadow-md"
            >
              <Search className="w-4 h-4" />
              <span>Unified Scholarly Search</span>
            </Link>

            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all"
            >
              <Bot className="w-4 h-4 text-chanakya-gold" />
              <span>Ask AI Research Assistant</span>
            </Link>

            <Link
              to="/community/create"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Publish Research Idea</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Saved Papers</span>
            <Bookmark className="w-4 h-4 text-chanakya-gold" />
          </div>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
            {savedPapers.length}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
            Active in 2 collections
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Followed Topics</span>
            <TrendingUp className="w-4 h-4 text-chanakya-blue" />
          </div>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
            4
          </p>
          <p className="text-[11px] text-chanakya-slate mt-1">
            GNNs, Bio, Privacy, TDA
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Faculty Connections</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
            {suggestedFaculty.length}
          </p>
          <p className="text-[11px] text-chanakya-slate mt-1">
            Mentors & Lab Guides
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Discussions</span>
            <MessageSquare className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
            {posts.length}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
            1 reply to your comment
          </p>
        </div>
      </div>

      {/* Main Grid: Recommended Papers & Sidebar Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (2 Cols): Recommended Papers & Recent Discussions */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Section: Recommended Papers */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif font-bold text-lg sm:text-xl text-chanakya-navy dark:text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-chanakya-gold" />
                  Recommended for Your Research
                </h2>
                <p className="text-xs text-chanakya-slate">
                  Selected using collaborative filtering based on your interests in Graph Neural Networks & Bioinformatics.
                </p>
              </div>
              <Link
                to="/recommendations"
                className="text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {recommendedPapers.map((paper) => (
                <PaperCard key={paper.id} paper={paper} />
              ))}
            </div>
          </div>

          {/* Section: Academic Discussions */}
          {recentPost && (
            <div className="space-y-4 pt-4 border-t border-chanakya-border dark:border-chanakya-dark-border">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-serif font-bold text-lg sm:text-xl text-chanakya-navy dark:text-white flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-chanakya-blue" />
                    Latest University Discussion
                  </h2>
                  <p className="text-xs text-chanakya-slate">
                    Engage with faculty research calls and student peer reviews.
                  </p>
                </div>
                <Link
                  to="/community"
                  className="text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline flex items-center gap-1"
                >
                  <span>Community feed</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <PostCard post={recentPost} />
            </div>
          )}

        </div>

        {/* Right Column: Suggested Faculty Advisors & Trending Topics */}
        <div className="space-y-6">
          
          {/* Suggested Mentors / Faculty */}
          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-chanakya-blue" />
              Suggested Faculty Guides
            </h3>
            <p className="text-xs text-chanakya-slate">
              Professors with matching data mining and biological research areas:
            </p>

            <div className="space-y-3">
              {suggestedFaculty.map((fac) => (
                <div key={fac.id} className="p-3 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 border border-chanakya-border/60 dark:border-slate-700 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={fac.avatar}
                      alt={fac.name}
                      className="w-9 h-9 rounded-full object-cover border border-chanakya-border shrink-0"
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/members/${fac.id}`}
                        className="font-semibold text-xs text-chanakya-navy dark:text-white hover:underline truncate block"
                      >
                        {fac.name}
                      </Link>
                      <p className="text-[11px] text-chanakya-slate truncate">
                        {fac.department}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {fac.researchInterests.slice(0, 2).map((interest) => (
                      <span key={interest} className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-chanakya-slate border border-slate-200 dark:border-slate-800">
                        {interest}
                      </span>
                    ))}
                  </div>
                  <div className="pt-1 flex items-center justify-between text-[11px]">
                    <span className="text-chanakya-slate font-mono">{fac.publicationCount} publications</span>
                    <Link
                      to={`/members/${fac.id}`}
                      className="font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline"
                    >
                      View Profile →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Trending Topics Widget */}
          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Trending at Chanakya
              </h3>
              <Link to="/trends" className="text-xs text-chanakya-blue dark:text-chanakya-gold hover:underline">
                All
              </Link>
            </div>

            <div className="space-y-2.5">
              {trends.slice(0, 4).map((trend) => (
                <Link
                  key={trend.id}
                  to={`/trends/${trend.id}`}
                  className="p-2.5 rounded-xl block hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-chanakya-navy dark:text-white truncate">
                      {trend.name}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-[11px] shrink-0 ml-2">
                      +{trend.growthPercentage}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-chanakya-slate mt-0.5">
                    <span>{trend.category}</span>
                    <span>·</span>
                    <span>{trend.paperCount} papers</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
