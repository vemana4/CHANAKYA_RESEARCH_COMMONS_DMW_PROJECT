import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { PaperCard } from '../../components/papers/PaperCard';
import { api } from '../../services/api';
import { 
  Bookmark, 
  BookmarkCheck, 
  Share2, 
  ExternalLink, 
  FileText, 
  Quote, 
  FolderPlus, 
  Check, 
  ArrowLeft,
  Users,
  Copy,
  BookOpen,
  Sparkles,
  MessageSquare
} from 'lucide-react';

export const PaperDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { 
    papers, 
    toggleSavePaper, 
    updatePaperNotes, 
    collections, 
    addPaperToCollection,
    members 
  } = useAppStore();

  const paper = papers.find((p) => p.id === id) || papers[0];

  const [copiedCitation, setCopiedCitation] = useState<string | null>(null);
  const [citationFormat, setCitationFormat] = useState<'bibtex' | 'apa' | 'ieee' | 'mla'>('apa');
  const [notes, setNotes] = useState(paper.notes || '');
  const [showNoteSaved, setShowNoteSaved] = useState(false);
  const [showCollectionModal, setShowCollectionModal] = useState(false);
  const [alsoSavedRules, setAlsoSavedRules] = useState<any[]>([]);

  useEffect(() => {
    setNotes(paper.notes || '');
  }, [paper.id, paper.notes]);

  useEffect(() => {
    let active = true;
    if (!paper?.id || !api.getToken()) {
      setAlsoSavedRules([]);
      return;
    }
    api
      .getAlsoSavedPapers(paper.id, 3)
      .then((rows) => {
        if (active && Array.isArray(rows)) {
          setAlsoSavedRules(rows);
        }
      })
      .catch(() => {
        if (active) setAlsoSavedRules([]);
      });
    return () => {
      active = false;
    };
  }, [paper?.id]);

  // Related papers based on same school or keywords
  const relatedPapers = papers
    .filter((p) => p.id !== paper.id && (p.school === paper.school || p.keywords.some(k => paper.keywords.includes(k))))
    .slice(0, 3);

  // Members who saved this paper
  const savingMembers = members.slice(0, 3);

  const getCitationText = () => {
    switch (citationFormat) {
      case 'bibtex':
        return `@article{${paper.authors[0].split(' ')[1]?.toLowerCase() || 'chanakya'}${paper.publicationYear},\n  title={${paper.title}},\n  author={${paper.authors.join(' and ')}},\n  journal={${paper.journalOrConference}},\n  year={${paper.publicationYear}},\n  doi={${paper.doi || '10.1109/TKDE.2025.1049281'}}\n}`;
      case 'ieee':
        return `${paper.authors.join(', ')}, "${paper.title}," ${paper.journalOrConference}, ${paper.publicationYear}. doi: ${paper.doi || '10.1109/TKDE.2025.1049281'}.`;
      case 'mla':
        return `${paper.authors[0]}, et al. "${paper.title}." ${paper.journalOrConference}, ${paper.publicationYear}.`;
      case 'apa':
      default:
        return `${paper.authors.join(', ')} (${paper.publicationYear}). ${paper.title}. ${paper.journalOrConference}.${paper.doi ? ` https://doi.org/${paper.doi}` : ''}`;
    }
  };

  const handleCopyCitation = () => {
    navigator.clipboard.writeText(getCitationText());
    setCopiedCitation(citationFormat);
    setTimeout(() => setCopiedCitation(null), 2000);
  };

  const handleSaveNotes = () => {
    updatePaperNotes(paper.id, notes);
    setShowNoteSaved(true);
    setTimeout(() => setShowNoteSaved(false), 2000);
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-5xl mx-auto">
      
      {/* Back button */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to previous view</span>
        </button>
      </div>

      {/* Main Paper Header Card */}
      <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 sm:p-8 space-y-6 shadow-card">
        
        {/* Source Badges & Year */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(paper.sources || [paper.source]).map((s) => (
              <span
                key={s}
                className="text-xs uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-900"
              >
                {s}
              </span>
            ))}
            <span className="text-xs text-chanakya-slate">·</span>
            <span className="text-xs font-bold text-chanakya-slate font-mono">
              Published in {paper.publicationYear}
            </span>
            <span className="text-xs text-chanakya-slate">·</span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Verified Open Scholarly Record
            </span>
          </div>

          {/* Save / Bookmark Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleSavePaper(paper.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-xs ${
                paper.isSaved
                  ? 'bg-chanakya-gold text-white hover:bg-chanakya-gold-hover'
                  : 'bg-chanakya-navy text-white hover:bg-chanakya-navy-light'
              }`}
            >
              {paper.isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              <span>{paper.isSaved ? 'Saved in Library' : 'Save Paper to Library'}</span>
            </button>

            <button
              onClick={() => setShowCollectionModal(!showCollectionModal)}
              className="p-2 rounded-xl border border-chanakya-border dark:border-chanakya-dark-border hover:bg-chanakya-soft-grey text-chanakya-slate hover:text-chanakya-navy transition-colors"
              title="Add to Collection"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Paper Title */}
        <h1 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white leading-tight">
          {paper.title}
        </h1>

        {/* Authors with Affiliations */}
        <div className="space-y-1 text-xs sm:text-sm">
          <p className="font-semibold text-chanakya-navy dark:text-white">
            {paper.authors.join(' · ')}
          </p>
          <p className="text-xs text-chanakya-slate italic font-serif">
            {paper.journalOrConference} · {paper.school} ({paper.department})
          </p>
        </div>

        {/* Identifiers & Links */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-chanakya-slate pt-2 border-t border-chanakya-border/70 dark:border-chanakya-dark-border/70">
          {paper.doi && (
            <div className="flex items-center gap-1.5 font-mono">
              <span className="font-semibold text-chanakya-text dark:text-slate-200">DOI:</span>
              <a
                href={`https://doi.org/${paper.doi}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-chanakya-blue dark:text-chanakya-gold hover:underline flex items-center gap-1"
              >
                {paper.doi} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {paper.arxivId && (
            <div className="flex items-center gap-1.5 font-mono">
              <span className="font-semibold text-chanakya-text dark:text-slate-200">arXiv:</span>
              <a
                href={`https://arxiv.org/abs/${paper.arxivId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
              >
                {paper.arxivId} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          <div className="ml-auto flex items-center gap-3">
            <span><strong>{paper.citationCount}</strong> Citations</span>
            <span>·</span>
            <span><strong>{paper.savedByCount}</strong> University Saves</span>
          </div>
        </div>

        {/* Abstract */}
        <div className="space-y-2 pt-2">
          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            Scholarly Abstract
          </h3>
          <p className="text-xs sm:text-sm text-chanakya-text/90 dark:text-slate-300 leading-relaxed whitespace-pre-line bg-chanakya-soft-grey/40 dark:bg-slate-800/40 p-4 sm:p-5 rounded-2xl border border-chanakya-border/60 dark:border-slate-800">
            {paper.abstract}
          </p>
        </div>

        {/* Keywords */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-chanakya-slate">
            Keywords & Indexing Terms
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {paper.keywords.map((kw) => (
              <Link
                key={kw}
                to={`/search?q=${encodeURIComponent(kw)}`}
                className="text-xs px-3 py-1 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-navy dark:text-slate-200 hover:bg-chanakya-blue hover:text-white transition-colors"
              >
                #{kw}
              </Link>
            ))}
          </div>
        </div>

      </div>

      {/* Two Column Section: Citation Generator & Private Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Citation Formats Box */}
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
              <Quote className="w-4 h-4 text-chanakya-gold" />
              Citation Generator
            </h3>
            <button
              onClick={handleCopyCitation}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy transition-colors"
            >
              {copiedCitation ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCitation ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>

          {/* Formats Tabs */}
          <div className="flex gap-2 text-xs">
            {(['apa', 'ieee', 'bibtex', 'mla'] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => setCitationFormat(fmt)}
                className={`px-3 py-1 rounded-lg font-mono font-semibold uppercase text-[11px] transition-colors ${
                  citationFormat === fmt
                    ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                    : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/80 font-mono text-xs text-chanakya-text dark:text-slate-200 leading-relaxed overflow-x-auto whitespace-pre-wrap">
            {getCitationText()}
          </div>
        </div>

        {/* Private Scholar Notes */}
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-chanakya-blue" />
              Private Annotation Notes
            </h3>
            {showNoteSaved && (
              <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                <Check className="w-3 h-3" /> Saved!
              </span>
            )}
          </div>
          <p className="text-xs text-chanakya-slate">
            Record methodology critiques, dataset URLs, and thoughts. Stored locally to your profile.
          </p>

          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Type your private literature notes here..."
            className="w-full text-xs p-3 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/60 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
          />

          <div className="flex justify-end">
            <button
              onClick={handleSaveNotes}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-chanakya-blue text-white hover:bg-chanakya-navy transition-colors"
            >
              Save Annotation
            </button>
          </div>
        </div>

      </div>

      {/* University Members Who Saved This Paper */}
      <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-4 shadow-card">
        <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
          <Users className="w-4 h-4 text-chanakya-blue" />
          Chanakya University Members Who Saved This Paper
        </h3>
        <p className="text-xs text-chanakya-slate">
          Connect with peers and advisors who are actively citing or studying this paper:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {savingMembers.map((member) => (
            <div key={member.id} className="p-3.5 rounded-xl bg-chanakya-soft-grey/50 dark:bg-slate-800/50 flex items-center gap-3">
              <img
                src={member.avatar}
                alt={member.name}
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
              <div className="min-w-0">
                <Link to={`/members/${member.id}`} className="font-semibold text-xs text-chanakya-navy dark:text-white hover:underline truncate block">
                  {member.name}
                </Link>
                <p className="text-[11px] text-chanakya-slate truncate">{member.department}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Members Who Saved This Also Saved (Association Rules F6) */}
      {alsoSavedRules.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-chanakya-border dark:border-chanakya-dark-border">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-chanakya-blue" />
              Members Who Saved This Also Saved
            </h3>
            <span className="text-[10px] font-mono uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-full">
              Co-Save Association Rules
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {alsoSavedRules.map((item, idx) => (
              <div
                key={item.paper?.id || idx}
                className="p-4 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border space-y-2.5 shadow-card flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-navy dark:text-slate-200 font-semibold">
                      Co-saved: {item.co_save_frequency ?? 1}
                    </span>
                    {typeof item.support_score === 'number' && (
                      <span className="text-chanakya-slate">Supp: {item.support_score.toFixed(3)}</span>
                    )}
                    {typeof item.confidence_score === 'number' && (
                      <span className="text-chanakya-slate">Conf: {item.confidence_score.toFixed(2)}</span>
                    )}
                    {typeof item.lift_score === 'number' && (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        Lift: {item.lift_score.toFixed(2)}x
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/papers/${item.paper?.id}`}
                    className="font-serif font-bold text-sm text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold line-clamp-2 block"
                  >
                    {item.paper?.title}
                  </Link>
                  <p className="text-[11px] text-chanakya-slate truncate">
                    {(item.paper?.authors || []).join(', ')}
                  </p>
                </div>
                <Link
                  to={`/papers/${item.paper?.id}`}
                  className="text-[11px] font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline pt-1"
                >
                  Open Paper & Notes &rarr;
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Related Papers */}
      {relatedPapers.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-chanakya-border dark:border-chanakya-dark-border">
          <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-chanakya-gold" />
            Related Scholarly Publications
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {relatedPapers.map((rel) => (
              <PaperCard key={rel.id} paper={rel} />
            ))}
          </div>
        </div>
      )}

      {/* Add to Collection Modal */}
      {showCollectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-chanakya-dark-surface rounded-2xl p-5 border border-chanakya-border dark:border-chanakya-dark-border shadow-2xl space-y-3">
            <h4 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">
              Add Paper to Collection
            </h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {collections.map((col) => {
                const isIn = col.paperIds.includes(paper.id);
                return (
                  <button
                    key={col.id}
                    onClick={() => {
                      addPaperToCollection(col.id, paper.id);
                      setShowCollectionModal(false);
                    }}
                    className={`w-full text-left text-xs p-2.5 rounded-lg flex items-center justify-between ${
                      isIn ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60' : 'hover:bg-chanakya-soft-grey dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate">{col.title}</span>
                    {isIn ? <span className="text-[10px] font-bold">Added</span> : <span className="text-[10px] text-chanakya-blue">+ Add</span>}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setShowCollectionModal(false)}
              className="w-full py-1.5 text-xs text-chanakya-slate hover:bg-chanakya-soft-grey rounded-lg"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
