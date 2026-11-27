import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  ExternalLink, 
  Edit3, 
  Plus, 
  Trash2, 
  Check, 
  X, 
  Image as ImageIcon,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { CarouselSlide } from '../../types';
import { api } from '../../services/api';

const DEFAULT_SLIDES: CarouselSlide[] = [
  {
    id: 'slide-claws-2026',
    title: 'Chanakya Lake Watch System (CLaWS)',
    subtitle: 'SPACE BASED LAKE MONITORING SYSTEM',
    tagline: 'Space technology for near real-time lake monitoring',
    badge_text: 'Centre for Sustainable Development & Lake Watch',
    cta_text: 'View Water Data →',
    cta_url: 'https://chanakyauniversity.edu.in/sustainability/',
    bg_gradient: 'from-[#012638] via-[#023b54] to-[#011c2a]',
    bg_image: '/official/news/chanakya-lake-watch-system.jpg',
    cover_image: '/official/news/chanakya-lake-watch-system.jpg',
    theme_color: 'cyan',
    order: 1,
    is_active: true
  },
  {
    id: 'slide-ascent-2026',
    title: 'ASCENT',
    subtitle: 'Vol 5 | Issue 1 | Jul-Sep 2026',
    tagline: "Chanakya University's Newsletter",
    badge_text: 'Faculty position – Computational Biology, Bioengineering & Neuroscience',
    cta_text: 'Know more >',
    cta_url: 'https://chanakyauniversity.edu.in/ascent-newsletter/',
    bg_gradient: 'from-[#2e1908] via-[#48280f] to-[#1a0e05]',
    bg_image: '/official/news/ascent-newsletter-cover.jpg',
    cover_image: '/official/news/ascent-newsletter-cover.jpg',
    theme_color: 'gold',
    order: 2,
    is_active: true
  },
  {
    id: 'slide-academic-complex-2026',
    title: 'State-of-the-Art Multidisciplinary Campus',
    subtitle: 'Global Campus, Devanahalli, Bengaluru',
    tagline: 'Advanced research facilities for Biosciences, Engineering & Computing',
    badge_text: 'Sitaram Jindal Academic Complex Dedication',
    cta_text: 'Explore Facilities >',
    cta_url: 'https://chanakyauniversity.edu.in/about-us/',
    bg_gradient: 'from-slate-950 via-chanakya-navy to-slate-900',
    bg_image: '/official/news/sitaram-jindal-hall.png',
    cover_image: '/official/news/sitaram-jindal-hall.png',
    theme_color: 'navy',
    order: 3,
    is_active: true
  },
  {
    id: 'slide-icmr-grant-2026',
    title: 'ICMR Extramural Research Grant Awarded',
    subtitle: 'School of Biosciences & Infectious Disease Lab',
    tagline: 'Pioneering investigations into mycobacterial physiology, iron homeostasis & AMR drug discovery',
    badge_text: 'Dr. Krishna Kurthkoti · Associate Professor',
    cta_text: 'Read Faculty Profile >',
    cta_url: 'https://chanakyauniversity.edu.in/faculty/dr-krishna-kurthkoti/',
    bg_gradient: 'from-indigo-950 via-slate-900 to-indigo-950',
    bg_image: '/official/faculty/dr-krishna-kurthkoti.jpg',
    cover_image: '/official/faculty/dr-krishna-kurthkoti.jpg',
    theme_color: 'indigo',
    order: 4,
    is_active: true
  }
];

