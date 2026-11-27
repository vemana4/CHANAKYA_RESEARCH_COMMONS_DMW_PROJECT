import React, { useState, useEffect, useCallback } from 'react';
import { PostImage } from '../../types';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Download,
  Image as ImageIcon 
} from 'lucide-react';

interface PostImageGalleryProps {
  images?: PostImage[];
  title?: string;
}

export const PostImageGallery: React.FC<PostImageGalleryProps> = ({ images, title }) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  if (!images || images.length === 0) return null;

  const count = images.length;

  const openLightbox = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIdx(index);
    setIsZoomed(false);
  };

  const closeLightbox = () => {
    setActiveIdx(null);
    setIsZoomed(false);
  };

  const nextImage = useCallback(() => {
    if (activeIdx === null) return;
    setActiveIdx((activeIdx + 1) % count);
    setIsZoomed(false);
  }, [activeIdx, count]);

  const prevImage = useCallback(() => {
    if (activeIdx === null) return;
    setActiveIdx((activeIdx - 1 + count) % count);
    setIsZoomed(false);
  }, [activeIdx, count]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeIdx === null) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') nextImage();
      if (e.key === 'ArrowLeft') prevImage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIdx, nextImage, prevImage]);

  return (
    <div className="my-3.5 rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800/90 shadow-2xs">
      
      {/* 1. SINGLE IMAGE */}
      {count === 1 && (
        <div 
          onClick={(e) => openLightbox(0, e)}
          className="relative group/img cursor-pointer overflow-hidden bg-slate-950 flex items-center justify-center max-h-[420px]"
        >
          <img
            src={images[0].url}
            alt={images[0].altText || images[0].caption || title || 'Research photo'}
            className="w-full h-full object-cover max-h-[420px] group-hover/img:scale-[1.01] transition-transform duration-300"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/20 transition-colors flex items-center justify-center">
            <span className="opacity-0 group-hover/img:opacity-100 transition-opacity bg-black/70 backdrop-blur-xs text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg">
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Click to Expand</span>
            </span>
          </div>
          {images[0].caption && (
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 text-white text-xs">
              <p className="line-clamp-2">{images[0].caption}</p>
            </div>
          )}
        </div>
      )}

      {/* 2. TWO IMAGES */}
      {count === 2 && (
        <div className="grid grid-cols-2 gap-1.5 h-60 sm:h-72 bg-slate-100 dark:bg-slate-900">
          {images.slice(0, 2).map((img, idx) => (
            <div
              key={idx}
              onClick={(e) => openLightbox(idx, e)}
              className="relative group/img cursor-pointer h-full overflow-hidden"
            >
              <img
                src={img.url}
                alt={img.altText || img.caption || `Image ${idx + 1}`}
                className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/20 transition-colors flex items-center justify-center">
                <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover/img:opacity-100 transition-opacity drop-shadow" />
              </div>
              {img.caption && (
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2 text-white text-[11px] truncate">
                  {img.caption}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 3. THREE IMAGES */}
      {count === 3 && (
        <div className="grid grid-cols-3 gap-1.5 h-64 sm:h-80 bg-slate-100 dark:bg-slate-900">
          {/* Main larger image spanning 2 columns */}
          <div
            onClick={(e) => openLightbox(0, e)}
            className="col-span-2 relative group/img cursor-pointer h-full overflow-hidden"
          >
            <img
              src={images[0].url}
              alt={images[0].altText || images[0].caption || 'Image 1'}
              className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/20 transition-colors flex items-center justify-center">
              <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover/img:opacity-100 transition-opacity drop-shadow" />
            </div>
            {images[0].caption && (
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2 text-white text-xs truncate">
                {images[0].caption}
              </div>
            )}
          </div>

          {/* 2 stacked images on right */}
          <div className="col-span-1 grid grid-rows-2 gap-1.5 h-full">
            {images.slice(1, 3).map((img, idx) => (
              <div
                key={idx + 1}
                onClick={(e) => openLightbox(idx + 1, e)}
                className="relative group/img cursor-pointer h-full overflow-hidden"
              >
                <img
                  src={img.url}
                  alt={img.altText || img.caption || `Image ${idx + 2}`}
                  className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/20 transition-colors flex items-center justify-center">
                  <Maximize2 className="w-4 h-4 text-white opacity-0 group-hover/img:opacity-100 transition-opacity drop-shadow" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. FOUR IMAGES (2x2 Grid) */}
      {count === 4 && (
        <div className="grid grid-cols-2 gap-1.5 h-64 sm:h-80 bg-slate-100 dark:bg-slate-900">
          {images.map((img, idx) => (
            <div
              key={idx}
              onClick={(e) => openLightbox(idx, e)}
              className="relative group/img cursor-pointer h-full overflow-hidden"
            >
              <img
                src={img.url}
                alt={img.altText || img.caption || `Image ${idx + 1}`}
                className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/20 transition-colors flex items-center justify-center">
                <Maximize2 className="w-4 h-4 text-white opacity-0 group-hover/img:opacity-100 transition-opacity drop-shadow" />
              </div>
              {img.caption && (
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-1.5 text-white text-[10px] truncate">
                  {img.caption}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 5+ IMAGES (2x2 Grid with +N Overlay) */}
      {count >= 5 && (
        <div className="grid grid-cols-2 gap-1.5 h-64 sm:h-80 bg-slate-100 dark:bg-slate-900">
          {images.slice(0, 3).map((img, idx) => (
            <div
              key={idx}
              onClick={(e) => openLightbox(idx, e)}
              className="relative group/img cursor-pointer h-full overflow-hidden"
            >
              <img
                src={img.url}
                alt={img.altText || img.caption || `Image ${idx + 1}`}
                className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/20 transition-colors flex items-center justify-center">
                <Maximize2 className="w-4 h-4 text-white opacity-0 group-hover/img:opacity-100 transition-opacity drop-shadow" />
              </div>
            </div>
          ))}

          {/* 4th image with overlay */}
          <div
            onClick={(e) => openLightbox(3, e)}
            className="relative cursor-pointer h-full overflow-hidden group/overlay"
          >
            <img
              src={images[3].url}
              alt={images[3].altText || 'Additional images'}
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-slate-950/70 group-hover/overlay:bg-slate-950/80 transition-colors flex flex-col items-center justify-center text-white">
              <span className="font-serif font-bold text-xl sm:text-2xl drop-shadow">
                +{count - 3}
              </span>
              <span className="text-[11px] font-medium tracking-wide uppercase opacity-85">
                View Gallery
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------- */}
      {/* FULLSCREEN LIGHTBOX VIEWER */}
      {/* ------------------------------------------------------------------- */}
      {activeIdx !== null && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between animate-fade-in select-none"
          onClick={closeLightbox}
        >
          {/* Top Bar: Controls */}
          <div 
            className="p-4 sm:p-5 flex items-center justify-between text-white z-10 bg-gradient-to-b from-black/80 to-transparent"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-white/10 text-white border border-white/20">
                {activeIdx + 1} / {count}
              </span>
              {title && (
                <span className="text-xs text-slate-300 font-medium truncate max-w-xs sm:max-w-md hidden sm:inline">
                  {title}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsZoomed(!isZoomed)}
                className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                title={isZoomed ? 'Zoom out' : 'Zoom in'}
              >
                {isZoomed ? <ZoomOut className="w-5 h-5" /> : <ZoomIn className="w-5 h-5" />}
              </button>

              <a
                href={images[activeIdx].url}
                download={images[activeIdx].filename || `research-photo-${activeIdx + 1}.jpg`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                title="Download full resolution photo"
              >
                <Download className="w-5 h-5" />
              </a>

              <button
                onClick={closeLightbox}
                className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors ml-2"
                title="Close viewer (Esc)"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Central Image Canvas */}
          <div 
            className="flex-1 relative flex items-center justify-center p-2 sm:p-6 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Nav Arrow */}
            {count > 1 && (
              <button
                onClick={prevImage}
                className="absolute left-3 sm:left-6 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white/90 hover:text-white transition-all z-20 backdrop-blur-xs border border-white/10 hover:scale-110 focus:outline-none"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {/* Displayed Image */}
            <div className={`transition-all duration-300 ${isZoomed ? 'scale-150 cursor-zoom-out' : 'scale-100 cursor-zoom-in'}`} onClick={() => setIsZoomed(!isZoomed)}>
              <img
                src={images[activeIdx].url}
                alt={images[activeIdx].altText || images[activeIdx].caption || `Photo ${activeIdx + 1}`}
                className="max-h-[75vh] max-w-[90vw] object-contain rounded-xl shadow-2xl transition-all"
              />
            </div>

            {/* Right Nav Arrow */}
            {count > 1 && (
              <button
                onClick={nextImage}
                className="absolute right-3 sm:right-6 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white/90 hover:text-white transition-all z-20 backdrop-blur-xs border border-white/10 hover:scale-110 focus:outline-none"
                aria-label="Next photo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Bottom Bar: Caption and Thumbnails */}
          <div 
            className="p-4 sm:p-5 bg-gradient-to-t from-black/90 via-black/60 to-transparent text-white text-center z-10"
            onClick={(e) => e.stopPropagation()}
          >
            {images[activeIdx].caption && (
              <p className="text-xs sm:text-sm font-medium text-slate-200 max-w-2xl mx-auto leading-relaxed mb-3">
                {images[activeIdx].caption}
              </p>
            )}

            {/* Thumbnail Navigation Strip */}
            {count > 1 && (
              <div className="flex items-center justify-center gap-2 overflow-x-auto max-w-lg mx-auto py-1">
                {images.map((thumb, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveIdx(idx);
                      setIsZoomed(false);
                    }}
                    className={`w-11 h-11 sm:w-13 sm:h-13 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
                      idx === activeIdx 
                        ? 'border-chanakya-gold scale-105 ring-2 ring-chanakya-gold/40' 
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={thumb.url}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
