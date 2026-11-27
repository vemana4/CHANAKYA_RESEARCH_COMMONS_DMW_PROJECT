import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Calendar, 
  Clock, 
  Tag, 
  Share2, 
  Check, 
  Edit3, 
  Trash2, 
  Building2, 
  Bookmark,
  ExternalLink,
  Table as TableIcon,
  Image as ImageIcon
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { RichArticleContent } from '../../components/common/RichArticleContent';
import { UniversityAnnouncement } from '../../types';
import { api } from '../../services/api';
import { PostNewsModal } from '../../components/news/PostNewsModal';

export const NewsArticlePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { announcements, currentUser, deleteAnnouncement, updateAnnouncement } = useAppStore();

  const [article, setArticle] = useState<UniversityAnnouncement | null>(null);
  const [copied, setCopied] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    // 1. Check in store
    const found = announcements.find((a) => a.id === id);
    if (found) {
      setArticle(found);
    } else {
      // 2. Fetch from backend
      api.getAnnouncements()
        .then((data) => {
          const match = data.find((a) => a.id === id);
          if (match) {
            setArticle(match);
          }
        })
        .catch((err) => console.error('Failed to load article:', err));
    }
  }, [id, announcements]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDelete = async () => {
    if (!article) return;
    if (!window.confirm(`Are you sure you want to delete "${article.title}"?`)) return;

    try {
      setIsDeleting(true);
      await deleteAnnouncement(article.id);
      navigate('/');
    } catch (err) {
      console.error('Failed to delete announcement:', err);
      alert('Failed to delete article. Please try again.');
      setIsDeleting(false);
    }
  };

  if (!article) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <Building2 className="w-12 h-12 text-slate-300 mx-auto animate-pulse" />
        <h2 className="text-xl font-bold font-serif text-chanakya-navy dark:text-white">
          Loading Official News Story...
        </h2>
        <p className="text-xs text-chanakya-slate">
          Retrieving verified bulletin and publication records from Chanakya University.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-chanakya-blue hover:underline pt-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to University Homepage</span>
        </Link>
      </div>
    );
  }

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      
      {/* Top Breadcrumb & Navigation */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-chanakya-border dark:border-chanakya-dark-border">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to University News</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {/* Direct Redirection to Official University Portal */}
          {article.source_url && (
            <a
              href={article.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-chanakya-navy dark:bg-chanakya-gold text-white dark:text-chanakya-navy text-xs font-bold shadow-xs hover:opacity-90 transition-opacity"
            >
              <span>View on Official Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          {/* Share / Copy Link */}
          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-chanakya-dark-surface hover:bg-slate-50 text-xs font-medium text-chanakya-navy dark:text-white shadow-xs transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 font-semibold">Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-slate-400" />
                <span>Share</span>
              </>
            )}
          </button>

          {/* Admin Controls */}
          {isAdmin && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Article</span>
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Article Header */}
      <article className="space-y-6">
        
        {/* Category & Date Metadata */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-chanakya-slate">
          <span className="px-3 py-1 rounded-full font-bold bg-chanakya-navy text-white uppercase text-[10px] tracking-wide">
            {article.category}
          </span>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-chanakya-gold" />
            <span>{article.published_date}</span>
          </div>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span className="font-medium text-chanakya-navy dark:text-white">
            {article.author_name || 'University Communications'}
          </span>
          {article.author_role && (
            <span className="text-[11px] text-chanakya-slate">({article.author_role})</span>
          )}
        </div>

        {/* Provenance Alert with Direct Official Redirection */}
        {article.source_url && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
              <span className="font-medium text-chanakya-navy dark:text-white">
                Official Chanakya University Dispatch · Synchronized from university portal
              </span>
            </div>
            <a
              href={article.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-chanakya-navy hover:bg-chanakya-navy-light text-white text-xs font-bold shadow-xs shrink-0 transition-all"
            >
              <span>Read on chanakyauniversity.edu.in</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* Headline */}
        <h1 className="font-serif font-black text-2xl sm:text-4xl text-chanakya-navy dark:text-white tracking-tight leading-tight">
          {article.title}
        </h1>

        {/* Lead Excerpt */}
        {article.excerpt && (
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 font-serif italic border-l-4 border-chanakya-gold pl-4 py-1 leading-relaxed">
            {article.excerpt}
          </p>
        )}

        {/* Cover Photograph */}
        {article.cover_image && (
          <div className="rounded-3xl overflow-hidden border border-chanakya-border dark:border-chanakya-dark-border shadow-md max-h-[500px]">
            <img
              src={article.cover_image}
              alt={article.title}
              className="w-full h-full object-cover object-center"
            />
          </div>
        )}

        {/* Main Body with Tables, Links, and Photos rendered via RichArticleContent */}
        <div className="pt-4 pb-8 border-b border-chanakya-border dark:border-chanakya-dark-border">
          <RichArticleContent content={article.content} className="text-base" />
        </div>

        {/* Additional Photo Gallery (if images array exists) */}
        {article.images && article.images.length > 0 && (
          <div className="space-y-4 pt-4">
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-chanakya-gold" />
              <span>Event & Research Photographs ({article.images.length})</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {article.images.map((img, index) => (
                <div key={index} className="rounded-2xl overflow-hidden border border-chanakya-border dark:border-chanakya-dark-border shadow-xs group bg-slate-50 dark:bg-slate-900">
                  <img
                    src={img.url}
                    alt={img.caption || `Photo ${index + 1} from ${article.title}`}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {img.caption && (
                    <p className="p-2.5 text-[11px] text-chanakya-slate bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                      {img.caption}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Official University Callout Card */}
        {article.source_url && (
          <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-chanakya-border dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 mt-8">
            <div className="space-y-1 text-center sm:text-left">
              <h4 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                Official Chanakya University Dispatch
              </h4>
              <p className="text-xs text-chanakya-slate">
                This news dispatch and its verified photographic assets are archived from the official institutional portal.
              </p>
            </div>
            <a
              href={article.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-chanakya-navy hover:bg-chanakya-navy-light text-white text-xs font-bold shadow-md transition-all shrink-0"
            >
              <span>Open on Official University Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

      </article>

      {/* Edit Modal (when admin triggers Edit Article) */}
      {isEditModalOpen && (
        <PostNewsModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={async (data) => {
            if (article) {
              await updateAnnouncement(article.id, data);
              setArticle({ ...article, ...data });
              setIsEditModalOpen(false);
            }
          }}
          initialData={article}
        />
      )}

    </div>
  );
};
