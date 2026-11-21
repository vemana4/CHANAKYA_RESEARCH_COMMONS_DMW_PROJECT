import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { PaperCard } from '../../components/papers/PaperCard';
import { 
  BookMarked, 
  FolderPlus, 
  PlusCircle, 
  FileUp, 
  Search, 
  Folder, 
  Sparkles, 
  Lock, 
  Globe, 
  Trash2,
  ExternalLink
} from 'lucide-react';

export const LibraryHomePage: React.FC = () => {
  const { 
    papers, 
    collections, 
    createCollection, 
    deleteCollection 
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'saved' | 'collections' | 'history'>('saved');
  const [collectionFilter, setCollectionFilter] = useState<string>('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  const savedPapers = papers.filter((p) => p.isSaved);

  const filteredPapers = savedPapers.filter((p) => {
    const matchesSearch = !searchFilter || 
      p.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.authors.some(a => a.toLowerCase().includes(searchFilter.toLowerCase()));

    if (collectionFilter === 'all') return matchesSearch;
    const col = collections.find(c => c.id === collectionFilter);
    return matchesSearch && col?.paperIds.includes(p.id);
  });

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim()) {
      createCollection(newTitle.trim(), newDesc.trim(), isPrivate);
      setNewTitle('');
      setNewDesc('');
      setShowCreateModal(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Library Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-chanakya-navy to-chanakya-blue text-white p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider bg-chanakya-gold text-chanakya-navy font-bold px-2 py-0.5 rounded-full">
              F3 Research Library
            </span>
            <span className="text-xs text-slate-300">Scholarly Collections & Private Annotations</span>
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
            Personal & University Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Organize bookmarked scholarly papers, annotate private literature review notes, and curate themed collections for your laboratory and coursework.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all shadow-md"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Create Collection (LIB-03)</span>
          </button>

          <Link
            to="/library/add"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Deposit Paper Manually</span>
          </Link>

          <Link
            to="/library/import"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all shadow-xs"
          >
            <FileUp className="w-4 h-4" />
            <span>Import via DOI / arXiv</span>
          </Link>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-3 border-b border-chanakya-border dark:border-chanakya-dark-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('saved')}
          className={`pb-2 px-3 transition-colors flex items-center gap-2 border-b-2 -mb-2.5 ${
            activeTab === 'saved'
              ? 'border-chanakya-navy text-chanakya-navy dark:border-chanakya-gold dark:text-chanakya-gold'
              : 'border-transparent text-chanakya-slate hover:text-chanakya-navy'
          }`}
        >
          <BookMarked className="w-4 h-4" />
          <span>Saved Papers ({savedPapers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('collections')}
          className={`pb-2 px-3 transition-colors flex items-center gap-2 border-b-2 -mb-2.5 ${
            activeTab === 'collections'
              ? 'border-chanakya-navy text-chanakya-navy dark:border-chanakya-gold dark:text-chanakya-gold'
              : 'border-transparent text-chanakya-slate hover:text-chanakya-navy'
          }`}
        >
          <Folder className="w-4 h-4" />
          <span>My Collections ({collections.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`pb-2 px-3 transition-colors flex items-center gap-2 border-b-2 -mb-2.5 ${
            activeTab === 'history'
              ? 'border-chanakya-navy text-chanakya-navy dark:border-chanakya-gold dark:text-chanakya-gold'
              : 'border-transparent text-chanakya-slate hover:text-chanakya-navy'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Reading History</span>
        </button>
      </div>

      {/* TAB 1: Saved Papers */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="p-4 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-1 max-w-sm">
              <Search className="w-4 h-4 text-chanakya-slate" />
              <input
                type="text"
                placeholder="Filter saved papers by title, author..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full bg-transparent text-chanakya-text dark:text-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="font-semibold text-chanakya-navy dark:text-white">Filter by Collection:</span>
              <select
                value={collectionFilter}
                onChange={(e) => setCollectionFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
              >
                <option value="all">All Saved ({savedPapers.length})</option>
                {collections.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title} ({col.paperIds.length})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredPapers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPapers.map((paper) => (
                <PaperCard key={paper.id} paper={paper} showAddNotes={true} />
              ))}
            </div>
          ) : (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border space-y-3">
              <BookMarked className="w-10 h-10 text-chanakya-slate mx-auto opacity-60" />
              <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
                No Papers Saved in this View
              </h3>
              <p className="text-xs text-chanakya-slate max-w-sm mx-auto">
                Explore external scholarly sources in Unified Search and click the bookmark icon to save papers here.
              </p>
              <Link
                to="/search"
                className="inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light"
              >
                Go to Unified Search
              </Link>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Collections */}
      {activeTab === 'collections' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {collections.map((col) => {
              const count = col.paperIds.length;
              return (
                <div
                  key={col.id}
                  className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-3 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-navy dark:text-white px-2 py-0.5 rounded">
                        {count} papers
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-chanakya-slate">
                        {col.isPrivate ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3 text-emerald-600" />}
                        {col.isPrivate ? 'Private' : 'Shared with CU'}
                      </span>
                    </div>

                    <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white leading-snug">
                      {col.title}
                    </h3>
                    <p className="text-xs text-chanakya-slate line-clamp-2 leading-relaxed">
                      {col.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-chanakya-border/60 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-chanakya-slate">Updated {col.updatedAt}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => deleteCollection(col.id)}
                        className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        title="Delete Collection"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <Link
                        to={`/library/collections/${col.id}`}
                        className="font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline"
                      >
                        Open Collection →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Reading History */}
      {activeTab === 'history' && (
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-4">
          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            Recent Research Reading Activity
          </h3>
          <p className="text-xs text-chanakya-slate">
            Track previously viewed abstracts, downloaded preprints, and citation export logs:
          </p>
          <div className="space-y-3">
            {papers.slice(0, 4).map((p, i) => (
              <div key={p.id} className="p-3.5 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40 flex items-center justify-between text-xs gap-3">
                <div className="min-w-0">
                  <Link to={`/papers/${p.id}`} className="font-serif font-bold text-chanakya-navy dark:text-white hover:underline truncate block">
                    {p.title}
                  </Link>
                  <p className="text-[11px] text-chanakya-slate mt-0.5">
                    {p.authors.slice(0, 2).join(', ')} · Viewed {i === 0 ? 'Today at 10:45 AM' : i === 1 ? 'Yesterday' : '3 days ago'}
                  </p>
                </div>
                <Link
                  to={`/papers/${p.id}`}
                  className="px-3 py-1 text-xs font-semibold bg-white dark:bg-slate-900 border border-chanakya-border dark:border-slate-700 rounded-lg shrink-0 hover:bg-chanakya-soft-grey"
                >
                  Reopen
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Collection Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-chanakya-dark-surface rounded-3xl p-6 border border-chanakya-border dark:border-chanakya-dark-border shadow-2xl space-y-4">
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
              Create New Research Collection
            </h3>
            <p className="text-xs text-chanakya-slate">
              Curate papers for a specific thesis topic, literature review, or student laboratory group.
            </p>

            <form onSubmit={handleCreateCollection} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                  Collection Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Graph Neural Networks for Drug Discovery"
                  className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Objective of this collection, target conference, or course module..."
                  className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="rounded text-chanakya-blue"
                />
                <span className="text-chanakya-slate">Mark collection as private (visible only to me)</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-1.5 rounded-xl font-semibold text-chanakya-slate hover:bg-chanakya-soft-grey"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light shadow-sm"
                >
                  Create Collection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
