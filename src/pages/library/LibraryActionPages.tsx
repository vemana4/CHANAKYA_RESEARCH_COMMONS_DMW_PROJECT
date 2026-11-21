import React, { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { UNIVERSITY_SCHOOLS } from '../../mock-data';
import { PaperCard } from '../../components/papers/PaperCard';
import { 
  PlusCircle, 
  FileUp, 
  ArrowLeft, 
  CheckCircle2, 
  Sparkles, 
  Search, 
  Trash2,
  FolderOpen,
  Lock,
  Globe
} from 'lucide-react';
import { PaperSource, UniversitySchool } from '../../types';

export const AddPaperPage: React.FC = () => {
  const navigate = useNavigate();
  const { addPaper } = useAppStore();

  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [publicationYear, setPublicationYear] = useState('2025');
  const [school, setSchool] = useState<UniversitySchool>(UNIVERSITY_SCHOOLS[0]);
  const [department, setDepartment] = useState('Computer Science & AI');
  const [journal, setJournal] = useState('Chanakya University Research Series');
  const [abstract, setAbstract] = useState('');
  const [keywords, setKeywords] = useState('Data Mining, Machine Learning');
  const [doi, setDoi] = useState('');
  const [arxivId, setArxivId] = useState('');
  const [source, setSource] = useState<PaperSource>('University Repository');
  const [notes, setNotes] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !authors || !abstract) return;

    const newPaper = addPaper({
      title,
      authors: authors.split(',').map(a => a.trim()),
      publicationYear: parseInt(publicationYear) || 2025,
      school,
      department,
      journalOrConference: journal,
      abstract,
      keywords: keywords.split(',').map(k => k.trim()),
      doi: doi.trim() || undefined,
      arxivId: arxivId.trim() || undefined,
      source,
      primaryTopic: keywords.split(',')[0]?.trim() || 'Scholarly Research',
      notes: notes.trim() || undefined,
      citationCount: 0,
    });

    setSuccess(true);
    setTimeout(() => {
      navigate(`/papers/${newPaper.id}`);
    }, 1200);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <Link to="/library" className="inline-flex items-center gap-1.5 text-xs text-chanakya-slate hover:text-chanakya-navy">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Research Library</span>
      </Link>

      <div className="space-y-1">
        <h1 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Deposit Scholarly Paper Record
        </h1>
        <p className="text-xs text-chanakya-slate">
          Add publications authored by Chanakya University scholars or external preprints into your library.
        </p>
      </div>

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>Paper record created and saved to library! Opening details...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
            Paper Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Scalable Graph Neural Networks for Spatial Omics"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
            Authors (comma separated) *
          </label>
          <input
            type="text"
            required
            value={authors}
            onChange={(e) => setAuthors(e.target.value)}
            placeholder="Dr. Meenakshi Sundaram, Aarav Sharma"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Publication Year
            </label>
            <input
              type="number"
              value={publicationYear}
              onChange={(e) => setPublicationYear(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Primary Academic School
            </label>
            <select
              value={school}
              onChange={(e) => setSchool(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
            >
              {UNIVERSITY_SCHOOLS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Department
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Journal / Conference Name
            </label>
            <input
              type="text"
              value={journal}
              onChange={(e) => setJournal(e.target.value)}
              placeholder="IEEE TKDE / ACM KDD / Nature"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
            Scholarly Abstract *
          </label>
          <textarea
            required
            rows={4}
            value={abstract}
            onChange={(e) => setAbstract(e.target.value)}
            placeholder="Paste complete paper abstract..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
            Keywords (comma separated)
          </label>
          <input
            type="text"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              Digital Object Identifier (DOI)
            </label>
            <input
              type="text"
              value={doi}
              onChange={(e) => setDoi(e.target.value)}
              placeholder="10.1109/TKDE.2025.1049281"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
              arXiv Identifier
            </label>
            <input
              type="text"
              value={arxivId}
              onChange={(e) => setArxivId(e.target.value)}
              placeholder="2501.08942"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-xl font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy transition-all shadow-md mt-2"
        >
          Submit Paper Record to Commons (LIB-06)
        </button>
      </form>
    </div>
  );
};

export const ImportPaperPage: React.FC = () => {
  const navigate = useNavigate();
  const { addPaper } = useAppStore();

  const [inputVal, setInputVal] = useState('10.1109/TKDE.2025.1049281');
  const [resolvedPaper, setResolvedPaper] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleResolve = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setResolvedPaper({
        title: 'Hierarchical Message Passing on Macromolecular Graphs with Stereochemical Equivariance',
        authors: ['Dr. Meenakshi Sundaram', 'Dr. Vikramaditya Roy', 'Prof. Harish K. Bhat'],
        publicationYear: 2025,
        journalOrConference: 'Nature Machine Intelligence',
        abstract: 'Macromolecular interactions rely critically on 3D conformational chirality. We formulate stereochemical message passing enforcing SE(3) equivariance, predicting binding free energy profiles across 840 protein-ligand pairs with sub-angstrom precision.',
        doi: inputVal.includes('10.') ? inputVal : '10.1038/s42256-025-00812-x',
        arxivId: inputVal.includes('25') ? inputVal : '2502.09182',
        source: 'arXiv' as PaperSource,
        keywords: ['SE(3) Equivariance', 'Geometric Deep Learning', 'Molecular Conformations', 'Bioinformatics'],
        school: 'School of Biosciences' as UniversitySchool,
        department: 'Computational Genomics & Bioinformatics',
        primaryTopic: 'Geometric Deep Learning in Omics',
        citationCount: 16,
      });
    }, 600);
  };

  const handleConfirmImport = () => {
    if (!resolvedPaper) return;
    const added = addPaper(resolvedPaper);
    navigate(`/papers/${added.id}`);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <Link to="/library" className="inline-flex items-center gap-1.5 text-xs text-chanakya-slate hover:text-chanakya-navy">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Research Library</span>
      </Link>

      <div className="space-y-1">
        <h1 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Import Scholarly Metadata via DOI / arXiv
        </h1>
        <p className="text-xs text-chanakya-slate">
          Paste an open digital object identifier or preprint accession number to fetch and index paper details.
        </p>
      </div>

      <form onSubmit={handleResolve} className="space-y-3">
        <div className="relative">
          <input
            type="text"
            required
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="e.g. 10.1109/TKDE.2025.1049281 or 2501.08942"
            className="w-full pl-4 pr-24 py-3 text-xs sm:text-sm rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white font-mono focus:outline-none focus:border-chanakya-blue"
          />
          <button
            type="submit"
            disabled={loading}
            className="absolute right-2 top-2 px-4 py-1.5 rounded-lg text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light"
          >
            {loading ? 'Resolving...' : 'Fetch (LIB-07)'}
          </button>
        </div>
      </form>

      {resolvedPaper && (
        <div className="p-6 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border space-y-4 shadow-card animate-fade-in">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
              Metadata Successfully Extracted
            </span>
            <span className="text-xs text-chanakya-slate font-mono">{resolvedPaper.publicationYear}</span>
          </div>

          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            {resolvedPaper.title}
          </h3>
          <p className="text-xs text-chanakya-slate">
            {resolvedPaper.authors.join(', ')} · <em>{resolvedPaper.journalOrConference}</em>
          </p>
          <p className="text-xs text-chanakya-text/80 dark:text-slate-300 leading-relaxed bg-chanakya-soft-grey/50 p-3 rounded-xl">
            {resolvedPaper.abstract}
          </p>

          <div className="pt-2 flex justify-end gap-2">
            <button
              onClick={() => setResolvedPaper(null)}
              className="px-3.5 py-1.5 text-xs text-chanakya-slate hover:bg-chanakya-soft-grey rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmImport}
              className="px-4 py-1.5 text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light rounded-xl shadow-xs"
            >
              Add to My Saved Library
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const CollectionDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { collections, papers, removePaperFromCollection, deleteCollection } = useAppStore();

  const collection = collections.find((c) => c.id === id);

  if (!collection) {
    return (
      <div className="p-12 text-center space-y-4">
        <h2 className="font-serif font-bold text-xl text-chanakya-navy dark:text-white">
          Collection Not Found
        </h2>
        <Link to="/library" className="text-xs text-chanakya-blue underline font-semibold">
          Return to Research Library
        </Link>
      </div>
    );
  }

  const collectionPapers = papers.filter((p) => collection.paperIds.includes(p.id));

  const handleDelete = () => {
    if (confirm(`Delete collection "${collection.title}"?`)) {
      deleteCollection(collection.id);
      navigate('/library');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div>
        <Link to="/library" className="inline-flex items-center gap-1.5 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Library Collections</span>
        </Link>
      </div>

      <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 sm:p-8 space-y-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wider bg-chanakya-navy text-white px-2.5 py-0.5 rounded-full">
              {collectionPapers.length} Papers
            </span>
            <span className="flex items-center gap-1 text-xs text-chanakya-slate">
              {collection.isPrivate ? <Lock className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5 text-emerald-600" />}
              {collection.isPrivate ? 'Private Collection' : 'Shared across Chanakya University'}
            </span>
          </div>

          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Collection (LIB-05)</span>
          </button>
        </div>

        <h1 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
          {collection.title}
        </h1>
        <p className="text-xs sm:text-sm text-chanakya-slate leading-relaxed">
          {collection.description || 'Themed scholarly literature curation.'}
        </p>
        <p className="text-[11px] text-chanakya-slate">
          Curated by <strong>{collection.createdBy}</strong> · Last updated {collection.updatedAt}
        </p>
      </div>

      {/* Papers in Collection */}
      <div className="space-y-4">
        <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
          Curated Papers in Collection ({collectionPapers.length})
        </h3>

        {collectionPapers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {collectionPapers.map((paper) => (
              <div key={paper.id} className="relative group">
                <PaperCard paper={paper} showAddNotes={true} />
                <button
                  onClick={() => removePaperFromCollection(collection.id, paper.id)}
                  className="absolute top-4 right-14 p-1.5 bg-rose-50 text-rose-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-100"
                  title="Remove from this collection"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-10 text-center rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border space-y-3">
            <FolderOpen className="w-10 h-10 text-chanakya-slate mx-auto opacity-60" />
            <h4 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
              No Papers Added Yet
            </h4>
            <p className="text-xs text-chanakya-slate max-w-sm mx-auto">
              Open any research paper and click "+ Add to Collection" to organize your reading list.
            </p>
            <Link
              to="/search"
              className="inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light"
            >
              Browse Research Papers
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
