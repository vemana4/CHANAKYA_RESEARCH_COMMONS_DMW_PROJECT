import React, { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { PostCard } from '../../components/posts/PostCard';
import { 
  MessagesSquare, 
  PlusCircle, 
  Filter, 
  Sparkles, 
  TrendingUp, 
  Bookmark, 
  Users, 
  Search,
  FileText
} from 'lucide-react';

export const CommunityPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { posts, currentUser } = useAppStore();

  const [activeTab, setActiveTab] = useState<'all' | 'following' | 'popular' | 'saved'>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [searchFilter, setSearchFilter] = useState('');

  // Extract all unique tags
  const allTags = useMemo(() => {
    const set = new Set<string>();
    posts.forEach(p => p.tags.forEach(t => set.add(t)));
    return Array.from(set);
  }, [posts]);

  // Filtered posts
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesSearch = !searchFilter || 
        post.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
        post.content.toLowerCase().includes(searchFilter.toLowerCase()) ||
        post.authorName.toLowerCase().includes(searchFilter.toLowerCase());

      const matchesTag = selectedTag === 'all' || post.tags.includes(selectedTag);

      if (activeTab === 'following') {
        // Mock following filter
        return matchesSearch && matchesTag && post.authorRole === 'faculty';
      }
      if (activeTab === 'popular') {
        return matchesSearch && matchesTag && post.upvotes > 25;
      }
      if (activeTab === 'saved') {
        return matchesSearch && matchesTag && post.isSaved;
      }

      return matchesSearch && matchesTag;
    }).sort((a, b) => {
      if (activeTab === 'popular') return b.upvotes - a.upvotes;
      return 0; // default latest
    });
  }, [posts, searchFilter, selectedTag, activeTab]);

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
          <div className="p-12 text-center rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border space-y-3">
            <MessagesSquare className="w-10 h-10 text-chanakya-slate mx-auto opacity-60" />
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
              No Discussions Found
            </h3>
            <p className="text-xs text-chanakya-slate max-w-sm mx-auto">
              Be the first to publish a research question or share an interesting paper with your university cohort!
            </p>
            <Link
              to="/community/create"
              className="inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light"
            >
              Create New Discussion
            </Link>
          </div>
        )}
      </div>

    </div>
  );
};
