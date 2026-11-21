import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CommunityPost } from '../../types';
import { useAppStore } from '../../stores/useAppStore';
import { RoleBadge } from '../common/RoleBadge';
import { 
  ThumbsUp, 
  MessageSquare, 
  Share2, 
  Bookmark, 
  MoreVertical, 
  CornerDownRight, 
  Trash2, 
  Flag, 
  Check, 
  FileText,
  Send,
  ExternalLink
} from 'lucide-react';

interface PostCardProps {
  post: CommunityPost;
}

export const PostCard: React.FC<PostCardProps> = ({ post }) => {
  const { 
    currentUser, 
    toggleUpvotePost, 
    toggleSavePost, 
    deletePost, 
    reportPost, 
    addComment, 
    addReply 
  } = useAppStore();

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Spam or inappropriate scholarly content');
  const [copied, setCopied] = useState(false);

  const isAuthor = currentUser?.id === post.authorId;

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
      setReplyTextMap({ ...replyTextMap, [commentId]: '' });
      setActiveReplyId(null);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/community/${post.id}`);
    setCopied(true);
    setShowMenu(false);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReport = () => {
    reportPost(post.id, reportReason);
    setShowReportModal(false);
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 sm:p-6 shadow-card hover:shadow-card-hover transition-all">
      {/* Post Author Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3">
          <Link to={`/members/${post.authorId}`} className="group">
            <img
              src={post.authorAvatar}
              alt={post.authorName}
              className="w-10 h-10 rounded-full object-cover border border-chanakya-border dark:border-chanakya-dark-border group-hover:ring-2 group-hover:ring-chanakya-gold/60 transition-all"
            />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Link 
                to={`/members/${post.authorId}`}
                className="font-semibold text-sm text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold transition-colors"
              >
                {post.authorName}
              </Link>
              <RoleBadge role={post.authorRole} size="sm" />
            </div>
            <p className="text-xs text-chanakya-slate mt-0.5">
              {post.authorDept} · <span className="font-mono text-[11px]">{post.createdAt}</span>
            </p>
          </div>
        </div>

        {/* Options Menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1.5 rounded-lg text-chanakya-slate hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
            aria-label="Post actions"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showMenu && (
            <div 
              className="absolute right-0 mt-1 w-44 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border shadow-xl py-1 z-20 animate-fade-in"
              onMouseLeave={() => setShowMenu(false)}
            >
              <button
                onClick={handleCopyLink}
                className="w-full px-3 py-2 text-left text-xs text-chanakya-text dark:text-slate-200 hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <Share2 className="w-3.5 h-3.5" />
                Copy Link
              </button>

              <button
                onClick={() => {
                  setShowReportModal(true);
                  setShowMenu(false);
                }}
                className="w-full px-3 py-2 text-left text-xs text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 flex items-center gap-2"
              >
                <Flag className="w-3.5 h-3.5" />
                Report Post
              </button>

              {isAuthor && (
                <button
                  onClick={() => deletePost(post.id)}
                  className="w-full px-3 py-2 text-left text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 border-t border-chanakya-border dark:border-chanakya-dark-border"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Post
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Post Content */}
      <h3 className="font-serif font-bold text-base sm:text-lg text-chanakya-navy dark:text-white leading-snug mb-2">
        {post.title}
      </h3>
      <p className="text-xs sm:text-sm text-chanakya-text/90 dark:text-slate-300 leading-relaxed whitespace-pre-line mb-3">
        {post.content}
      </p>

      {/* Attached Paper Preview (F2 Requirement) */}
      {post.attachedPaper && (
        <div className="mb-4 p-3.5 rounded-xl bg-blue-50/50 dark:bg-slate-800/80 border border-blue-200/60 dark:border-slate-700 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-blue-100 text-blue-700 dark:bg-slate-700 dark:text-blue-300 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Attached Scholarly Paper
            </span>
            <Link
              to={`/papers/${post.attachedPaper.id}`}
              className="block font-serif font-bold text-xs sm:text-sm text-chanakya-navy dark:text-white hover:underline truncate"
            >
              {post.attachedPaper.title}
            </Link>
            <p className="text-[11px] text-chanakya-slate truncate mt-0.5">
              {post.attachedPaper.authors.join(', ')} · {post.attachedPaper.journalOrConference}
            </p>
          </div>
          <Link
            to={`/papers/${post.attachedPaper.id}`}
            className="text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold shrink-0 hover:underline"
          >
            View →
          </Link>
        </div>
      )}

      {/* External Link */}
      {post.externalLink && (
        <a
          href={post.externalLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-chanakya-blue dark:text-chanakya-gold hover:underline font-medium mb-3"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          {post.externalLink}
        </a>
      )}

      {/* Tags */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {post.tags.map((tag) => (
          <span
            key={tag}
            className="text-xs px-2.5 py-0.5 rounded-full bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate dark:text-slate-300 font-medium"
          >
            #{tag}
          </span>
        ))}
      </div>

      {/* Interactions Bar */}
      <div className="pt-3 border-t border-chanakya-border/70 dark:border-chanakya-dark-border/70 flex items-center justify-between text-xs text-chanakya-slate">
        <div className="flex items-center gap-4">
          {/* Upvote Button */}
          <button
            onClick={() => toggleUpvotePost(post.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
              post.hasUpvoted
                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy'
            }`}
          >
            <ThumbsUp className={`w-4 h-4 ${post.hasUpvoted ? 'fill-current' : ''}`} />
            <span>{post.upvotes}</span>
          </button>

          {/* Comment Toggle Button */}
          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white"
          >
            <MessageSquare className="w-4 h-4" />
            <span>{post.comments.length} comments</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Bookmark Post */}
          <button
            onClick={() => toggleSavePost(post.id)}
            className={`p-1.5 rounded-lg transition-colors ${
              post.isSaved ? 'text-chanakya-gold' : 'hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 text-chanakya-slate'
            }`}
            title="Save post"
          >
            <Bookmark className={`w-4 h-4 ${post.isSaved ? 'fill-current' : ''}`} />
          </button>

          {/* Share */}
          <button
            onClick={handleCopyLink}
            className="p-1.5 rounded-lg hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 text-chanakya-slate transition-colors"
            title="Share post"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expandable Comments & Replies Section */}
      {showComments && (
        <div className="mt-4 pt-4 border-t border-chanakya-border/50 dark:border-chanakya-dark-border/50 space-y-3 animate-fade-in">
          
          {/* Add Comment Input Form */}
          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              placeholder="Write an academic response or question..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="flex-1 text-xs px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            />
            <button
              type="submit"
              disabled={!commentText.trim()}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light disabled:opacity-50 transition-colors flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Comment</span>
            </button>
          </form>

          {/* Comment Items */}
          <div className="space-y-3 pt-2">
            {post.comments.map((comm) => (
              <div key={comm.id} className="p-3 rounded-xl bg-chanakya-soft-grey/50 dark:bg-slate-800/50 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <img
                      src={comm.authorAvatar}
                      alt={comm.authorName}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                    <span className="font-semibold text-chanakya-navy dark:text-white">
                      {comm.authorName}
                    </span>
                    <RoleBadge role={comm.authorRole} size="sm" showIcon={false} />
                  </div>
                  <span className="text-[10px] text-chanakya-slate font-mono">
                    {comm.timestamp}
                  </span>
                </div>

                <p className="text-xs text-chanakya-text/90 dark:text-slate-300 pl-8">
                  {comm.content}
                </p>

                {/* Reply trigger button */}
                <div className="pl-8 flex items-center gap-3 text-[11px] text-chanakya-slate">
                  <button
                    onClick={() => setActiveReplyId(activeReplyId === comm.id ? null : comm.id)}
                    className="hover:text-chanakya-blue dark:hover:text-chanakya-gold font-medium flex items-center gap-1"
                  >
                    <CornerDownRight className="w-3 h-3" />
                    Reply
                  </button>
                </div>

                {/* Nested Replies */}
                {comm.replies && comm.replies.length > 0 && (
                  <div className="ml-8 mt-2 space-y-2 border-l-2 border-chanakya-border pl-3 dark:border-slate-700">
                    {comm.replies.map((reply) => (
                      <div key={reply.id} className="text-xs space-y-1">
                        <div className="flex items-center gap-2">
                          <img
                            src={reply.authorAvatar}
                            alt={reply.authorName}
                            className="w-5 h-5 rounded-full object-cover"
                          />
                          <span className="font-semibold text-chanakya-navy dark:text-white text-[11px]">
                            {reply.authorName}
                          </span>
                          <span className="text-[10px] text-chanakya-slate font-mono">
                            {reply.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-chanakya-text/80 dark:text-slate-300 pl-7">
                          {reply.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reply Input Form */}
                {activeReplyId === comm.id && (
                  <div className="ml-8 mt-2 flex gap-2">
                    <input
                      type="text"
                      placeholder={`Reply to ${comm.authorName}...`}
                      value={replyTextMap[comm.id] || ''}
                      onChange={(e) => setReplyTextMap({ ...replyTextMap, [comm.id]: e.target.value })}
                      className="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
                    />
                    <button
                      onClick={() => handleAddReply(comm.id)}
                      className="px-2.5 py-1.5 text-xs font-semibold bg-chanakya-blue text-white rounded-lg hover:bg-chanakya-navy transition-colors"
                    >
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-chanakya-dark-surface rounded-2xl p-6 border border-chanakya-border dark:border-chanakya-dark-border shadow-2xl">
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white mb-2">
              Report Scholarly Post
            </h3>
            <p className="text-xs text-chanakya-slate mb-4">
              Help maintain academic integrity and decorum across Chanakya University.
            </p>
            <div className="space-y-2 mb-4">
              {[
                'Spam or commercial advertising',
                'Plagiarism or uncredited intellectual property',
                'Harassment, abusive or unprofessional language',
                'Irrelevant or off-topic solicitation'
              ].map((reason) => (
                <label key={reason} className="flex items-center gap-2 text-xs text-chanakya-text dark:text-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    name="reportReason"
                    checked={reportReason === reason}
                    onChange={() => setReportReason(reason)}
                    className="text-chanakya-blue"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowReportModal(false)}
                className="px-3.5 py-1.5 text-xs font-semibold text-chanakya-slate hover:bg-chanakya-soft-grey rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleReport}
                className="px-3.5 py-1.5 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