export const ChanakyaHeroCarousel: React.FC = () => {
  const { currentUser } = useAppStore();
  const isAdmin = currentUser?.role === 'admin';

  const [slides, setSlides] = useState<CarouselSlide[]>(DEFAULT_SLIDES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<CarouselSlide | null>(null);

  // New slide form fields
  const [slideTitle, setSlideTitle] = useState('');
  const [slideSubtitle, setSlideSubtitle] = useState('');
  const [slideTagline, setSlideTagline] = useState('');
  const [slideBadge, setSlideBadge] = useState('');
  const [slideCtaText, setSlideCtaText] = useState('Know more >');
  const [slideCtaUrl, setSlideCtaUrl] = useState('#');
  const [slideCoverImage, setSlideCoverImage] = useState('/chanakya-college.png');
  const [slideTheme, setSlideTheme] = useState<'gold' | 'cyan' | 'navy' | 'indigo'>('gold');

  useEffect(() => {
    api.getCarouselSlides()
      .then((data) => {
        if (data && data.length > 0) {
          setSlides(data.filter(s => s.is_active));
        }
      })
      .catch(() => {});
  }, []);

  // Autoplay rotation every 6 seconds unless paused
  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [isPaused, slides.length]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slideTitle.trim()) return;

    const slidePayload: Partial<CarouselSlide> = {
      title: slideTitle.trim(),
      subtitle: slideSubtitle.trim(),
      tagline: slideTagline.trim(),
      badge_text: slideBadge.trim() || undefined,
      cta_text: slideCtaText.trim() || 'Know more >',
      cta_url: slideCtaUrl.trim() || '#',
      cover_image: slideCoverImage,
      bg_image: slideCoverImage,
      theme_color: slideTheme,
      bg_gradient: slideTheme === 'cyan'
        ? 'from-[#033649] via-[#025a7a] to-[#01222f]'
        : slideTheme === 'navy'
        ? 'from-slate-950 via-chanakya-navy to-slate-900'
        : slideTheme === 'indigo'
        ? 'from-indigo-950 via-slate-900 to-indigo-950'
        : 'from-[#2e1908] via-[#48280f] to-[#1a0e05]',
      order: editingSlide ? editingSlide.order : slides.length + 1,
      is_active: true
    };

    try {
      if (editingSlide) {
        await api.updateCarouselSlide(editingSlide.id, slidePayload);
        setSlides(prev => prev.map(s => s.id === editingSlide.id ? { ...s, ...slidePayload } as CarouselSlide : s));
      } else {
        const created = await api.createCarouselSlide(slidePayload);
        setSlides(prev => [...prev, created]);
      }
    } catch {
      // Local fallback
      if (editingSlide) {
        setSlides(prev => prev.map(s => s.id === editingSlide.id ? { ...s, ...slidePayload } as CarouselSlide : s));
      } else {
        setSlides(prev => [...prev, { id: `slide-${Date.now()}`, ...slidePayload } as CarouselSlide]);
      }
    }

    setEditingSlide(null);
    setSlideTitle('');
    setSlideSubtitle('');
    setSlideTagline('');
    setSlideBadge('');
  };

  const handleDeleteSlide = async (id: string) => {
    try {
      await api.deleteCarouselSlide(id);
    } catch {}
    setSlides(prev => prev.filter(s => s.id !== id));
  };

  // Get active slide for full presentation matching official Chanakya portal
  const currentSlide = slides[currentIndex] || DEFAULT_SLIDES[0];

  return (
    <div 
      className="relative w-full overflow-hidden bg-slate-950 select-none shadow-xl border-b border-chanakya-border/60"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      
      {/* Admin Management Floating Badge */}
      {isAdmin && (
        <div className="absolute top-4 right-4 z-40">
          <button
            onClick={() => {
              setEditingSlide(null);
              setIsManageModalOpen(true);
            }}
            className="px-3.5 py-1.5 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white text-xs font-semibold flex items-center gap-2 shadow-lg transition-all"
          >
            <Edit3 className="w-3.5 h-3.5 text-chanakya-gold" />
            <span>Manage Hero Slides ({slides.length})</span>
          </button>
        </div>
      )}

      {/* Active Hero Slide Container with Full Layout */}
      <div className={`relative min-h-[380px] sm:min-h-[460px] lg:min-h-[500px] flex items-center overflow-hidden bg-gradient-to-r ${currentSlide.bg_gradient || 'from-[#012638] via-[#023b54] to-[#011c2a]'}`}>
        
        {/* Subtle background ambient overlay */}
        <div 
          className="absolute inset-0 opacity-15 bg-cover bg-center pointer-events-none filter contrast-125" 
          style={{ backgroundImage: `url(${currentSlide.bg_image || currentSlide.cover_image || '/chanakya-college.png'})` }} 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30 pointer-events-none" />

        {/* Content Grid: Left Text + Right Visual Graphic */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-12 lg:px-16 py-8 sm:py-12 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
          
          {/* Left Column: Headlines & CTA */}
          <div className="flex-1 space-y-4 max-w-2xl">
            
            {/* Top Pill Outline / Badge */}
            <div className="flex flex-wrap items-center gap-2.5">
              {currentSlide.subtitle && (
                <span className={`px-3.5 py-1 rounded-full text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider backdrop-blur-md shadow-xs ${
                  currentSlide.theme_color === 'cyan'
                    ? 'bg-cyan-950/60 text-cyan-300 border border-cyan-400/80'
                    : currentSlide.theme_color === 'gold'
                    ? 'bg-amber-950/60 text-amber-300 border border-amber-400/80'
                    : currentSlide.theme_color === 'indigo'
                    ? 'bg-indigo-950/60 text-indigo-300 border border-indigo-400/80'
                    : 'bg-slate-900/60 text-slate-200 border border-slate-400/80'
                }`}>
                  {currentSlide.subtitle}
                </span>
              )}

              {currentSlide.badge_text && (
                <span className="text-[11px] font-semibold text-white/80 hidden sm:inline">
                  {currentSlide.badge_text}
                </span>
              )}
            </div>

            {/* Main Heading */}
            <h1 className="font-serif font-extrabold text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight drop-shadow-md">
              {currentSlide.title}
            </h1>

            {/* Tagline / Subtitle */}
            {currentSlide.tagline && (
              <p className="text-sm sm:text-base text-slate-200/90 font-sans leading-relaxed max-w-xl">
                {currentSlide.tagline}
              </p>
            )}

            {/* CTA Button with Direct Official Redirection */}
            <div className="pt-3 flex flex-wrap items-center gap-4">
              <a
                href={currentSlide.cta_url || 'https://chanakyauniversity.edu.in'}
                target="_blank"
                rel="noopener noreferrer"
                style={currentSlide.theme_color === 'cyan' ? { backgroundColor: '#00ADC6' } : undefined}
                className={`inline-flex items-center gap-2.5 px-7 py-3 rounded-full font-bold text-xs sm:text-sm shadow-xl transition-all transform hover:scale-105 ${
                  currentSlide.theme_color === 'cyan'
                    ? 'text-slate-950 hover:bg-[#0096ad]'
                    : currentSlide.theme_color === 'gold'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950'
                    : currentSlide.theme_color === 'indigo'
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    : 'bg-white hover:bg-slate-100 text-chanakya-navy'
                }`}
              >
                <span>{currentSlide.cta_text || 'Know more >'}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href={currentSlide.cta_url || 'https://chanakyauniversity.edu.in'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-white/70 hover:text-white flex items-center gap-1.5 underline underline-offset-4 decoration-white/40 hover:decoration-white transition-all"
              >
                <span>View on chanakyauniversity.edu.in</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Bottom Campus Provenance Line */}
            <div className="pt-2 text-[10px] text-white/40 font-mono flex items-center gap-2">
              <span>Chanakya University · Bengaluru</span>
              <span>•</span>
              <span>Verified Institutional Dispatches</span>
            </div>
          </div>

          {/* Right Column: Visual Graphic (3D Model / Newsletter Cover / Infrastructure Photo) */}
          <div className="flex-1 flex flex-col items-center lg:items-end justify-center w-full">
            {currentSlide.badge_text && (
              <div className="mb-2 text-right hidden lg:block">
                <span className={`text-xs font-semibold ${
                  currentSlide.theme_color === 'cyan' ? 'text-cyan-300' : 'text-amber-300'
                }`}>
                  {currentSlide.badge_text}
                </span>
              </div>
            )}

            <a
              href={currentSlide.cta_url || 'https://chanakyauniversity.edu.in'}
              target="_blank"
              rel="noopener noreferrer"
              className="relative group block max-w-lg w-full transition-transform hover:scale-102"
            >
              {currentSlide.theme_color === 'cyan' ? (
                /* CLaWS 3D Isometric Lake cutaway graphic matching user screenshot */
                <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-cyan-400/30 bg-slate-950/40 p-2 backdrop-blur-xs">
                  <img
                    src={currentSlide.cover_image || '/official/news/chanakya-lake-watch-system.jpg'}
                    alt={currentSlide.title}
                    className="w-full h-auto max-h-[320px] sm:max-h-[360px] object-contain rounded-xl"
                  />
                  <div className="absolute bottom-4 right-4 px-3 py-1 rounded-full bg-black/70 text-cyan-300 text-[10px] font-mono border border-cyan-400/40 backdrop-blur-md flex items-center gap-1.5">
                    <span>Live Water Observation Model</span>
                    <ExternalLink className="w-3 h-3" />
                  </div>
                </div>
              ) : currentSlide.theme_color === 'gold' ? (
                /* Ascent Newsletter Cover Mockup */
                <div className="flex items-center justify-center p-4">
                  <div className="w-48 sm:w-60 lg:w-64 rounded-xl overflow-hidden shadow-2xl border-2 border-amber-400/30 transform -rotate-1 group-hover:rotate-0 transition-transform">
                    <img
                      src={currentSlide.cover_image || '/official/news/ascent-newsletter-cover.jpg'}
                      alt={currentSlide.title}
                      className="w-full h-auto object-cover max-h-80"
                    />
                  </div>
                </div>
              ) : (
                /* Campus / Faculty Photograph */
                <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-slate-950/40 p-1.5">
                  <img
                    src={currentSlide.cover_image || '/chanakya-college.png'}
                    alt={currentSlide.title}
                    className="w-full h-auto max-h-[320px] object-cover rounded-xl"
                  />
                </div>
              )}
            </a>
          </div>

        </div>
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={handlePrev}
        className="absolute left-3 top-1/2 -translate-y-1/2 z-30 p-2 sm:p-3 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md border border-white/20 transition-all opacity-80 hover:opacity-100"
        title="Previous banner"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        onClick={handleNext}
        className="absolute right-3 top-1/2 -translate-y-1/2 z-30 p-2 sm:p-3 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md border border-white/20 transition-all opacity-80 hover:opacity-100"
        title="Next banner"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Pagination Dots (matching ● ● ● ● ● ● ● ● in screenshot) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentIndex(idx)}
            className={`transition-all rounded-full ${
              idx === currentIndex
                ? 'w-7 h-2 bg-chanakya-gold shadow-md'
                : 'w-2 h-2 bg-white/50 hover:bg-white/80'
            }`}
            title={`Slide ${idx + 1}`}
          />
        ))}
      </div>

      {/* Admin Manage Slides Modal */}
      {isManageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-chanakya-text dark:text-white">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6 animate-scale-up">
            
            <div className="flex items-center justify-between pb-3 border-b border-chanakya-border dark:border-slate-800">
              <div>
                <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
                  Manage Hero Carousel Banner Slides
                </h3>
                <p className="text-xs text-chanakya-slate">
                  Reorder, customize headlines, set background photographs, and update CTA buttons.
                </p>
              </div>
              <button onClick={() => setIsManageModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Existing Slides List */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-chanakya-slate">
                Current Slides ({slides.length}):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {slides.map((s, idx) => (
                  <div key={s.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={s.cover_image || '/chanakya-college.png'} alt={s.title} className="w-12 h-10 object-cover rounded-lg border shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-chanakya-navy dark:text-white truncate">{s.title}</p>
                        <span className="text-[10px] text-chanakya-slate truncate block">{s.subtitle || s.tagline}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSlide(s);
                          setSlideTitle(s.title);
                          setSlideSubtitle(s.subtitle || '');
                          setSlideTagline(s.tagline || '');
                          setSlideBadge(s.badge_text || '');
                          setSlideCtaText(s.cta_text || 'Know more >');
                          setSlideCtaUrl(s.cta_url || '#');
                          setSlideCoverImage(s.cover_image || '/chanakya-college.png');
                          setSlideTheme((s.theme_color as any) || 'gold');
                        }}
                        className="p-1.5 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-white dark:hover:bg-slate-700"
                        title="Edit slide"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(s.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Delete slide"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Slide Editor Form */}
            <form onSubmit={handleSaveSlide} className="space-y-4 pt-3 border-t border-chanakya-border dark:border-slate-800 text-xs">
              <h4 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">
                {editingSlide ? `Edit Slide: "${editingSlide.title}"` : '+ Add New Hero Carousel Slide'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Headline Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ASCENT or Centre for Sustainable Development"
                    value={slideTitle}
                    onChange={(e) => setSlideTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Subtitle / Issue Details</label>
                  <input
                    type="text"
                    placeholder="e.g. Vol 5 | Issue 1 | Jul-Sep 2026"
                    value={slideSubtitle}
                    onChange={(e) => setSlideSubtitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Tagline / Excerpt</label>
                <input
                  type="text"
                  placeholder="e.g. Chanakya University's Newsletter or Space technology for near real-time lake monitoring"
                  value={slideTagline}
                  onChange={(e) => setSlideTagline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Badge Text</label>
                  <input
                    type="text"
                    placeholder="e.g. Faculty positions or SPACE LAKE WATCH"
                    value={slideBadge}
                    onChange={(e) => setSlideBadge(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Button Text</label>
                  <input
                    type="text"
                    placeholder="e.g. Know more >"
                    value={slideCtaText}
                    onChange={(e) => setSlideCtaText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Button Target Link</label>
                  <input
                    type="url"
                    placeholder="https://chanakyauniversity.edu.in/..."
                    value={slideCtaUrl}
                    onChange={(e) => setSlideCtaUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Cover / Background Photograph</label>
                  <select
                    value={slideCoverImage}
                    onChange={(e) => setSlideCoverImage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="/chanakya-college.png">Sitaram Jindal Academic Complex</option>
                    <option value="/chanakya-campus.png">Devanahalli Campus Grounds</option>
                    <option value="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=1200">Lake Watch & Water Science</option>
                    <option value="https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&q=80&w=1200">Biophysical Lab Research</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Theme Gradient</label>
                  <select
                    value={slideTheme}
                    onChange={(e) => setSlideTheme(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="gold">Gold & Amber (Ascent Style)</option>
                    <option value="cyan">Deep Cyan (CLaWS Lake Watch Style)</option>
                    <option value="navy">Chanakya Navy & Slate</option>
                    <option value="indigo">Deep Indigo (Research Grant Style)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingSlide(null);
                    setIsManageModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl font-semibold text-chanakya-slate hover:bg-slate-100"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy shadow-md"
                >
                  {editingSlide ? 'Update Slide' : 'Add Slide'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
