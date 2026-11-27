import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { PostCard } from '../../components/posts/PostCard';
import { PostImageGallery } from '../../components/posts/PostImageGallery';
import { PostContentType, PostImage, CommunityPost } from '../../types';
import { api } from '../../services/api';
import { 
  PlusCircle, 
  ArrowLeft, 
  CheckCircle2, 
  AlertCircle,
  FileText, 
  Eye, 
  Send, 
  Tag, 
  Link as LinkIcon,
  Image as ImageIcon,
  UploadCloud,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Trash2,
  Paperclip,
  ExternalLink,
  Sparkles,
  Layers,
  MessageSquare,
  Calendar,
  DollarSign,
  GraduationCap,
  Megaphone,
  FlaskConical,
  HelpCircle,
  Search
} from 'lucide-react';

const CONTENT_TYPES: { id: PostContentType; label: string; icon: React.FC<{ className?: string }>; description: string }[] = [
  { id: 'collaboration', label: 'Student Collaboration', icon: GraduationCap, description: 'Recruit students or co-investigators for labs & projects' },
  { id: 'publication', label: 'Scholarly Publication', icon: FileText, description: 'Share preprint or peer-reviewed publication findings' },
  { id: 'announcement', label: 'Announcement', icon: Megaphone, description: 'Department or university-wide academic announcements' },
  { id: 'project_update', label: 'Project Update', icon: FlaskConical, description: 'Milestones, preliminary lab results & methodology updates' },
  { id: 'event', label: 'Event / Workshop', icon: Calendar, description: 'Symposia, guest lectures, seminars, or hackathons' },
  { id: 'funding', label: 'Grant & Funding', icon: DollarSign, description: 'Call for research grant proposals or fellowships' },
  { id: 'discussion', label: 'Academic Discussion', icon: HelpCircle, description: 'Open scientific questions, peer critique, or debate' },
];

const SUGGESTED_TAGS = [
  'MachineLearning',
  'GraphTransformers',
  'SingleCellOmics',
  'Bioinformatics',
  'QuantumComputing',
  'DataMining',
  'OpenScience',
  'NaturalLanguageProcessing',
  'ComputerVision',
  'EdgeAI'
];

