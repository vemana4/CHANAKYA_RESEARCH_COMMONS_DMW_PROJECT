import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { PostCard } from '../../components/posts/PostCard';
import { api } from '../../services/api';
import { CommunityPost } from '../../types';
import { 
  MessagesSquare, 
  PlusCircle, 
  Filter, 
  Sparkles, 
  TrendingUp, 
  Bookmark, 
  Users, 
  Search,
  FileText,
  Image as ImageIcon,
  GraduationCap,
  FlaskConical
} from 'lucide-react';

export const CommunityPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { posts, currentUser, followedTopics } = useAppStore();

  const [activeTab, setActiveTab] = useState<'all' | 'following' | 'popular' | 'saved'>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [liveFeedPosts, setLiveFeedPosts] = useState<CommunityPost[] | null>(null);

  useEffect(() => {
    if (activeTab === 'saved') {
      setLiveFeedPosts(null);
      return;
    }
    let active = true;
    const feedMode: 'personalized' | 'following' | 'popular' =
      activeTab === 'following' ? 'following' : activeTab === 'popular' ? 'popular' : 'personalized';
    api
      .getPosts(feedMode)
      .then((rows) => {
        if (!active || !Array.isArray(rows) || rows.length === 0) return;
        const mapped: CommunityPost[] = rows.map((r: any) => ({
          id: r.id,
          authorId: r.author_id || r.author?.id || 'usr-faculty-001',
          authorName: r.authorName || r.author?.name || 'Chanakya Scholar',
          authorRole: r.authorRole || r.author?.role || 'researcher',
          authorDept: r.authorDept || r.author?.department || 'Computer Science & Engineering',
          authorAvatar: r.authorAvatar || '',
          school: r.school || 'School of Engineering',
          createdAt: r.createdAt || r.created_at || 'Recent',
          title: r.title || '',
          content: r.content || '',
          contentType: r.contentType || 'discussion',
          tags: Array.isArray(r.tags) ? r.tags : [],
          images: r.images || [],
          attachedPaperId: r.attached_paper_id || r.attachedPaperId,
          externalLink: r.external_link || r.externalLink,
          upvotes: Number(r.upvotes || 0),
          hasUpvoted: Array.isArray(r.upvoted_by) && currentUser ? r.upvoted_by.includes(currentUser.id) : false,
          comments: Array.isArray(r.comments) ? r.comments : [],
        }));
        setLiveFeedPosts(mapped);
      })
      .catch(() => {
        if (active) setLiveFeedPosts(null);
      });
    return () => {
      active = false;
    };
  }, [activeTab, currentUser?.id, followedTopics.length]);

  const sourcePosts = useMemo(() => {
    if (activeTab === 'saved' || !liveFeedPosts || liveFeedPosts.length === 0) {
      return posts;
    }
    return liveFeedPosts;
  }, [activeTab, liveFeedPosts, posts]);

  // Extract all unique tags
  const allTags = useMemo(() => {
    const set = new Set<string>();
    sourcePosts.forEach(p => p.tags.forEach(t => set.add(t)));
    return Array.from(set);
  }, [sourcePosts]);

  // Filtered posts
  const filteredPosts = useMemo(() => {
    return sourcePosts.filter((post) => {
      const matchesSearch = !searchFilter || 
        post.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
        post.content.toLowerCase().includes(searchFilter.toLowerCase()) ||
        post.authorName.toLowerCase().includes(searchFilter.toLowerCase());

      const matchesTag = selectedTag === 'all' || post.tags.includes(selectedTag);

      if (activeTab === 'following' && (!liveFeedPosts || liveFeedPosts.length === 0)) {
        // Offline fallback filter when backend feed is unavailable
        return matchesSearch && matchesTag && (post.authorRole === 'faculty' || post.authorRole === 'researcher');
      }
      if (activeTab === 'popular') {
        return matchesSearch && matchesTag && post.upvotes >= 0;
      }
      if (activeTab === 'saved') {
        return matchesSearch && matchesTag && post.isSaved;
      }

      return matchesSearch && matchesTag;
    }).sort((a, b) => {
      if (activeTab === 'popular') return b.upvotes - a.upvotes;
      return 0; // preserve backend personalized ranking or latest order
    });
  }, [sourcePosts, liveFeedPosts, searchFilter, selectedTag, activeTab]);

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      
      {/* Community Header */}
      <div className="rounded-3xl bg-gradient-to-r from-chanakya-navy to-chanakya-blue text-white p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider bg-chanakya-gold text-chanakya-navy font-bold px-2 py-0.5 rounded-full">
              F2 Academic Discussions
            </span>
            <span className="text-xs text-slate-300">Scholarly Peer Review & Mentorship</span>
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
            Community Research Feed
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Collaborate on preprint interpretations, post research calls for student projects, and exchange methodology observations with Chanakya faculty.
          </p>
        </div>

        <div>
          <Link
            to="/community/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all shadow-md"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Discussion (POST-01)</span>
          </Link>
        </div>
      </div>

      {/* Quick Post Creation Card */}
      <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-4 shadow-card">
        <div className="flex items-center gap-3">
          <img
            src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'}
            alt="Avatar"
            className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <Link
            to="/community/create"
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-xs text-chanakya-slate hover:border-chanakya-blue/60 transition-colors flex items-center justify-between"
          >
            <span>Share research findings, lab updates, or call for student collaborators...</span>
            <span className="hidden sm:inline-block text-[11px] font-semibold text-chanakya-blue dark:text-chanakya-gold">
              Post +
            </span>
          </Link>
        </div>

        {/* Quick action buttons */}
        <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
          <Link
            to="/community/create"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors font-medium"
          >
            <ImageIcon className="w-4 h-4 text-emerald-600" />
            <span>Add Photos</span>
          </Link>
          <Link
            to="/community/create"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors font-medium"
          >
            <FileText className="w-4 h-4 text-blue-600" />
            <span>Attach Paper</span>
          </Link>
          <Link
            to="/community/create"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors font-medium"
          >
            <GraduationCap className="w-4 h-4 text-amber-600" />
            <span>Collaboration Call</span>
          </Link>
          <Link
            to="/community/create"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors font-medium"
          >
            <FlaskConical className="w-4 h-4 text-purple-600" />
            <span>Project Update</span>
          </Link>
        </div>
      </div>

      {/* Feed Filters Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          
          {/* Feed Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                activeTab === 'all'
                  ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                  : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy'
              }`}
            >
              For You / Latest
            </button>

            <button
              onClick={() => setActiveTab('following')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                activeTab === 'following'
                  ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                  : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy'
              }`}
            >
              Following Mentors
            </button>

            <button
              onClick={() => setActiveTab('popular')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                activeTab === 'popular'
                  ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                  : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy'
              }`}
            >
              Most Upvoted
            </button>

            <button
              onClick={() => setActiveTab('saved')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors flex items-center gap-1 ${
                activeTab === 'saved'
                  ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                  : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy'
              }`}
            >
              <Bookmark className="w-3 h-3" />
              <span>Saved Posts</span>
            </button>
          </div>

          {/* Quick Search */}
          <div className="flex items-center gap-2 flex-1 max-w-xs">
            <Search className="w-4 h-4 text-chanakya-slate" />
            <input
              type="text"
              placeholder="Search discussions by keyword..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full text-xs bg-chanakya-soft-grey dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-transparent focus:border-chanakya-blue text-chanakya-text dark:text-white focus:outline-none"
            />
          </div>

        </div>

        {/* Tags Row */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
          <span className="text-chanakya-slate text-[11px] font-semibold mr-1">Filter by Tag:</span>
          <button
            onClick={() => setSelectedTag('all')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
              selectedTag === 'all'
                ? 'bg-chanakya-navy text-white dark:bg-white dark:text-chanakya-navy font-bold'
                : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy'
            }`}
          >
            All Tags
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                selectedTag === tag
                  ? 'bg-chanakya-blue text-white font-bold'
                  : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>

      {/* Post List */}
      <div className="space-y-5">
        {filteredPosts.length > 0 ? (
          filteredPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))
        ) : (
          <div className="p-12 text-center rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-800 space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-chanakya-soft-grey dark:bg-slate-800 flex items-center justify-center mx-auto text-chanakya-gold shadow-xs">
              <MessagesSquare className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
                No Research Discussions Found
              </h3>
              <p className="text-xs text-chanakya-slate max-w-md mx-auto leading-relaxed">
                Connect with faculty mentors, publish research announcements, post student collaboration opportunities, or share preprints across the university cohort.
              </p>
            </div>
            <Link
              to="/community/create"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy shadow-md transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Start an Academic Discussion</span>
            </Link>
          </div>
        )}
      </div>

    </div>
  );
};
