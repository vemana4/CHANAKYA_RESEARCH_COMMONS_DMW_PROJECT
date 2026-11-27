import React, { useState, useRef } from 'react';
import { 
  X, 
  Upload, 
  Image as ImageIcon, 
  Table as TableIcon, 
  Link as LinkIcon, 
  Sparkles, 
  Check, 
  Calendar, 
  Globe, 
  Building2, 
  Plus, 
  Trash2,
  AlertCircle,
  Eye,
  Edit,
  Quote,
  Heading,
  List
} from 'lucide-react';
import { UniversityAnnouncement, NewsCategory, PostImage } from '../../types';
import { api } from '../../services/api';
import { RichArticleContent } from '../common/RichArticleContent';

interface PostNewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<UniversityAnnouncement>) => Promise<void>;
  initialData?: UniversityAnnouncement | null;
}

const CATEGORY_OPTIONS: NewsCategory[] = [
  'Campus Milestone',
  'Research Milestone',
  'Academic Conference',
  'Global MoU & Partnership',
  'University Event',
  'Research Publication',
  'Distinguished Lecture & IKS',
  'Student Innovation'
];

const PRESET_PHOTOS = [
  {
    name: 'Ascent Newsletter (Vol 5 Issue 1)',
    url: '/official/news/ascent-newsletter-cover.jpg',
    caption: 'Official cover of Ascent quarterly newsletter announcing faculty positions'
  },
  {
    name: 'Chanakya Lake Watch System (CLaWS)',
    url: '/official/news/chanakya-lake-watch-system.jpg',
    caption: 'Space-based real-time satellite lake and water body monitoring system'
  },
  {
    name: 'Satellite Ground Station Inauguration',
    url: '/official/news/satellite-ground-station.jpg',
    caption: 'ISRO and university scientists tracking satellite passes at Devanahalli campus'
  },
  {
    name: 'Foundation Day 2026 Celebrations',
    url: '/official/news/foundation-day-2026.jpg',
    caption: 'University trustees, faculty, and student scholars celebrating Foundation Day'
  },
  {
    name: 'Deekshanta Samarambha (Convocation)',
    url: '/official/news/deekshanta-samarambha-convocation.jpg',
    caption: 'Graduating scholars receiving degrees at the annual university convocation'
  },
  {
    name: 'Cambodia Strategic Research Partnership',
    url: '/official/news/cambodia-global-partnership.jpg',
    caption: 'International delegation MoU signing for bilateral educational initiatives'
  },
  {
    name: 'National Research Seminar & Plenary Hall',
    url: '/official/news/national-seminar-hall.jpg',
    caption: 'Keynote and research symposium deliberations in the main academic auditorium'
  },
  {
    name: 'Sitaram Jindal Academic Complex',
    url: '/official/news/sitaram-jindal-hall.png',
    caption: 'The multidisciplinary academic block at Chanakya Global Campus, Devanahalli'
  },
  {
    name: 'Chanakya Cricket League & Campus Life',
    url: '/official/news/chanakya-cricket-league.jpg',
    caption: 'Annual inter-departmental athletic tournament and student sports meet'
  }
];

