import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ResearchPaper } from '../../types';
import { useAppStore } from '../../stores/useAppStore';
import { 
  Bookmark, 
  BookmarkCheck, 
  Share2, 
  ExternalLink, 
  FileText, 
  ChevronDown, 
  ChevronUp, 
  Quote, 
  FolderPlus, 
  Check, 
  Sparkles,
  BookOpen
} from 'lucide-react';

interface PaperCardProps {
  paper: ResearchPaper;
  showAddNotes?: boolean;
}

export const PaperCard: React.FC<PaperCardProps> = ({ paper, showAddNotes = false }) => {
  const { toggleSavePaper, collections, addPaperToCollection, updatePaperNotes } = useAppStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [showCollectionModal, setShowCollectionModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [notes, setNotes] = useState(paper.notes || '');

  const handleCopyCitation = () => {
    const text = `${paper.authors.join(', ')} (${paper.publicationYear}). "${paper.title}". ${paper.journalOrConference}.${paper.doi ? ` DOI: https://doi.org/${paper.doi}` : ''}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveNotes = () => {
    updatePaperNotes(paper.id, notes);
    setShowNoteEditor(false);
  };

  const getSourceBadgeColor = (source: string) => {
    switch (source) {
      case 'arXiv':
        return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900';
      case 'OpenAlex':
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900';
      case 'Semantic Scholar':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900';
      case 'Curated RSS':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900';
      default:
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900';
    }
  };

  return (
    <div className="group rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between">
      <div>
        {/* Top Header: Sources & Save Button */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Merged Source Labels (F4 Requirement) */}
            {(paper.sources || [paper.source]).map((s) => (
              <span
                key={s}
                className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${getSourceBadgeColor(s)}`}
              >
                {s}
              </span>
            ))}
            <span className="text-xs text-chanakya-slate">·</span>
            <span className="text-xs font-semibold text-chanakya-slate">
              {paper.publicationYear}
            </span>
          </div>

          <button
            onClick={() => toggleSavePaper(paper.id)}
            className={`p-2 rounded-xl border transition-all ${
              paper.isSaved
                ? 'bg-chanakya-gold text-white border-chanakya-gold shadow-sm'
                : 'bg-white dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white border-chanakya-border dark:border-chanakya-dark-border hover:bg-chanakya-soft-grey'
            }`}
            title={paper.isSaved ? 'Saved in your Library' : 'Save paper to Library'}
          >
            {paper.isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>
        </div>

        {/* Paper Title */}
        <Link
          to={`/papers/${paper.id}`}
          className="font-serif font-bold text-base sm:text-lg text-chanakya-navy dark:text-white group-hover:text-chanakya-blue dark:group-hover:text-chanakya-gold transition-colors leading-snug line-clamp-2"
        >
          {paper.title}
        </Link>

        {/* Authors & Journal */}
        <div className="mt-2 text-xs text-chanakya-slate space-y-1">
          <p className="font-medium text-chanakya-text dark:text-slate-300">
            {paper.authors.join(', ')}
          </p>
          <p className="italic text-chanakya-slate font-serif line-clamp-1">
            {paper.journalOrConference}
          </p>
        </div>

        {/* Abstract with Expand / Collapse */}
        <div className="mt-3">
          <p className={`text-xs text-chanakya-text/80 dark:text-slate-300/80 leading-relaxed ${!isExpanded ? 'line-clamp-3' : ''}`}>
            {paper.abstract}
          </p>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="mt-1 text-[11px] font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline flex items-center gap-1"
          >
            {isExpanded ? (
              <>Show less <ChevronUp className="w-3 h-3" /></>
            ) : (
              <>Read abstract <ChevronDown className="w-3 h-3" /></>
            )}
          </button>
        </div>

        {/* Research Keywords */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {paper.keywords.map((kw) => (
            <span
              key={kw}
              className="text-[11px] px-2 py-0.5 rounded-md bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate dark:text-slate-300"
            >
              #{kw}
            </span>
          ))}
        </div>

        {/* Private Notes Section (for Saved Papers view) */}
        {(showAddNotes || paper.notes) && (
          <div className="mt-4 p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40">
            <div className="flex items-center justify-between text-xs font-semibold text-amber-900 dark:text-amber-200 mb-1">
              <span className="flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" />
                Private Scholar Notes
              </span>
              <button
                onClick={() => setShowNoteEditor(!showNoteEditor)}
                className="text-[11px] text-amber-700 dark:text-amber-300 hover:underline"
              >
                {showNoteEditor ? 'Close' : 'Edit note'}
              </button>
            </div>

            {showNoteEditor ? (
              <div className="mt-2 space-y-2">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Record your thoughts, research methodology notes, or peer review observations..."
                  className="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-chanakya-text dark:text-slate-100 focus:outline-none"
                  rows={3}
                />
                <button
                  onClick={handleSaveNotes}
                  className="px-3 py-1 bg-amber-700 text-white rounded-md text-xs font-medium hover:bg-amber-800 transition-colors"
                >
                  Save Note
                </button>
              </div>
            ) : (
              <p className="text-xs text-amber-950 dark:text-amber-100/90 italic">
                {paper.notes || 'No private notes added yet. Click "Edit note" to add your observations.'}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Card Footer: Metadata & Actions */}
      <div className="mt-5 pt-3.5 border-t border-chanakya-border/70 dark:border-chanakya-dark-border/70 flex flex-wrap items-center justify-between gap-3 text-xs text-chanakya-slate">
        <div className="flex items-center gap-3">
          <span title="Citations">
            <strong className="text-chanakya-navy dark:text-white font-mono">{paper.citationCount}</strong> citations
          </span>
          <span>·</span>
          <span title="Members who saved this">
            <strong className="text-chanakya-navy dark:text-white font-mono">{paper.savedByCount}</strong> saves
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5">
          {/* Add to Collection Modal Button */}
          <button
            onClick={() => setShowCollectionModal(!showCollectionModal)}
            className="p-1.5 rounded-lg hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors"
            title="Add to Collection"
          >
            <FolderPlus className="w-4 h-4" />
          </button>

          {/* Copy Citation */}
          <button
            onClick={handleCopyCitation}
            className="p-1.5 rounded-lg hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors"
            title="Copy BibTeX / APA Citation"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Quote className="w-4 h-4" />}
          </button>

          {/* External DOI Link */}
          {paper.url && (
            <a
              href={paper.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors"
              title="Open Source Link"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}

          {/* View Details */}
          <Link
            to={`/papers/${paper.id}`}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy transition-colors ml-1"
          >
            Details
          </Link>
        </div>
      </div>

      {/* Add to Collection Popover */}
      {showCollectionModal && (
        <div 
          className="mt-3 p-3 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 animate-fade-in"
          onMouseLeave={() => setShowCollectionModal(false)}
        >
          <p className="text-xs font-bold text-chanakya-navy dark:text-white mb-2">
            Select a Collection:
          </p>
          <div className="space-y-1 max-h-36 overflow-y-auto">
            {collections.map((col) => {
              const isIn = col.paperIds.includes(paper.id);
              return (
                <button
                  key={col.id}
                  onClick={() => {
                    addPaperToCollection(col.id, paper.id);
                    setShowCollectionModal(false);
                  }}
                  className={`w-full text-left text-xs px-2.5 py-1.5 rounded-md flex items-center justify-between transition-colors ${
                    isIn 
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200' 
                      : 'hover:bg-white dark:hover:bg-slate-700 text-chanakya-text dark:text-slate-200'
                  }`}
                >
                  <span className="truncate">{col.title}</span>
                  {isIn ? (
                    <span className="text-[10px] font-bold">Added</span>
                  ) : (
                    <span className="text-[10px] text-chanakya-blue dark:text-chanakya-gold">+ Add</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