export const CreatePostPage: React.FC = () => {
  const navigate = useNavigate();
  const { id: editPostId } = useParams<{ id?: string }>();
  const { addPost, updatePost, posts, papers, currentUser } = useAppStore();

  const isEditing = Boolean(editPostId);
  const existingPost = useMemo(() => {
    return isEditing ? posts.find(p => p.id === editPostId) : undefined;
  }, [isEditing, editPostId, posts]);

  // Form State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [contentType, setContentType] = useState<PostContentType>('collaboration');
  const [tagInput, setTagInput] = useState('MachineLearning, StudentCollaboration');
  const [attachedPaperId, setAttachedPaperId] = useState('');
  const [externalLink, setExternalLink] = useState('');
  const [attachedDocName, setAttachedDocName] = useState('');

  // Attached images state
  const [images, setImages] = useState<PostImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Active attachment drawer / toggles
  const [showPhotoSection, setShowPhotoSection] = useState(false);
  const [showPaperSelector, setShowPaperSelector] = useState(false);
  const [showDocSection, setShowDocSection] = useState(false);
  const [showLinkSection, setShowLinkSection] = useState(false);
  const [paperSearch, setPaperSearch] = useState('');

  // UI Modes
  const [previewMode, setPreviewMode] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hidden file inputs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replacingIdxRef = useRef<number | null>(null);

  // Hydrate from existing post if editing
  useEffect(() => {
    if (existingPost) {
      setTitle(existingPost.title || '');
      setContent(existingPost.content || '');
      setContentType(existingPost.contentType || 'discussion');
      setTagInput(existingPost.tags?.join(', ') || '');
      setAttachedPaperId(existingPost.attachedPaperId || '');
      setExternalLink(existingPost.externalLink || '');
      if (existingPost.images && existingPost.images.length > 0) {
        setImages(existingPost.images);
        setShowPhotoSection(true);
      }
      if (existingPost.attachedPaperId) {
        setShowPaperSelector(true);
      }
      if (existingPost.externalLink) {
        setShowLinkSection(true);
      }
    }
  }, [existingPost]);

  // Read tags array
  const parsedTags = useMemo(() => {
    return tagInput
      .split(',')
      .map(t => t.trim().replace(/^#/, ''))
      .filter(Boolean);
  }, [tagInput]);

  const toggleSuggestedTag = (tag: string) => {
    const current = new Set(parsedTags);
    if (current.has(tag)) {
      current.delete(tag);
    } else {
      current.add(tag);
    }
    setTagInput(Array.from(current).join(', '));
  };

  // Filtered papers for attachment search
  const filteredPapers = useMemo(() => {
    if (!paperSearch.trim()) return papers.slice(0, 25);
    const q = paperSearch.toLowerCase();
    return papers
      .filter(p => 
        p.title.toLowerCase().includes(q) || 
        p.abstract.toLowerCase().includes(q) ||
        p.authors.some(a => a.toLowerCase().includes(q))
      )
      .slice(0, 30);
  }, [papers, paperSearch]);

  const attachedPaper = useMemo(() => {
    return papers.find(p => p.id === attachedPaperId);
  }, [papers, attachedPaperId]);

  // Image Upload Handler
  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);

    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    const maxFiles = 6;
    const currentCount = images.length;
    const filesToUpload: File[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (currentCount + filesToUpload.length >= maxFiles) {
        setUploadError(`Maximum ${maxFiles} images per research post. Additional images were skipped.`);
        break;
      }

      if (!allowedMimes.includes(file.type.toLowerCase())) {
        setUploadError(`File "${file.name}" is not a supported format. Please use JPG, PNG, or WebP.`);
        continue;
      }

      if (file.size > 10 * 1024 * 1024) {
        setUploadError(`File "${file.name}" exceeds the 10 MB size limit.`);
        continue;
      }

      filesToUpload.push(file);
    }

    if (filesToUpload.length === 0) return;

    setIsUploading(true);
    setShowPhotoSection(true);

    try {
      const uploadedImages: PostImage[] = [];

      for (const file of filesToUpload) {
        try {
          // Attempt upload to backend API (R2 / local fallback)
          const res = await api.uploadPostImage(file);
          uploadedImages.push({
            id: res.id,
            url: res.url,
            thumbnailUrl: (res as any).thumbnail_url || res.url,
            filename: res.filename || file.name,
            size: res.size || file.size,
            width: res.width,
            height: res.height,
            caption: '',
            altText: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
          });
        } catch (apiErr) {
          console.warn('[PostImageUpload] Backend upload failed, creating offline preview fallback:', apiErr);
          // Fallback to local client preview with image dimension calculation
          const localUrl = URL.createObjectURL(file);
          const { width, height } = await getImageDimensions(localUrl);
          uploadedImages.push({
            id: `local-img-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            url: localUrl,
            thumbnailUrl: localUrl,
            filename: file.name,
            size: file.size,
            width,
            height,
            caption: '',
            altText: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
          });
        }
      }

      setImages(prev => [...prev, ...uploadedImages]);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload images. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Helper to read image dimensions
  const getImageDimensions = (url: string): Promise<{ width: number; height: number }> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => resolve({ width: 800, height: 600 });
      img.src = url;
    });
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  // Reordering images
  const moveImage = (index: number, direction: 'left' | 'right') => {
    const targetIdx = direction === 'left' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const updated = [...images];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIdx, 0, moved);
    setImages(updated);
  };

  // Replacing single image
  const triggerReplaceImage = (index: number) => {
    replacingIdxRef.current = index;
    if (replaceInputRef.current) {
      replaceInputRef.current.click();
    }
  };

  const handleReplaceFileSelected = async (fileList: FileList | null) => {
    const idx = replacingIdxRef.current;
    if (idx === null || !fileList || fileList.length === 0) return;
    const file = fileList[0];

    try {
      setIsUploading(true);
      let newImage: PostImage;
      try {
        const res = await api.uploadPostImage(file);
        newImage = {
          id: res.id,
          url: res.url,
          thumbnailUrl: (res as any).thumbnail_url || res.url,
          filename: res.filename || file.name,
          size: res.size || file.size,
          width: res.width,
          height: res.height,
          caption: images[idx].caption || '',
          altText: images[idx].altText || file.name
        };
      } catch {
        const localUrl = URL.createObjectURL(file);
        const { width, height } = await getImageDimensions(localUrl);
        newImage = {
          id: `local-img-${Date.now()}`,
          url: localUrl,
          thumbnailUrl: localUrl,
          filename: file.name,
          size: file.size,
          width,
          height,
          caption: images[idx].caption || '',
          altText: images[idx].altText || file.name
        };
      }

      setImages(prev => {
        const next = [...prev];
        next[idx] = newImage;
        return next;
      });
    } finally {
      setIsUploading(false);
      replacingIdxRef.current = null;
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const updateCaption = (index: number, caption: string) => {
    setImages(prev => {
      const next = [...prev];
      next[index] = { ...next[index], caption };
      return next;
    });
  };

  const updateAltText = (index: number, altText: string) => {
    setImages(prev => {
      const next = [...prev];
      next[index] = { ...next[index], altText };
      return next;
    });
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setIsSubmitting(true);
    setUploadError(null);

    const postPayload = {
      title: title.trim(),
      content: content.trim(),
      contentType,
      tags: parsedTags.length > 0 ? parsedTags : ['GeneralResearch'],
      images: images.length > 0 ? images : undefined,
      attachedPaperId: attachedPaperId || undefined,
      externalLink: externalLink.trim() || undefined,
    };

    try {
      // 1. Backend API Sync
      try {
        await api.createPost({
          title: postPayload.title,
          content: postPayload.content,
          tags: postPayload.tags,
          images: postPayload.images,
          attached_paper_id: postPayload.attachedPaperId,
          external_link: postPayload.externalLink,
        });
      } catch (backendErr) {
        console.info('[CreatePostPage] Backend sync note (using local store update):', backendErr);
      }

      // 2. Client Store Update
      if (isEditing && editPostId) {
        updatePost(editPostId, postPayload);
      } else {
        addPost(postPayload);
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/community');
      }, 1200);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to publish post. Please check required fields.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Construct Live Preview Post Object
  const previewPost: CommunityPost = {
    id: isEditing && editPostId ? editPostId : 'preview-draft',
    authorId: currentUser?.id || 'usr-faculty-01',
    authorName: currentUser?.name || 'Prof. Rajesh Sharma',
    authorRole: currentUser?.role || 'faculty',
    authorAvatar: currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    authorDept: currentUser?.department || 'School of Mathematics and Natural Sciences',
    authorDesignation: currentUser?.role === 'faculty' ? 'Professor & Principal Investigator' : 'Graduate Researcher',
    isVerified: true,
    school: currentUser?.school || 'School of Mathematics and Natural Sciences',
    createdAt: 'Just now',
    title: title.trim() || 'Untitled Research Post',
    content: content.trim() || 'Post description and research context will appear here as you write...',
    contentType,
    tags: parsedTags.length > 0 ? parsedTags : ['Research'],
    images: images.length > 0 ? images : undefined,
    attachedPaperId: attachedPaperId || undefined,
    attachedPaper: attachedPaper,
    externalLink: externalLink.trim() || undefined,
    upvotes: 1,
    hasUpvoted: true,
    viewsCount: 1,
    comments: [],
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto pb-16">
      
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link 
          to="/community" 
          className="inline-flex items-center gap-2 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to Community Feed</span>
        </Link>

        {/* Edit / Preview Segmented Control */}
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setPreviewMode(false)}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              !previewMode 
                ? 'bg-white dark:bg-chanakya-navy text-chanakya-navy dark:text-white shadow-xs' 
                : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
            }`}
          >
            Edit Mode
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode(true)}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              previewMode 
                ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy shadow-xs' 
                : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Live Preview</span>
          </button>
        </div>
      </div>

      {/* Page Header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider bg-chanakya-gold/20 text-chanakya-navy dark:text-chanakya-gold border border-chanakya-gold/30 font-bold px-2.5 py-0.5 rounded-full">
            {isEditing ? 'POST-EDIT' : 'POST-CREATION SUITE'}
          </span>
          <span className="text-xs text-chanakya-slate dark:text-slate-400">
            Chanakya University Research Commons
          </span>
        </div>
        <h1 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
          {isEditing ? 'Edit Scholarly Research Post' : 'Publish Scholarly Research Post'}
        </h1>
        <p className="text-xs sm:text-sm text-chanakya-slate dark:text-slate-400 leading-relaxed">
          Share breakthrough findings, post calls for student co-investigators, attach research papers, and upload high-resolution figures.
        </p>
      </div>

      {/* Success Banner */}
      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-100 flex items-center gap-3 animate-fade-in shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-bold">Post Published Successfully!</p>
            <p className="text-emerald-700 dark:text-emerald-300">
              Your research contribution is now live on the Chanakya Community Feed. Redirecting...
            </p>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {uploadError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5 animate-fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">{uploadError}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setUploadError(null)}
            className="text-rose-500 hover:text-rose-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content Area: Edit Mode vs Live Preview */}
      {!previewMode ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Card Container */}
          <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 sm:p-7 space-y-6 shadow-card">
            
            {/* 1. Content Type Selector */}
            <div>
              <label className="block text-xs font-bold text-chanakya-navy dark:text-white uppercase tracking-wider mb-2">
                1. Select Research Content Type *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {CONTENT_TYPES.map((t) => {
                  const Icon = t.icon;
                  const isSelected = contentType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setContentType(t.id)}
                      className={`p-2.5 rounded-xl text-left border transition-all flex flex-col gap-1.5 ${
                        isSelected
                          ? 'bg-blue-50/80 dark:bg-blue-950/40 border-chanakya-blue text-chanakya-navy dark:text-white ring-1 ring-chanakya-blue shadow-2xs'
                          : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80 text-chanakya-slate hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-chanakya-blue' : 'text-chanakya-slate'}`} />
                        <span className="text-[11px] font-bold truncate">{t.label}</span>
                      </div>
                      <span className="text-[10px] text-chanakya-slate line-clamp-1">{t.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Post Title */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-chanakya-navy dark:text-white uppercase tracking-wider">
                  2. Post Title *
                </label>
                <span className="text-[10px] text-chanakya-slate">{title.length}/180</span>
              </div>
              <input
                type="text"
                required
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  contentType === 'collaboration'
                    ? 'e.g. Call for Student Researchers: Single-Cell Omics & Graph Transformers (Spring 2027)'
                    : contentType === 'publication'
                    ? 'e.g. New Preprint: Scalable Genomic Foundations with DuckDB Star Schema on Cloud Lakehouses'
                    : 'e.g. Open Research Discussion: PAINS Filter Alerts in High-Throughput Screening'
                }
                className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-chanakya-navy dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-chanakya-blue/30 focus:border-chanakya-blue transition-all font-medium"
              />
            </div>

            {/* 3. Post Content & Body */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-chanakya-navy dark:text-white uppercase tracking-wider">
                  3. Research Content & Context *
                </label>
                <span className="text-[10px] text-chanakya-slate">Markdown supported</span>
              </div>
              <textarea
                required
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Elaborate on your hypothesis, research question, project deliverables, methodology observations, or laboratory findings. Describe prerequisites for students if inviting collaborators..."
                className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-chanakya-navy dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-chanakya-blue/30 focus:border-chanakya-blue transition-all leading-relaxed"
              />
            </div>

            {/* 4. Research Tags */}
            <div>
              <label className="block text-xs font-bold text-chanakya-navy dark:text-white uppercase tracking-wider mb-1.5">
                4. Research Tags (comma separated)
              </label>
              <div className="relative">
                <Tag className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="MachineLearning, Bioinformatics, OpenScience, GraphNeuralNetworks"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-chanakya-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-chanakya-blue/30 focus:border-chanakya-blue"
                />
              </div>

              {/* Suggested quick chips */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold text-chanakya-slate mr-1">Suggested:</span>
                {SUGGESTED_TAGS.map((st) => {
                  const isActive = parsedTags.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => toggleSuggestedTag(st)}
                      className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${
                        isActive
                          ? 'bg-chanakya-blue text-white shadow-2xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
                      }`}
                    >
                      +{st}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Attachment Options Bar */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-bold text-chanakya-navy dark:text-white uppercase tracking-wider mb-2.5">
                5. Attach Scholarly Media & Assets
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowPhotoSection(true);
                    if (fileInputRef.current) fileInputRef.current.click();
                  }}
                  className={`p-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                    images.length > 0 || showPhotoSection
                      ? 'bg-blue-50/80 dark:bg-blue-950/30 border-chanakya-blue text-chanakya-blue'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-chanakya-slate hover:border-slate-300'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Add Photos {images.length > 0 ? `(${images.length})` : ''}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPaperSelector(!showPaperSelector)}
                  className={`p-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                    attachedPaperId || showPaperSelector
                      ? 'bg-blue-50/80 dark:bg-blue-950/30 border-chanakya-blue text-chanakya-blue'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-chanakya-slate hover:border-slate-300'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Attach Paper {attachedPaperId ? '✓' : ''}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDocSection(!showDocSection)}
                  className={`p-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                    attachedDocName || showDocSection
                      ? 'bg-blue-50/80 dark:bg-blue-950/30 border-chanakya-blue text-chanakya-blue'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-chanakya-slate hover:border-slate-300'
                  }`}
                >
                  <Paperclip className="w-4 h-4" />
                  <span>Attach Document</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowLinkSection(!showLinkSection)}
                  className={`p-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                    externalLink || showLinkSection
                      ? 'bg-blue-50/80 dark:bg-blue-950/30 border-chanakya-blue text-chanakya-blue'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-chanakya-slate hover:border-slate-300'
                  }`}
                >
                  <LinkIcon className="w-4 h-4" />
                  <span>Research Link</span>
                </button>
              </div>
            </div>

            {/* --- ATTACHMENT SECTION A: Photo and Image Upload (Section 11) --- */}
            {(showPhotoSection || images.length > 0) && (
              <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-chanakya-blue" />
                    <span className="text-xs font-bold text-chanakya-navy dark:text-white">
                      Research Photos & Figures ({images.length}/6)
                    </span>
                  </div>
                  <span className="text-[10px] text-chanakya-slate">
                    JPG, PNG, WebP up to 10MB
                  </span>
                </div>

                {/* Drag & Drop Zone */}
                {images.length < 6 && (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-6 rounded-2xl border-2 border-dashed cursor-pointer transition-all text-center flex flex-col items-center justify-center gap-2 ${
                      isDragging
                        ? 'border-chanakya-blue bg-blue-50/70 dark:bg-blue-950/40 ring-4 ring-blue-500/10'
                        : 'border-slate-200 dark:border-slate-700 hover:border-chanakya-blue/60 bg-slate-50/50 dark:bg-slate-800/30'
                    }`}
                  >
                    <div className="p-3 rounded-full bg-blue-100/70 dark:bg-slate-700 text-chanakya-blue dark:text-blue-300">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-chanakya-navy dark:text-white">
                        {isUploading ? 'Uploading & generating thumbnails...' : 'Click to upload or drag & drop research photos'}
                      </p>
                      <p className="text-[11px] text-chanakya-slate mt-0.5">
                        Microscopy images, data graphs, architecture diagrams, lab equipment, or slides
                      </p>
                    </div>
                  </div>
                )}

                {/* Upload Spinner */}
                {isUploading && (
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-chanakya-blue" />
                    <span>Compressing image & uploading to Cloudflare R2 storage...</span>
                  </div>
                )}

                {/* Uploaded Images List with Management Controls */}
                {images.length > 0 && (
                  <div className="space-y-3 pt-1">
                    {images.map((img, idx) => (
                      <div 
                        key={img.id || idx}
                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row gap-3.5 items-start sm:items-center"
                      >
                        {/* Thumbnail */}
                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-slate-200 dark:border-slate-700 relative group">
                          <img 
                            src={img.url} 
                            alt={img.altText || `Image ${idx + 1}`} 
                            className="w-full h-full object-cover" 
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-[10px] text-white font-bold font-mono">#{idx + 1}</span>
                          </div>
                        </div>

                        {/* Image Metadata & Inputs */}
                        <div className="flex-1 min-w-0 space-y-2 w-full">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-mono font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 px-2 py-0.5 rounded-full">
                                Figure #{idx + 1}
                              </span>
                              {img.size && (
                                <span className="text-[10px] text-chanakya-slate">
                                  {(img.size / 1024).toFixed(0)} KB
                                </span>
                              )}
                              {img.width && img.height && (
                                <span className="text-[10px] text-chanakya-slate">
                                  · {img.width}×{img.height}
                                </span>
                              )}
                            </div>

                            {/* Move Left / Right / Replace / Remove Buttons */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveImage(idx, 'left')}
                                title="Move Earlier"
                                className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-chanakya-slate disabled:opacity-30 transition-colors"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === images.length - 1}
                                onClick={() => moveImage(idx, 'right')}
                                title="Move Later"
                                className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-chanakya-slate disabled:opacity-30 transition-colors"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => triggerReplaceImage(idx)}
                                title="Replace Image"
                                className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-chanakya-slate transition-colors"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeImage(idx)}
                                title="Delete Image"
                                className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-600 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Caption Input */}
                          <input
                            type="text"
                            value={img.caption || ''}
                            onChange={(e) => updateCaption(idx, e.target.value)}
                            placeholder="Add figure caption (e.g., Fig 1. Confusion matrix for single-cell transformer)"
                            className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-chanakya-navy dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-chanakya-blue"
                          />

                          {/* Alt Text Input */}
                          <input
                            type="text"
                            value={img.altText || ''}
                            onChange={(e) => updateAltText(idx, e.target.value)}
                            placeholder="Accessible description for screen readers"
                            className="w-full px-3 py-1 text-[11px] rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-chanakya-slate placeholder:text-slate-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* --- ATTACHMENT SECTION B: Attach Research Paper --- */}
            {showPaperSelector && (
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-chanakya-blue" />
                    <span className="text-xs font-bold text-chanakya-navy dark:text-white">
                      Attach Scholarly Research Paper
                    </span>
                  </div>
                  {attachedPaperId && (
                    <button
                      type="button"
                      onClick={() => setAttachedPaperId('')}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Clear Attached Paper
                    </button>
                  )}
                </div>

                {/* Paper Search Filter */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={paperSearch}
                    onChange={(e) => setPaperSearch(e.target.value)}
                    placeholder="Search Chanakya library by title, author, or topic..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-chanakya-navy dark:text-white focus:outline-none"
                  />
                </div>

                {/* Paper Selector Dropdown / List */}
                <select
                  value={attachedPaperId}
                  onChange={(e) => setAttachedPaperId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-chanakya-navy dark:text-white focus:outline-none"
                >
                  <option value="">None (Do not attach paper)</option>
                  {filteredPapers.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.publicationYear}] {p.title.slice(0, 75)}... ({p.authors[0] || 'Unknown'})
                    </option>
                  ))}
                </select>

                {attachedPaper && (
                  <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-slate-800 border border-blue-200/80 dark:border-slate-700 text-xs space-y-1">
                    <span className="text-[10px] uppercase font-bold text-chanakya-blue">
                      Attached Scholarly Paper Preview:
                    </span>
                    <p className="font-serif font-bold text-chanakya-navy dark:text-white line-clamp-1">
                      {attachedPaper.title}
                    </p>
                    <p className="text-[11px] text-chanakya-slate truncate">
                      {attachedPaper.authors.join(', ')} · {attachedPaper.publicationYear} · {attachedPaper.source || attachedPaper.sources?.[0] || 'arXiv'}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* --- ATTACHMENT SECTION C: Attach Documents --- */}
            {showDocSection && (
              <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-chanakya-blue" />
                  <span className="text-xs font-bold text-chanakya-navy dark:text-white">
                    Attach Supplementary Document / Proposal
                  </span>
                </div>
                <input
                  type="text"
                  value={attachedDocName}
                  onChange={(e) => setAttachedDocName(e.target.value)}
                  placeholder="e.g. Research_Proposal_Draft_v2.pdf or Dataset_Spec.xlsx"
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-chanakya-navy dark:text-white focus:outline-none"
                />
              </div>
            )}

            {/* --- ATTACHMENT SECTION D: Research Link --- */}
            {showLinkSection && (
              <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <LinkIcon className="w-4 h-4 text-chanakya-blue" />
                  <span className="text-xs font-bold text-chanakya-navy dark:text-white">
                    External Research Link / Repository
                  </span>
                </div>
                <input
                  type="url"
                  value={externalLink}
                  onChange={(e) => setExternalLink(e.target.value)}
                  placeholder="https://github.com/... or https://arxiv.org/abs/..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-chanakya-navy dark:text-white focus:outline-none"
                />
              </div>
            )}

          </div>

          {/* Form Action Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/community')}
              className="px-5 py-2.5 text-xs font-semibold text-chanakya-slate hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Discard Draft
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className="px-4 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-chanakya-navy dark:text-white rounded-xl transition-all flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Card</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting || !title.trim() || !content.trim()}
                className="px-6 py-2.5 text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{isEditing ? 'Update Research Post' : 'Publish to Feed (POST-02)'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* LIVE PREVIEW MODE */
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Live Feed Card Preview:</strong> This is exactly how your research post will appear to Chanakya University faculty, researchers, and students.
              </span>
            </div>
            <button
              onClick={() => setPreviewMode(false)}
              className="text-xs font-bold text-amber-900 dark:text-amber-100 underline hover:no-underline ml-2"
            >
              Back to Editing
            </button>
          </div>

          {/* Render the actual PostCard component with our live form state */}
          <PostCard post={previewPost} />

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className="px-5 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-chanakya-navy dark:text-white rounded-xl transition-all"
            >
              Edit Content
            </button>
            <button
              type="button"
              disabled={isSubmitting || !title.trim() || !content.trim()}
              onClick={(e) => handleSubmit(e as any)}
              className="px-6 py-2.5 text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Confirm & Publish Now</span>
            </button>
          </div>
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/jpg"
        onChange={(e) => handleFilesSelected(e.target.files)}
        className="hidden"
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/jpg"
        onChange={(e) => handleReplaceFileSelected(e.target.files)}
        className="hidden"
      />

    </div>
  );
};

export const PostDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { posts } = useAppStore();

  const post = posts.find((p) => p.id === id) || posts[0];

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto pb-16">
      <div className="flex items-center justify-between">
        <Link to="/community" className="inline-flex items-center gap-1.5 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Community Feed</span>
        </Link>
        <span className="text-[11px] font-mono text-chanakya-slate">
          Post ID: {post.id}
        </span>
      </div>

      <PostCard post={post} />
    </div>
  );
};