export const PostNewsModal: React.FC<PostNewsModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData
}) => {
  const [title, setTitle] = useState(initialData?.title || '');
  const [category, setCategory] = useState<NewsCategory>(initialData?.category || 'Campus Milestone');
  const [content, setContent] = useState(initialData?.content || '');
  const [excerpt, setExcerpt] = useState(initialData?.excerpt || '');
  const [publishedDate, setPublishedDate] = useState(
    initialData?.published_date || new Date().toISOString().split('T')[0]
  );
  const [sourceUrl, setSourceUrl] = useState(
    initialData?.source_url || 'https://chanakyauniversity.edu.in/happenings-at-chanakya-university/'
  );
  const [coverImage, setCoverImage] = useState(initialData?.cover_image || '/chanakya-college.png');
  const [galleryImages, setGalleryImages] = useState<PostImage[]>(initialData?.images || []);
  const [isFeatured, setIsFeatured] = useState(initialData?.is_featured ?? true);
  const [newCaption, setNewCaption] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Editor mode: write vs preview
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [showTableModal, setShowTableModal] = useState(false);

  // Table Generator fields
  const [tablePreset, setTablePreset] = useState<'schedule' | 'grants' | 'admissions' | 'custom'>('schedule');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setErrorMsg(null);
    try {
      const uploaded = await api.uploadAnnouncementPhoto(file, newCaption || file.name);
      const newImg: PostImage = {
        id: uploaded.id || `img-${Date.now()}`,
        url: uploaded.url,
        thumbnailUrl: uploaded.thumbnail_url || uploaded.url,
        caption: newCaption || file.name,
        filename: file.name
      };
      setGalleryImages(prev => [...prev, newImg]);
      if (!coverImage || coverImage === '/chanakya-college.png') {
        setCoverImage(uploaded.url);
      }
      setNewCaption('');
    } catch (err: any) {
      console.warn('API upload failed, creating local image preview:', err);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const newImg: PostImage = {
            id: `local-img-${Date.now()}`,
            url: reader.result,
            caption: newCaption || file.name,
            filename: file.name
          };
          setGalleryImages(prev => [...prev, newImg]);
          if (!coverImage || coverImage === '/chanakya-college.png') {
            setCoverImage(reader.result);
          }
          setNewCaption('');
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddCustomUrl = () => {
    if (!customImageUrl.trim()) return;
    const newImg: PostImage = {
      id: `url-img-${Date.now()}`,
      url: customImageUrl.trim(),
      caption: newCaption || 'University news photograph'
    };
    setGalleryImages(prev => [...prev, newImg]);
    if (!coverImage) setCoverImage(customImageUrl.trim());
    setCustomImageUrl('');
    setNewCaption('');
  };

  const handleSelectPreset = (preset: typeof PRESET_PHOTOS[0]) => {
    setCoverImage(preset.url);
    if (!galleryImages.some(img => img.url === preset.url)) {
      setGalleryImages(prev => [...prev, {
        id: `preset-${Date.now()}`,
        url: preset.url,
        caption: preset.caption
      }]);
    }
  };

  const handleRemoveImage = (index: number) => {
    setGalleryImages(prev => {
      const updated = prev.filter((_, i) => i !== index);
      if (coverImage === prev[index]?.url) {
        setCoverImage(updated[0]?.url || '/chanakya-college.png');
      }
      return updated;
    });
  };

  // Insert Table helper
  const handleInsertTable = () => {
    let tableMarkdown = '';
    if (tablePreset === 'schedule') {
      tableMarkdown = `\n| Session Time | Event & Topic | Keynote Speaker / Faculty Chair | Venue |\n|---|---|---|---|\n| 09:30 AM – 10:30 AM | Inaugural Keynote & NEP Governance | Prof. Chetan Singai, Dean | Chanakya Auditorium |\n| 11:00 AM – 01:00 PM | Computational Biophysics Panel | Prof. H. S. Subramanya, PVC | Biosciences Lab 2 |\n| 02:00 PM – 04:30 PM | Student Research Poster Expo | Research Directorate | Academic Plaza |\n`;
    } else if (tablePreset === 'grants') {
      tableMarkdown = `\n| Grant / Project Code | Principal Investigator | Sponsoring Agency | Sanctioned Amount |\n|---|---|---|---|\n| CU-ICMR-BIO-2026 | Dr. Krishna Kurthkoti | ICMR New Delhi | ₹ 45,00,000 |\n| CU-SERB-PHY-2026 | Prof. Dileep Prabhakar Jatkar | DST-SERB | ₹ 62,50,000 |\n| CU-IKS-HSS-2026 | Prof. Sandeep Nair | IKS Division, MoE | ₹ 35,00,000 |\n`;
    } else if (tablePreset === 'admissions') {
      tableMarkdown = `\n| Academic Programme | Constituent School | Duration | Intake Capacity |\n|---|---|---|---|\n| B.Tech Computer Science | School of Engineering | 4 Years | 120 Seats |\n| M.Sc. Structural Biology | School of Biosciences | 2 Years | 40 Seats |\n| Ph.D. Computational IKS | School of Arts & Humanities | 3–5 Years | 15 Fellowships |\n`;
    } else {
      tableMarkdown = `\n| Column 1 | Column 2 | Column 3 |\n|---|---|---|\n| Value A | Value B | Value C |\n| Value D | Value E | Value F |\n`;
    }

    setContent(prev => prev + '\n' + tableMarkdown + '\n');
    setShowTableModal(false);
  };

  const handleInsertLink = () => {
    const label = prompt('Enter link text:', 'Official Chanakya Portal');
    if (!label) return;
    const url = prompt('Enter destination URL:', 'https://chanakyauniversity.edu.in');
    if (!url) return;
    setContent(prev => prev + ` [${label}](${url}) `);
  };

  const handleInsertCallout = () => {
    setContent(prev => prev + '\n> **Important Notice**: Mandatory registration deadline closes at 5:00 PM IST.\n');
  };

  const handleInsertHeading = () => {
    setContent(prev => prev + '\n### Key Academic Highlights & Outcomes\n');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setErrorMsg('Please provide both headline title and news content.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit({
        title: title.trim(),
        category,
        content: content.trim(),
        excerpt: excerpt.trim() || undefined,
        published_date: publishedDate,
        source_url: sourceUrl.trim() || 'https://chanakyauniversity.edu.in',
        cover_image: coverImage || (galleryImages[0]?.url || '/chanakya-college.png'),
        images: galleryImages,
        is_featured: isFeatured,
        is_active: true
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to publish news.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="w-full max-w-4xl my-8 rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-chanakya-border dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 shadow-sm">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider bg-chanakya-gold text-chanakya-navy font-bold px-2 py-0.5 rounded-full">
                  OFFICIAL NEWS RELEASE
                </span>
                <span className="text-xs text-chanakya-slate">Happenings at Chanakya University</span>
              </div>
              <h2 className="font-serif font-bold text-xl sm:text-2xl text-chanakya-navy dark:text-white mt-0.5">
                {initialData ? 'Edit University News Story' : 'Publish News to Main Portal'}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-chanakya-slate hover:bg-chanakya-soft-grey dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* News Form */}
        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          
          {/* Title */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-chanakya-navy dark:text-white">
              Headline Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Chanakya University Signs Strategic MoU with Global Research Consortia"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue text-sm font-medium"
            />
          </div>

          {/* Category & Date Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block font-semibold text-chanakya-navy dark:text-white">
                News Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NewsCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white font-medium focus:outline-none focus:border-chanakya-blue"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-semibold text-chanakya-navy dark:text-white">
                Publication Date *
              </label>
              <input
                type="date"
                required
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white font-medium focus:outline-none focus:border-chanakya-blue"
              />
            </div>
          </div>

          {/* Photography Section */}
          <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-semibold text-chanakya-navy dark:text-white flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-chanakya-blue" />
                  Official Photography & Cover Image
                </span>
                <p className="text-[11px] text-chanakya-slate">
                  Upload event photos, select verified campus pictures, or paste image URLs.
                </p>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-chanakya-navy text-white text-[11px] font-semibold hover:bg-chanakya-navy-light shadow-xs cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? 'Uploading...' : 'Upload Photo'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {/* Presets Row */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] uppercase font-bold text-chanakya-slate tracking-wider">
                Or Pick Verified Chanakya Campus Image:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {PRESET_PHOTOS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`relative rounded-xl overflow-hidden border-2 transition-all group/preset text-left h-20 ${
                      coverImage === preset.url ? 'border-chanakya-gold ring-2 ring-chanakya-gold/30' : 'border-transparent hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.name}
                      className="w-full h-full object-cover group-hover/preset:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/40 p-1 flex flex-col justify-end">
                      <span className="text-[9px] text-white font-semibold leading-tight line-clamp-2">
                        {preset.name}
                      </span>
                    </div>
                    {coverImage === preset.url && (
                      <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-chanakya-gold text-chanakya-navy flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom URL & Caption Input */}
            <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
              <input
                type="url"
                placeholder="Or paste external image URL (https://...)"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                className="flex-1 w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                placeholder="Caption for photo (optional)"
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                className="w-full sm:w-48 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button
                type="button"
                onClick={handleAddCustomUrl}
                disabled={!customImageUrl.trim()}
                className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-chanakya-navy dark:text-white font-semibold disabled:opacity-40"
              >
                Add
              </button>
            </div>

            {/* Image Gallery Previews */}
            {galleryImages.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <span className="text-[10px] font-bold uppercase text-chanakya-slate">
                  Attached Photographs ({galleryImages.length}):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {galleryImages.map((img, idx) => (
                    <div
                      key={img.id || idx}
                      className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 group/item"
                    >
                      <img src={img.url} alt={img.caption || 'Attached'} className="w-full h-24 object-cover" />
                      <div className="p-1.5 text-[10px] truncate text-chanakya-slate bg-white dark:bg-slate-900">
                        {img.caption || 'No caption'}
                      </div>
                      {coverImage === img.url && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-chanakya-gold text-chanakya-navy font-bold text-[9px]">
                          Cover
                        </span>
                      )}
                      <div className="absolute top-1 right-1 flex items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => setCoverImage(img.url)}
                          title="Set as cover photo"
                          className="p-1 rounded-md bg-black/60 text-white hover:bg-chanakya-gold hover:text-chanakya-navy text-[9px]"
                        >
                          Cover
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="p-1 rounded-md bg-rose-600 text-white hover:bg-rose-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Excerpt Summary */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-chanakya-navy dark:text-white">
              Summary / Excerpt (displayed in cards on main page)
            </label>
            <textarea
              rows={2}
              placeholder="Brief 1-2 sentence overview shown in the news feed..."
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
            />
          </div>

          {/* Rich Content Editor with Table & Formatting Toolbar */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="block font-semibold text-chanakya-navy dark:text-white">
                Full Story Article Content & Data Tables *
              </label>

              {/* Write vs Preview Toggle */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('write')}
                  className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1 text-[11px] transition-colors ${
                    activeTab === 'write'
                      ? 'bg-white dark:bg-slate-700 text-chanakya-navy dark:text-white shadow-xs'
                      : 'text-chanakya-slate hover:text-chanakya-navy'
                  }`}
                >
                  <Edit className="w-3 h-3" />
                  <span>Editor</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1 text-[11px] transition-colors ${
                    activeTab === 'preview'
                      ? 'bg-white dark:bg-slate-700 text-chanakya-navy dark:text-white shadow-xs'
                      : 'text-chanakya-slate hover:text-chanakya-navy'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  <span>Live Preview</span>
                </button>
              </div>
            </div>

            {/* Rich Formatting Toolbar (Tables, Links, Headings, Callouts) */}
            <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setShowTableModal(true)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[11px] font-semibold text-chanakya-navy dark:text-white hover:bg-amber-50 flex items-center gap-1 transition-colors"
                title="Insert Markdown Data Table"
              >
                <TableIcon className="w-3.5 h-3.5 text-chanakya-gold" />
                <span>+ Insert Table</span>
              </button>

              <button
                type="button"
                onClick={handleInsertLink}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[11px] font-semibold text-chanakya-navy dark:text-white hover:bg-slate-50 flex items-center gap-1 transition-colors"
                title="Insert Link"
              >
                <LinkIcon className="w-3.5 h-3.5 text-chanakya-blue" />
                <span>+ Link</span>
              </button>

              <button
                type="button"
                onClick={handleInsertHeading}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[11px] font-semibold text-chanakya-navy dark:text-white hover:bg-slate-50 flex items-center gap-1 transition-colors"
                title="Insert Section Heading"
              >
                <Heading className="w-3.5 h-3.5 text-indigo-500" />
                <span>+ Heading</span>
              </button>

              <button
                type="button"
                onClick={handleInsertCallout}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[11px] font-semibold text-chanakya-navy dark:text-white hover:bg-slate-50 flex items-center gap-1 transition-colors"
                title="Insert Callout / Quote Box"
              >
                <Quote className="w-3.5 h-3.5 text-emerald-500" />
                <span>+ Callout</span>
              </button>
            </div>

            {/* Active Tab View */}
            {activeTab === 'write' ? (
              <textarea
                ref={contentTextareaRef}
                rows={8}
                required
                placeholder="Write comprehensive story body, research methodology, remarks, or paste markdown tables..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue leading-relaxed font-mono text-xs"
              />
            ) : (
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 min-h-[180px] max-h-96 overflow-y-auto">
                <RichArticleContent content={content} />
              </div>
            )}
          </div>

          {/* Table Inserter Popover Dialog */}
          {showTableModal && (
            <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-slate-800 border border-amber-300 dark:border-amber-700 space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <h4 className="font-serif font-bold text-xs text-chanakya-navy dark:text-white flex items-center gap-1.5">
                  <TableIcon className="w-4 h-4 text-chanakya-gold" />
                  Select Academic Table Template to Insert
                </h4>
                <button type="button" onClick={() => setShowTableModal(false)} className="p-1 text-slate-400">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setTablePreset('schedule')}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    tablePreset === 'schedule' ? 'bg-amber-100 border-amber-500 text-amber-900 font-bold' : 'bg-white dark:bg-slate-700 border-slate-200'
                  }`}
                >
                  <p className="text-xs">Event / Symposium Schedule</p>
                  <span className="text-[10px] text-slate-500 font-normal">Session | Speaker | Venue</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTablePreset('grants')}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    tablePreset === 'grants' ? 'bg-amber-100 border-amber-500 text-amber-900 font-bold' : 'bg-white dark:bg-slate-700 border-slate-200'
                  }`}
                >
                  <p className="text-xs">Research Grant Matrix</p>
                  <span className="text-[10px] text-slate-500 font-normal">Project | PI | Agency | Amount</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTablePreset('admissions')}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    tablePreset === 'admissions' ? 'bg-amber-100 border-amber-500 text-amber-900 font-bold' : 'bg-white dark:bg-slate-700 border-slate-200'
                  }`}
                >
                  <p className="text-xs">Academic Programmes & Seats</p>
                  <span className="text-[10px] text-slate-500 font-normal">Course | School | Intake</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTablePreset('custom')}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    tablePreset === 'custom' ? 'bg-amber-100 border-amber-500 text-amber-900 font-bold' : 'bg-white dark:bg-slate-700 border-slate-200'
                  }`}
                >
                  <p className="text-xs">Custom 3-Column Table</p>
                  <span className="text-[10px] text-slate-500 font-normal">Editable Rows & Values</span>
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowTableModal(false)}
                  className="px-3 py-1 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInsertTable}
                  className="px-4 py-1 rounded-lg bg-chanakya-navy text-white text-xs font-semibold shadow-xs"
                >
                  Insert Table Template
                </button>
              </div>
            </div>
          )}

          {/* Source Link & Featured Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-2">
            <div className="space-y-1">
              <label className="block font-semibold text-chanakya-navy dark:text-white">
                Official Press Release / Source URL
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 absolute left-3 top-2.5 text-chanakya-slate" />
                <input
                  type="url"
                  placeholder="https://chanakyauniversity.edu.in/..."
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-4">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 rounded-md text-chanakya-navy focus:ring-chanakya-blue"
                />
                <span className="font-semibold text-chanakya-navy dark:text-white">
                  Feature as Lead Banner Story on Main Page
                </span>
              </label>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-chanakya-border dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-chanakya-slate hover:bg-chanakya-soft-grey dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy shadow-md hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Publishing News...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>{initialData ? 'Update News Story' : 'Publish University News'}</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
