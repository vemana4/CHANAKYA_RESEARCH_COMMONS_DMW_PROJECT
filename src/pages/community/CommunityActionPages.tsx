import React, { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { PostCard } from '../../components/posts/PostCard';
import { PaperCard } from '../../components/papers/PaperCard';
import { 
  PlusCircle, 
  ArrowLeft, 
  CheckCircle2, 
  FileText, 
  Eye, 
  Send, 
  Tag, 
  Link as LinkIcon 
} from 'lucide-react';

export const CreatePostPage: React.FC = () => {
  const navigate = useNavigate();
  const { addPost, papers, currentUser } = useAppStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('MachineLearning, ResearchCall');
  const [attachedPaperId, setAttachedPaperId] = useState('');
  const [externalLink, setExternalLink] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const tags = tagInput.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);

    const newPost = addPost({
      title: title.trim(),
      content: content.trim(),
      tags: tags.length > 0 ? tags : ['GeneralResearch'],
      attachedPaperId: attachedPaperId || undefined,
      externalLink: externalLink.trim() || undefined,
    });

    setSuccess(true);
    setTimeout(() => {
      navigate('/community');
    }, 1000);
  };

  const attachedPaper = papers.find(p => p.id === attachedPaperId);

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <Link to="/community" className="inline-flex items-center gap-1.5 text-xs text-chanakya-slate hover:text-chanakya-navy">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Community Feed</span>
      </Link>

      <div className="space-y-1">
        <h1 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Publish Scholarly Research Post
        </h1>
        <p className="text-xs text-chanakya-slate">
          Share research discoveries, request project collaborators, or discuss paper findings with Chanakya University members.
        </p>
      </div>

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>Discussion published to feed! Redirecting...</span>
        </div>
      )}

      {/* Toggle Edit vs Preview */}
      <div className="flex justify-end gap-2 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setPreviewMode(false)}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            !previewMode ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy' : 'text-chanakya-slate'
          }`}
        >
          Edit Mode
        </button>
        <button
          type="button"
          onClick={() => setPreviewMode(true)}
          className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 ${
            previewMode ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy' : 'text-chanakya-slate'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Live Preview</span>
        </button>
      </div>

      {!previewMode ? (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Discussion Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Call for Student Collaborators: Multimodal Single-Cell Omics & Graph Transformers"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Post Content & Research Context *
            </label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe your research question, methodology inquiry, project opening, or thesis insights..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue leading-relaxed"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" />
              <span>Research Tags (comma separated)</span>
            </label>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Bioinformatics, GraphNeuralNetworks, OpenScience"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" />
                <span>Attach Library Paper (Optional)</span>
              </label>
              <select
                value={attachedPaperId}
                onChange={(e) => setAttachedPaperId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
              >
                <option value="">None (Text post only)</option>
                {papers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title.slice(0, 48)}... ({p.publicationYear})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200 flex items-center gap-1">
                <LinkIcon className="w-3.5 h-3.5" />
                <span>External Link / GitHub (Optional)</span>
              </label>
              <input
                type="url"
                value={externalLink}
                onChange={(e) => setExternalLink(e.target.value)}
                placeholder="https://github.com/... or https://arxiv.org/..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => navigate('/community')}
              className="px-4 py-2 text-xs font-semibold text-chanakya-slate hover:bg-chanakya-soft-grey rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy rounded-xl shadow-md flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Publish Discussion (POST-02)</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="p-6 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border space-y-4 shadow-card">
          <div className="flex items-center gap-3">
            <img
              src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'}
              alt="Avatar"
              className="w-10 h-10 rounded-full object-cover"
            />
            <div>
              <p className="font-bold text-sm text-chanakya-navy dark:text-white">{currentUser?.name || 'You'}</p>
              <p className="text-xs text-chanakya-slate">{currentUser?.department || 'Computer Science'} · Just now</p>
            </div>
          </div>

          <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">{title || 'Untitled Discussion'}</h3>
          <p className="text-xs sm:text-sm text-chanakya-text/90 dark:text-slate-300 whitespace-pre-line leading-relaxed">
            {content || 'No content provided yet.'}
          </p>

          {attachedPaper && (
            <div className="p-3 bg-blue-50 dark:bg-slate-800 rounded-xl border border-blue-200 text-xs">
              <span className="font-bold text-blue-700 block">Attached Paper:</span>
              <p className="font-serif font-semibold">{attachedPaper.title}</p>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleSubmit}
              className="px-5 py-2 text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light rounded-xl shadow-md"
            >
              Confirm and Publish
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export const PostDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { posts } = useAppStore();

  const post = posts.find((p) => p.id === id) || posts[0];

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      <div>
        <Link to="/community" className="inline-flex items-center gap-1.5 text-xs text-chanakya-slate hover:text-chanakya-navy">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Community Feed</span>
        </Link>
      </div>

      <PostCard post={post} />
    </div>
  );
};
