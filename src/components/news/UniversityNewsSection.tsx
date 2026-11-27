import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Building2, 
  Calendar, 
  Globe, 
  ArrowRight, 
  Plus, 
  Edit3, 
  Trash2, 
  X, 
  ExternalLink, 
  Sparkles, 
  Share2, 
  Check, 
  ChevronRight,
  ShieldAlert,
  Image as ImageIcon
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { UniversityAnnouncement, NewsCategory } from '../../types';
import { PostNewsModal } from './PostNewsModal';
import { RichArticleContent } from '../common/RichArticleContent';

interface UniversityNewsSectionProps {
  showAdminControls?: boolean;
}

export const UniversityNewsSection: React.FC<UniversityNewsSectionProps> = ({
  showAdminControls = true
}) => {
  const { 
    announcements, 
    currentUser, 
    addAnnouncement, 
    updateAnnouncement, 
    deleteAnnouncement,
    syncOfficialNews
  } = useAppStore();

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedNews, setSelectedNews] = useState<UniversityAnnouncement | null>(null);
  const [editingNews, setEditingNews] = useState<UniversityAnnouncement | null>(null);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncToast, setSyncToast] = useState<{ count: number; time: string } | null>(null);

  const isAdmin = currentUser?.role === 'admin' && showAdminControls;

  const handleSyncOfficial = async () => {
    try {
      setIsSyncing(true);
      const res = await syncOfficialNews();
      setSyncToast({
        count: res?.total_announcements || announcements.length,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      setTimeout(() => setSyncToast(null), 4500);
    } catch (e) {
      console.error('Failed to sync official news:', e);
    } finally {
      setIsSyncing(false);
    }
  };

  // Filter announcements
  const filtered = announcements.filter(item => {
    if (activeCategory === 'All') return true;
    return item.category === activeCategory;
  });

  // Featured lead story (either explicitly marked or first item)
  const featured = filtered.find(a => a.is_featured) || filtered[0];
  const gridItems = filtered.filter(a => a.id !== featured?.id);

  const categories = [
    'All',
    'Global MoU & Partnership',
    'Research Milestone',
    'Academic Conference',
    'Research Publication',
    'Distinguished Lecture & IKS',
    'University Event',
    'Campus Milestone'
  ];

  const handleCreateOrUpdate = async (data: Partial<UniversityAnnouncement>) => {
    if (editingNews) {
      await updateAnnouncement(editingNews.id, data);
      setEditingNews(null);
    } else {
      await addAnnouncement(data);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteAnnouncement(id);
    setDeleteConfirmId(null);
    if (selectedNews?.id === id) setSelectedNews(null);
  };

  const handleCopy = (news: UniversityAnnouncement) => {
    const url = news.source_url || window.location.href;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <section className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-chanakya-border dark:border-chanakya-dark-border">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-chanakya-gold bg-chanakya-gold/10 dark:bg-chanakya-gold/20 px-2.5 py-0.5 rounded-full border border-chanakya-gold/30">
              Happenings at Chanakya University
            </span>
            <span className="text-xs text-chanakya-slate">Devanahalli Global Campus</span>
          </div>
          <h2 className="font-serif font-extrabold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
            University News, Milestones & Research Updates
          </h2>
          <p className="text-xs sm:text-sm text-chanakya-slate max-w-2xl">
            Live institutional dispatches, academic symposia, research laboratory breakthroughs, and strategic MoUs directly from university administration.
          </p>
        </div>

        {/* Action Buttons & Sync */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleSyncOfficial}
            disabled={isSyncing}
            title="Fetch latest verified dispatches and photos from chanakyauniversity.edu.in"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold shadow-xs transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 text-amber-600 dark:text-amber-400 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : '⚡ Sync Official Feed'}</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => {
                setEditingNews(null);
                setIsPostModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy font-semibold text-xs shadow-md hover:shadow-lg transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>+ Post University News</span>
            </button>
          )}

          <a
            href="https://chanakyauniversity.edu.in/happenings-at-cu/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline flex items-center gap-1.5 px-2 py-1"
          >
            <span>Official Happenings Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Sync Success Feedback Toast */}
      {syncToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between shadow-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Synchronized with chanakyauniversity.edu.in at {syncToast.time}:</strong> {syncToast.count} verified news dispatches and official event photographs are up-to-date.
            </span>
          </div>
          <button onClick={() => setSyncToast(null)} className="p-1 hover:opacity-75">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 ${
              activeCategory === cat
                ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy shadow-xs'
                : 'bg-white dark:bg-chanakya-dark-surface text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white border border-chanakya-border dark:border-slate-800'
            }`}
          >
            {cat === 'All' ? 'All Happenings' : cat}
          </button>
        ))}
      </div>

      {/* Lead / Featured Story Card */}
      {featured && (
        <div className="relative rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border overflow-hidden shadow-card group">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
            
            {/* Cover Photo */}
            <div className="lg:col-span-7 relative h-64 sm:h-80 lg:h-auto overflow-hidden bg-slate-900">
              <img
                src={featured.cover_image || '/chanakya-college.png'}
                alt={featured.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent lg:hidden" />
              
              {/* Category & Badge overlay */}
              <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-chanakya-gold text-chanakya-navy shadow-md">
                  ★ Featured Story
                </span>
                <span className="px-3 py-1 rounded-full text-[10px] font-semibold bg-white/90 dark:bg-slate-900/90 text-chanakya-navy dark:text-white backdrop-blur-md shadow-xs">
                  {featured.category}
                </span>
              </div>

              {featured.images && featured.images.length > 1 && (
                <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-xl bg-black/60 text-white text-[10px] font-semibold backdrop-blur-md flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>+{featured.images.length - 1} photos</span>
                </div>
              )}
            </div>

            {/* Content Details */}
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-xs text-chanakya-slate">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-chanakya-gold" />
                    {featured.published_date}
                  </span>
                  <span>·</span>
                  <span className="font-medium truncate">{featured.author_name || 'University Communications'}</span>
                </div>

                <h3 
                  onClick={() => setSelectedNews(featured)}
                  className="font-serif font-bold text-xl sm:text-2xl text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold transition-colors cursor-pointer leading-tight"
                >
                  {featured.title}
                </h3>

                <p className="text-xs sm:text-sm text-chanakya-text/80 dark:text-slate-300 line-clamp-3 leading-relaxed">
                  {featured.excerpt || featured.content}
                </p>
              </div>

              {/* Bottom Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-chanakya-border/60 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setSelectedNews(featured)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-chanakya-blue dark:text-chanakya-gold hover:underline"
                  >
                    <span>Read Full Story</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {featured.source_url && (
                    <a
                      href={featured.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-chanakya-navy hover:bg-chanakya-navy-light text-white text-xs font-semibold shadow-xs transition-all"
                    >
                      <span>View on Official Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {/* Admin Quick Actions */}
                {isAdmin && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setEditingNews(featured);
                        setIsPostModalOpen(true);
                      }}
                      title="Edit this news article"
                      className="p-1.5 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-chanakya-soft-grey dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(featured.id)}
                      title="Delete this news article"
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Grid of Other University News */}
      {gridItems.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {gridItems.map((news) => (
            <div
              key={news.id}
              className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Photo Thumbnail */}
                <div 
                  onClick={() => setSelectedNews(news)}
                  className="relative h-48 w-full overflow-hidden bg-slate-900 cursor-pointer"
                >
                  <img
                    src={news.cover_image || '/chanakya-college.png'}
                    alt={news.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/90 dark:bg-slate-900/90 text-chanakya-navy dark:text-white backdrop-blur-xs shadow-xs">
                      {news.category}
                    </span>
                  </div>
                  {news.images && news.images.length > 1 && (
                    <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/60 text-white text-[9px] font-semibold backdrop-blur-xs flex items-center gap-1">
                      <ImageIcon className="w-3 h-3" />
                      <span>+{news.images.length - 1}</span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-[11px] text-chanakya-slate">
                    <Calendar className="w-3 h-3 text-chanakya-gold" />
                    <span>{news.published_date}</span>
                  </div>

                  <h4
                    onClick={() => setSelectedNews(news)}
                    className="font-serif font-bold text-base text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold transition-colors cursor-pointer line-clamp-2"
                  >
                    {news.title}
                  </h4>

                  <p className="text-xs text-chanakya-text/80 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {news.excerpt || news.content}
                  </p>
                </div>
              </div>

              {/* Card Footer with Direct Official Link */}
              <div className="p-5 pt-0 flex items-center justify-between border-t border-chanakya-border/60 dark:border-slate-800/80 mt-2">
                <div className="flex items-center gap-3 pt-3">
                  <button
                    onClick={() => setSelectedNews(news)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-chanakya-blue dark:text-chanakya-gold hover:underline"
                  >
                    <span>Read Story</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  {news.source_url && (
                    <a
                      href={news.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-chanakya-blue dark:hover:text-chanakya-gold hover:underline"
                      title="Open authentic news story on chanakyauniversity.edu.in"
                    >
                      <span>Official Page</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1 pt-3">
                    <button
                      onClick={() => {
                        setEditingNews(news);
                        setIsPostModalOpen(true);
                      }}
                      title="Edit article"
                      className="p-1 rounded-md text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(news.id)}
                      title="Delete article"
                      className="p-1 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Full Story Reading Modal */}
      {selectedNews && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
          <div className="w-full max-w-3xl my-8 rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up max-h-[90vh] overflow-y-auto">
            
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between pb-3 border-b border-chanakya-border dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-chanakya-gold/20 text-chanakya-navy dark:text-chanakya-gold border border-chanakya-gold/30">
                  {selectedNews.category}
                </span>
                <span className="text-xs text-chanakya-slate">
                  {selectedNews.published_date}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopy(selectedNews)}
                  className="p-2 rounded-xl text-chanakya-slate hover:bg-chanakya-soft-grey dark:hover:bg-slate-800"
                  title="Share / Copy Link"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => setSelectedNews(null)}
                  className="p-2 rounded-xl text-chanakya-slate hover:bg-chanakya-soft-grey dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Headline */}
            <h2 className="font-serif font-extrabold text-2xl sm:text-3xl text-chanakya-navy dark:text-white leading-tight">
              {selectedNews.title}
            </h2>

            {/* Official Provenance Banner with Direct Link */}
            {selectedNews.source_url && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                  <span className="font-medium text-chanakya-navy dark:text-white">
                    Verified Chanakya University Dispatch · Synchronized from official university website
                  </span>
                </div>
                <a
                  href={selectedNews.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-chanakya-navy hover:bg-chanakya-navy-light text-white dark:bg-chanakya-gold dark:text-chanakya-navy text-xs font-bold shadow-xs transition-all shrink-0"
                >
                  <span>Open on Official Website</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {/* Author / Department Byline */}
            <div className="flex items-center justify-between text-xs text-chanakya-slate pt-1 pb-2">
              <span className="font-semibold text-chanakya-navy dark:text-white">
                Published by {selectedNews.author_name || 'Office of University Communications'}
              </span>
              <span>Devanahalli, Bengaluru</span>
            </div>

            {/* Lead Cover Photo */}
            <div className="rounded-2xl overflow-hidden max-h-96 w-full bg-slate-900 border border-chanakya-border dark:border-slate-800 shadow-md">
              <img
                src={selectedNews.cover_image || '/chanakya-college.png'}
                alt={selectedNews.title}
                className="w-full h-full object-cover max-h-96"
              />
            </div>

            {/* Article Content Paragraphs with Table & Link Rendering */}
            <div className="pt-2">
              <RichArticleContent content={selectedNews.content} />
            </div>

            {/* Attached Photo Gallery */}
            {selectedNews.images && selectedNews.images.length > 1 && (
              <div className="space-y-3 pt-4 border-t border-chanakya-border dark:border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-chanakya-slate flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-chanakya-blue" />
                  Additional Event Photographs ({selectedNews.images.length}):
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedNews.images.map((img, idx) => (
                    <div key={idx} className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                      <img src={img.url} alt={img.caption || `Photo ${idx + 1}`} className="w-full h-44 object-cover" />
                      {img.caption && (
                        <p className="p-2 text-[11px] text-chanakya-slate bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                          {img.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Official Source Link & Close */}
            <div className="pt-4 border-t border-chanakya-border dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              {selectedNews.source_url ? (
                <a
                  href={selectedNews.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-chanakya-navy hover:bg-chanakya-navy-light text-white text-xs font-bold shadow-md transition-all"
                >
                  <span>Open on Official University Website (chanakyauniversity.edu.in)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-chanakya-slate">Chanakya University Communications</span>
              )}

              <div className="flex items-center gap-2">
                <Link
                  to={`/news/${selectedNews.id}`}
                  onClick={() => setSelectedNews(null)}
                  className="px-4 py-2 rounded-xl bg-chanakya-soft-grey hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-chanakya-navy dark:text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  <span>Dedicated Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>

                <button
                  onClick={() => setSelectedNews(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-chanakya-navy dark:text-white text-xs font-semibold hover:bg-slate-300"
                >
                  Close
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                Delete News Story?
              </h3>
            </div>
            <p className="text-xs text-chanakya-slate leading-relaxed">
              Are you sure you want to permanently remove this news article from the main portal?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-chanakya-slate hover:bg-chanakya-soft-grey"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Post/Edit Modal */}
      <PostNewsModal
        isOpen={isPostModalOpen}
        onClose={() => {
          setIsPostModalOpen(false);
          setEditingNews(null);
        }}
        onSubmit={handleCreateOrUpdate}
        initialData={editingNews}
      />

    </section>
  );
};
