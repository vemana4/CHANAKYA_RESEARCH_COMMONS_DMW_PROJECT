import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CommunityPost, PostContentType } from '../../types';
import { useAppStore } from '../../stores/useAppStore';
import { RoleBadge } from '../common/RoleBadge';
import { PostImageGallery } from './PostImageGallery';
import { 
  ThumbsUp, 
  MessageSquare, 
  Share2, 
  Bookmark, 
  MoreHorizontal, 
  CornerDownRight, 
  Trash2, 
  Flag, 
  Check, 
  FileText,
  Send,
  ExternalLink,
  Eye,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Download,
  Users,
  BookOpen,
  Bell,
  Sparkles,
  Calendar,
  Award,
  TrendingUp,
  Clock
} from 'lucide-react';

interface PostCardProps {
  post: CommunityPost;
  compact?: boolean;
}

// ---------------------------------------------------------------------------
// Helper: Fallback Initials Avatar
// ---------------------------------------------------------------------------
const AuthorAvatar: React.FC<{
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  isVerified?: boolean;
}> = ({ src, name, size = 'md', isVerified = false }) => {
  const [imageError, setImageError] = useState(false);

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-13 h-13 text-base',
  }[size];

  const initials = name
    .split(' ')
    .map(p => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'CU';

  return (
    <div className="relative shrink-0">
      {!imageError && src ? (
        <img
          src={src}
          alt={name}
          onError={() => setImageError(true)}
          className={`${sizeClasses} rounded-full object-cover ring-2 ring-chanakya-border dark:ring-slate-700 hover:ring-chanakya-gold/70 transition-all shadow-xs`}
        />
      ) : (
        <div
          className={`${sizeClasses} rounded-full bg-gradient-to-br from-chanakya-navy to-chanakya-blue text-white font-serif font-bold flex items-center justify-center ring-2 ring-chanakya-border dark:ring-slate-700 shadow-xs`}
        >
          {initials}
        </div>
      )}
      {isVerified && (
        <span 
          className="absolute -bottom-0.5 -right-0.5 p-0.5 bg-white dark:bg-slate-900 rounded-full text-blue-600 dark:text-blue-400 shadow-xs" 
          title="Verified Faculty / Researcher"
        >
          <CheckCircle2 className="w-3.5 h-3.5 fill-blue-600 text-white dark:fill-blue-400 dark:text-slate-900" />
        </span>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Helper: Content Type Badges
// ---------------------------------------------------------------------------
const ContentTypePill: React.FC<{ 
  type?: PostContentType; 
  title: string; 
  slots?: number;
  hasPaper?: boolean;
}> = ({ type, title, slots, hasPaper }) => {
  // Infer type if not explicitly tagged
  let resolvedType = type;
  if (!resolvedType) {
    const lower = title.toLowerCase();
    if (lower.includes('collaborat') || lower.includes('ra') || lower.includes('hiring') || lower.includes('slot')) {
      resolvedType = 'collaboration';
    } else if (hasPaper || lower.includes('paper') || lower.includes('publication') || lower.includes('journal')) {
      resolvedType = 'publication';
    } else if (lower.includes('grant') || lower.includes('fund') || lower.includes('fellowship')) {
      resolvedType = 'funding';
    } else if (lower.includes('workshop') || lower.includes('symposium') || lower.includes('conference')) {
      resolvedType = 'event';
    } else if (lower.includes('announc') || lower.includes('launch') || lower.includes('release')) {
      resolvedType = 'announcement';
    } else {
      resolvedType = 'discussion';
    }
  }

  const configs: Record<PostContentType, { label: string; icon: any; className: string }> = {
    collaboration: {
      label: slots ? `Student Collaboration (${slots} Slots Open)` : 'Collaboration Opportunity',
      icon: Users,
      className: 'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
    },
    publication: {
      label: 'Scholarly Publication',
      icon: BookOpen,
      className: 'bg-blue-50 text-blue-800 border-blue-200/80 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60',
    },
    announcement: {
      label: 'Research Announcement',
      icon: Bell,
      className: 'bg-indigo-50 text-indigo-800 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60',
    },
    project_update: {
      label: 'Project Milestone',
      icon: Sparkles,
      className: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
    },
    event: {
      label: 'Academic Event & Workshop',
      icon: Calendar,
      className: 'bg-purple-50 text-purple-800 border-purple-200/80 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60',
    },
    funding: {
      label: 'Grant & Funding Opportunity',
      icon: Award,
      className: 'bg-amber-100/70 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/60',
    },
    discussion: {
      label: 'Academic Inquiry',
      icon: MessageSquare,
      className: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    },
  };

  const current = configs[resolvedType] || configs.discussion;
  const Icon = current.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shadow-2xs tracking-wide ${current.className}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>{current.label}</span>
    </span>
  );
};

// ---------------------------------------------------------------------------
// Main Component: PostCard
// ---------------------------------------------------------------------------
export const PostCard: React.FC<PostCardProps> = ({ post, compact = false }) => {
  const navigate = useNavigate();
  const { 
    currentUser, 
    toggleUpvotePost, 
    toggleSavePost, 
    sharePost,
    deletePost, 
    reportPost, 
    addComment, 
    addReply,
    deleteComment
  } = useAppStore();

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Spam or inappropriate scholarly content');
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  const isAuthor = currentUser?.id === post.authorId;
  const isAdmin = currentUser?.role === 'admin';
  const canDelete = isAuthor || isAdmin;
  const canDeleteComment = (authorId: string) =>
    Boolean((currentUser && (currentUser.id === authorId || isAuthor || isAdmin)) || (!currentUser && authorId === 'guest-scholar'));

  // Auto-calculated or provided views
  const estimatedViews = post.viewsCount || (post.upvotes * 7 + (post.comments?.length || 0) * 12 + (post.shares || 0) * 5 + 48);

  // Character limit for collapsible content
  const CONTENT_CHAR_LIMIT = compact ? 160 : 260;
  const isLongContent = post.content.length > CONTENT_CHAR_LIMIT;
  const displayContent = isLongContent && !isExpanded 
    ? post.content.slice(0, CONTENT_CHAR_LIMIT) + '...' 
    : post.content;

  // Click away to close dropdown menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (commentText.trim()) {
      addComment(post.id, commentText.trim());
      setCommentText('');
      setShowComments(true);
    }
  };

  const handleAddReply = (commentId: string) => {
    const text = replyTextMap[commentId];
    if (text && text.trim()) {
      addReply(post.id, commentId, text.trim());
      setReplyTextMap(prev => ({ ...prev, [commentId]: '' }));
      setActiveReplyId(null);
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/community/${post.id}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    sharePost(post.id);
    setCopied(true);
    setShowMenu(false);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleReport = () => {
    reportPost(post.id, reportReason);
    setShowReportModal(false);
  };

  const handleTagClick = (e: React.MouseEvent, tag: string) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/search?q=${encodeURIComponent(tag)}`);
  };

  return (
    <article className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-slate-200/90 dark:border-slate-800/80 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 relative group overflow-hidden">
      
      {/* 1. Header: Author & Options */}
      <div className="flex items-start justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <Link to={`/members/${post.authorId}`} className="group/avatar block shrink-0" aria-label={`View profile of ${post.authorName}`}>
            <AuthorAvatar 
              src={post.authorAvatar} 
              name={post.authorName} 
              isVerified={post.isVerified ?? (post.authorRole === 'faculty' || post.authorRole === 'researcher')} 
            />
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Link 
                to={`/members/${post.authorId}`}
                className="font-semibold text-sm sm:text-base text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold transition-colors truncate"
              >
                {post.authorName}
              </Link>
              <RoleBadge role={post.authorRole} size="sm" />
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
              <span className="truncate max-w-[200px] sm:max-w-xs">{post.authorDept}</span>
              <span className="opacity-50">•</span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                <Clock className="w-3 h-3 opacity-70" />
                {post.createdAt}
              </span>
            </div>
          </div>
        </div>

        {/* 3-Dot Actions Menu */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 rounded-xl text-slate-400 hover:text-chanakya-navy dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-chanakya-blue/30"
            aria-label="More options for this post"
            aria-haspopup="true"
            aria-expanded={showMenu}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {showMenu && (
            <div 
              className="absolute right-0 mt-1 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-30 animate-fade-in"
              role="menu"
            >
              <button
                onClick={handleCopyLink}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                role="menuitem"
              >
                <Share2 className="w-3.5 h-3.5 text-slate-400" />
                <span>{copied ? 'Link Copied!' : 'Copy Post Link'}</span>
              </button>

              <button
                onClick={() => {
                  toggleSavePost(post.id);
                  setShowMenu(false);
                }}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                role="menuitem"
              >
                <Bookmark className={`w-3.5 h-3.5 ${post.isSaved ? 'text-chanakya-gold fill-current' : 'text-slate-400'}`} />
                <span>{post.isSaved ? 'Remove from Saved' : 'Save to Library'}</span>
              </button>

              <button
                onClick={() => {
                  navigate(`/search?q=${encodeURIComponent(post.authorName)}`);
                  setShowMenu(false);
                }}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                role="menuitem"
              >
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <span>View Author's Works</span>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

              <button
                onClick={() => {
                  setShowReportModal(true);
                  setShowMenu(false);
                }}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 flex items-center gap-2.5 transition-colors"
                role="menuitem"
              >
                <Flag className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Report Content</span>
              </button>

              {canDelete && (
                <button
                  onClick={() => {
                    deletePost(post.id);
                    setShowMenu(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5 transition-colors"
                  role="menuitem"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  <span>Delete Post</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. Content Type Pill */}
      <div className="mb-2.5">
        <ContentTypePill 
          type={post.contentType} 
          title={post.title} 
          slots={post.collaborationSlots} 
          hasPaper={Boolean(post.attachedPaper || post.attachedPaperId)} 
        />
      </div>

      {/* 3. Post Title */}
      <h3 className="font-serif font-bold text-base sm:text-lg text-chanakya-navy dark:text-white leading-snug mb-2.5 tracking-tight group-hover:text-chanakya-blue dark:group-hover:text-chanakya-gold transition-colors">
        <Link to={`/community/${post.id}`} className="hover:underline">
          {post.title}
        </Link>
      </h3>

      {/* 4. Post Content with Read More / Read Less */}
      <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
        <p className="whitespace-pre-line">{displayContent}</p>
        {isLongContent && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline focus:outline-none"
          >
            <span>{isExpanded ? 'Show less' : 'Read full post'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* 4.5 Image Gallery (Feed Photos) */}
      <PostImageGallery images={post.images} title={post.title} />

      {/* 5. Attached Scholarly Paper Preview Card */}
      {post.attachedPaper && (
        <div className="mb-4 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 p-3.5 sm:p-4 hover:border-chanakya-blue/40 dark:hover:border-chanakya-gold/40 transition-all shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-blue-100/80 dark:bg-slate-700 text-chanakya-navy dark:text-blue-300 shrink-0 shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-chanakya-blue dark:text-chanakya-gold">
                  Attached Scholarly Paper
                </span>
                {post.attachedPaper.citationCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.2 rounded-full bg-blue-100/70 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                    <TrendingUp className="w-2.5 h-2.5" />
                    {post.attachedPaper.citationCount} Citations
                  </span>
                )}
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  {post.attachedPaper.source || (post.attachedPaper.sources && post.attachedPaper.sources[0]) || 'arXiv'}
                </span>
              </div>

              <Link
                to={`/papers/${post.attachedPaper.id}`}
                className="block font-serif font-bold text-xs sm:text-sm text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold transition-colors leading-snug truncate"
                title={post.attachedPaper.title}
              >
                {post.attachedPaper.title}
              </Link>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                {Array.isArray(post.attachedPaper.authors) 
                  ? post.attachedPaper.authors.slice(0, 3).join(', ') + (post.attachedPaper.authors.length > 3 ? ' et al.' : '')
                  : post.attachedPaper.authors} 
                {' · '} 
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {post.attachedPaper.publicationYear || 2026}
                </span>
                {post.attachedPaper.journalOrConference ? ` · ${post.attachedPaper.journalOrConference}` : ''}
              </p>

              {/* Actions row */}
              <div className="mt-2.5 flex items-center gap-2.5 flex-wrap pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                <Link
                  to={`/papers/${post.attachedPaper.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline"
                >
                  <span>View Details</span>
                  <span className="text-xs">→</span>
                </Link>

                {post.attachedPaper.url && (
                  <a
                    href={post.attachedPaper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-chanakya-navy dark:text-slate-400 dark:hover:text-white transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>PDF / Source</span>
                  </a>
                )}

                {post.attachedPaper.doi && (
                  <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 ml-auto truncate max-w-[140px]">
                    DOI: {post.attachedPaper.doi}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. External Link Preview */}
      {post.externalLink && (
        <a
          href={post.externalLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-chanakya-blue dark:text-chanakya-gold hover:underline font-medium mb-3.5 p-2 rounded-lg bg-blue-50/50 dark:bg-slate-800/40 border border-blue-100 dark:border-slate-700/60 max-w-full truncate"
        >
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{post.externalLink}</span>
        </a>
      )}

      {/* 7. Research Topic Tags */}
      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {post.tags.map((tag) => (
            <button
              key={tag}
              onClick={(e) => handleTagClick(e, tag)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium transition-colors hover:text-chanakya-navy dark:hover:text-chanakya-gold focus:outline-none"
              title={`Explore research tagged with #${tag}`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {/* 8. Bottom Action Bar */}
      <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Upvote Button */}
          <button
            onClick={() => toggleUpvotePost(post.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
              post.hasUpvoted
                ? 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-chanakya-navy dark:hover:text-white'
            }`}
            aria-label={`${post.hasUpvoted ? 'Remove upvote' : 'Upvote post'}. Current count: ${post.upvotes}`}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${post.hasUpvoted ? 'fill-current' : ''}`} />
            <span>{post.upvotes}</span>
          </button>

          {/* Comment Toggle Button */}
          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-300 hover:text-chanakya-navy dark:hover:text-white font-medium"
            aria-expanded={showComments}
            aria-label={`${post.comments?.length || 0} comments. Click to toggle discussion drawer`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{post.comments?.length || 0} {post.comments?.length === 1 ? 'Comment' : 'Comments'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Estimated Views */}
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 mr-1" title="Scholarly views">
            <Eye className="w-3.5 h-3.5" />
            <span>{estimatedViews}</span>
          </span>

          {/* Bookmark Post */}
          <button
            onClick={() => toggleSavePost(post.id)}
            className={`p-2 rounded-xl transition-all ${
              post.isSaved 
                ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-chanakya-gold' 
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-chanakya-navy dark:hover:text-white'
            }`}
            title={post.isSaved ? 'Saved in library' : 'Save post to private library'}
            aria-label={post.isSaved ? 'Remove from saved' : 'Save post'}
          >
            <Bookmark className={`w-4 h-4 ${post.isSaved ? 'fill-current' : ''}`} />
          </button>

          {/* Share with Count & Toast Feedback */}
          <button
            onClick={handleCopyLink}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all relative font-medium ${
              copied
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-chanakya-navy dark:text-slate-400 dark:hover:text-white'
            }`}
            title="Share / copy post link"
            aria-label={`Share post. Current shares: ${post.shares || 0}`}
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 animate-scale-up" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span>{post.shares || 0}</span>
          </button>
        </div>
      </div>

      {/* 9. Expandable Threaded Comments Drawer */}
      {showComments && (
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3.5 animate-fade-in">
          
          {/* Add Comment Input Form */}
          <form onSubmit={handleAddComment} className="flex gap-2.5 items-center">
            <input
              type="text"
              placeholder="Write an academic response or question..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="flex-1 text-xs sm:text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-chanakya-blue/30 focus:border-chanakya-blue transition-all"
            />
            <button
              type="submit"
              disabled={!commentText.trim()}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy disabled:opacity-50 transition-all flex items-center gap-1.5 shrink-0 shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Comment</span>
            </button>
          </form>

          {!currentUser && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-1">
              Commenting as <span className="font-semibold text-slate-700 dark:text-slate-200">Visiting Scholar</span> ·{' '}
              <Link to="/auth" className="text-chanakya-blue hover:underline font-medium">
                Sign in
              </Link>{' '}
              to post with your university profile.
            </p>
          )}

          {/* Comment Thread Items */}
          <div className="space-y-3 pt-1">
            {post.comments && post.comments.length > 0 ? (
              post.comments.map((comm) => (
                <div key={comm.id} className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 space-y-2 border border-slate-100 dark:border-slate-800/60">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <AuthorAvatar src={comm.authorAvatar} name={comm.authorName} size="sm" />
                      <span className="font-semibold text-chanakya-navy dark:text-white">
                        {comm.authorName}
                      </span>
                      <RoleBadge role={comm.authorRole} size="sm" showIcon={false} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                        {comm.timestamp}
                      </span>
                      {canDeleteComment(comm.authorId) && (
                        <button
                          type="button"
                          onClick={() => deleteComment(post.id, comm.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          title="Delete comment"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 pl-10 leading-relaxed">
                    {comm.content}
                  </p>

                  {/* Reply Action */}
                  <div className="pl-10 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    <button
                      onClick={() => setActiveReplyId(activeReplyId === comm.id ? null : comm.id)}
                      className="hover:text-chanakya-blue dark:hover:text-chanakya-gold font-medium flex items-center gap-1 transition-colors"
                    >
                      <CornerDownRight className="w-3 h-3" />
                      Reply
                    </button>
                  </div>

                  {/* Nested Replies */}
                  {comm.replies && comm.replies.length > 0 && (
                    <div className="ml-10 mt-2 space-y-2.5 border-l-2 border-slate-200 dark:border-slate-700 pl-3">
                      {comm.replies.map((reply) => (
                        <div key={reply.id} className="text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <AuthorAvatar src={reply.authorAvatar} name={reply.authorName} size="sm" />
                              <span className="font-semibold text-chanakya-navy dark:text-white text-[11px]">
                                {reply.authorName}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-400 font-mono">
                                {reply.timestamp}
                              </span>
                              {canDeleteComment(reply.authorId) && (
                                <button
                                  type="button"
                                  onClick={() => deleteComment(post.id, reply.id)}
                                  className="p-0.5 rounded text-slate-400 hover:text-rose-600 transition-colors"
                                  title="Delete reply"
                                  aria-label="Delete reply"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 pl-8 leading-relaxed">
                            {reply.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Reply Input Box */}
                  {activeReplyId === comm.id && (
                    <div className="ml-10 mt-2.5 flex gap-2">
                      <input
                        type="text"
                        placeholder={`Reply to ${comm.authorName}...`}
                        value={replyTextMap[comm.id] || ''}
                        onChange={(e) => setReplyTextMap(prev => ({ ...prev, [comm.id]: e.target.value }))}
                        className="flex-1 text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-chanakya-blue"
                      />
                      <button
                        onClick={() => handleAddReply(comm.id)}
                        className="px-3 py-1.5 text-xs font-semibold bg-chanakya-blue text-white rounded-lg hover:bg-chanakya-navy transition-colors shrink-0"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic py-2 text-center">
                No academic responses yet. Be the first to start the discussion!
              </p>
            )}
          </div>
        </div>
      )}

      {/* 10. Academic Integrity Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-chanakya-dark-surface rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white mb-1.5">
              Report Scholarly Content
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              Help maintain academic integrity and decorum across Chanakya University Research Commons.
            </p>
            <div className="space-y-2.5 mb-5">
              {[
                'Spam, advertising or commercial solicitation',
                'Plagiarism or uncredited intellectual property',
                'Harassment, abusive or unprofessional language',
                'False citation, hallucinated data or research misconduct',
                'Off-topic or irrelevant discussion'
              ].map((reason) => (
                <label key={reason} className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
                  <input
                    type="radio"
                    name="reportReason"
                    checked={reportReason === reason}
                    onChange={() => setReportReason(reason)}
                    className="text-chanakya-blue focus:ring-chanakya-blue"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleReport}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition-colors shadow-xs"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

// ---------------------------------------------------------------------------
// Skeleton Loading Card for Feeds
// ---------------------------------------------------------------------------
export const PostCardSkeleton: React.FC = () => {
  return (
    <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-xs animate-pulse space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
        <div className="space-y-1.5 flex-1">
          <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-3 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      </div>
      <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded-full" />
      <div className="space-y-2">
        <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-3.5 w-full bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-3.5 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
      </div>
      <div className="h-20 w-full bg-slate-100 dark:bg-slate-800/60 rounded-xl" />
      <div className="flex gap-2">
        <div className="h-6 w-20 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      </div>
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between">
        <div className="h-7 w-20 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-7 w-16 bg-slate-200 dark:bg-slate-800 rounded-lg" />
      </div>
    </div>
  );
};
