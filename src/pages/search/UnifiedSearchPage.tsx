import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAppStore, mapBackendPost } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { ResearchPaper, UserProfile, CommunityPost } from '../../types';
import { PaperCard } from '../../components/papers/PaperCard';
import { PostCard } from '../../components/posts/PostCard';
import { RoleBadge } from '../../components/common/RoleBadge';
import { UNIVERSITY_SCHOOLS } from '../../mock-data';
import { 
  Search, 
  Sparkles, 
  Filter, 
  BookOpen, 
  Users, 
  MessagesSquare, 
  Bookmark, 
  RotateCcw, 
  SlidersHorizontal,
  ChevronRight,
  TrendingUp,
  FileText,
  Layers,
  ArrowUpDown
} from 'lucide-react';

export const UnifiedSearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const { papers, posts, members, currentUser, toggleFollowMember, syncPapers, syncPosts } = useAppStore();

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<'external' | 'library' | 'researchers' | 'discussions'>('external');
  const [mode, setMode] = useState<'hybrid' | 'keyword' | 'semantic'>('hybrid');

  // Filters
  const [schoolFilter, setSchoolFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'relevance' | 'newest' | 'saved' | 'citations'>('relevance');
  const [showFilters, setShowFilters] = useState(false);

  // Live backend search state
  const [liveResults, setLiveResults] = useState<{
    external: ResearchPaper[];
    library: ResearchPaper[];
    researchers: UserProfile[];
    discussions: CommunityPost[];
  } | null>(null);
  const [searchMeta, setSearchMeta] = useState<{
    tookMs?: number;
    dedupMerged?: number;
    indexVersion?: string;
    cachedBy?: string;
  } | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (initialQuery && initialQuery !== query) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const mapBackendPaper = (p: any): ResearchPaper => ({
    id: p.id,
    title: p.title,
    abstract: p.abstract || '',
    authors: Array.isArray(p.authors) ? p.authors : ['Scholar'],
    publicationYear: p.year || 2025,
    journalOrConference: 'Chanakya University Scholarly Index',
    source: p.primary_source || 'arXiv',
    sources: p.sources || [p.primary_source || 'arXiv'],
    keywords: p.tags || p.keywords || [],
    citationCount: p.citation_count || 0,
    savedByCount: p.saved_by_count || 0,
    isSaved: Boolean(p.is_saved),
    school: p.school || 'School of Engineering',
    department: p.department || 'Computer Science & Engineering',
    primaryTopic: 'Research Discovery',
    url: p.pdf_url || (p.doi ? `https://doi.org/${p.doi}` : undefined),
    doi: p.doi,
    addedDate: '2026-11-22',
  });

  useEffect(() => {
    let active = true;
    setIsSearching(true);
    const deptArg = schoolFilter !== 'All' ? schoolFilter : undefined;
    const yearArg = yearFilter !== 'All' ? Number(yearFilter) : undefined;

    api
      .search(query.trim(), mode, deptArg, yearArg)
      .then((res) => {
        if (!active || !res?.results) return;
        const mappedExternal = (res.results.external_papers || []).map(mapBackendPaper);
        const mappedLibrary = (res.results.university_library || []).map(mapBackendPaper);
        const mappedResearchers = (res.results.members || []).map((m: any) => ({
          id: m.id,
          name: m.name || 'Scholar',
          email: '',
          role: m.role || 'researcher',
          school: m.school || 'School of Engineering',
          department: m.department || 'Computer Science & Engineering',
          avatar: m.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(m.name || 'CU')}&background=002561&color=fff`,
          designationOrProgram: m.designation || 'Scholar',
          bio: `${m.designation || 'Researcher'} · ${m.department || 'Chanakya University'}`,
          joinedDate: '2026-11-22',
          researchInterests: m.research_interests || [],
          publicationCount: m.publications_count || 0,
          citationCount: 0,
          followersCount: m.followers_count || 0,
          followingCount: 0,
          isVerified: true,
        }));
        const mappedDiscussions = (res.results.posts || []).map((post: any) =>
          mapBackendPost(post, currentUser?.id)
        );

        syncPapers([...mappedExternal, ...mappedLibrary]);
        syncPosts(mappedDiscussions);

        setLiveResults({
          external: mappedExternal,
          library: mappedLibrary,
          researchers: mappedResearchers,
          discussions: mappedDiscussions,
        });
        setSearchMeta({
          tookMs: res.metadata?.took_ms,
          dedupMerged: res.metadata?.deduplicated_clusters_merged,
          indexVersion: res.metadata?.index_version,
          cachedBy: res.cached_by,
        });
      })
      .catch(() => {
        if (active) setLiveResults(null);
      })
      .finally(() => {
        if (active) setIsSearching(false);
      });

    return () => {
      active = false;
    };
  }, [query, mode, schoolFilter, yearFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(query.trim() ? { q: query.trim() } : {});
  };

  const handleQuickTopicClick = (topic: string) => {
    setQuery(topic);
    setSearchParams({ q: topic });
  };

  const paperById = useMemo(() => new Map(papers.map((p) => [p.id, p])), [papers]);
  const postById = useMemo(() => new Map(posts.map((p) => [p.id, p])), [posts]);
  const memberById = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  // Filtered External Papers (Live FastAPI MinHash/PageRank/TF-IDF -> overlaid with reactive store state)
  const filteredExternalPapers = useMemo(() => {
    const base = liveResults ? liveResults.external.map((p) => paperById.get(p.id) || p) : papers;
    return base.filter((p) => {
      if (!liveResults) {
        const matchesQuery = !query || 
          p.title.toLowerCase().includes(query.toLowerCase()) ||
          p.abstract.toLowerCase().includes(query.toLowerCase()) ||
          p.authors.some(a => a.toLowerCase().includes(query.toLowerCase())) ||
          p.keywords.some(k => k.toLowerCase().includes(query.toLowerCase()));
        if (!matchesQuery) return false;
      }
      const matchesSchool = schoolFilter === 'All' || p.school.toLowerCase().includes(schoolFilter.toLowerCase());
      const matchesSource = sourceFilter === 'All' || (p.sources || [p.source]).includes(sourceFilter as any);
      const matchesYear = yearFilter === 'All' || p.publicationYear.toString() === yearFilter;
      return matchesSchool && matchesSource && matchesYear;
    }).sort((a, b) => {
      if (sortBy === 'newest') return b.publicationYear - a.publicationYear;
      if (sortBy === 'citations') return b.citationCount - a.citationCount;
      if (sortBy === 'saved') return b.savedByCount - a.savedByCount;
      return 0;
    });
  }, [liveResults, paperById, papers, query, schoolFilter, sourceFilter, yearFilter, sortBy]);

  // Filtered University Library Papers (merges live search results + newly saved papers matching query)
  const filteredLibraryPapers = useMemo(() => {
    if (liveResults) {
      const liveIds = new Set(liveResults.library.map((p) => p.id));
      const overlaid = liveResults.library.map((p) => paperById.get(p.id) || p);
      // Include newly saved papers from store that match current query
      const extraSaved = papers.filter((p) => {
        if (!p.isSaved || liveIds.has(p.id)) return false;
        return !query ||
          p.title.toLowerCase().includes(query.toLowerCase()) ||
          p.keywords.some((k) => k.toLowerCase().includes(query.toLowerCase()));
      });
      return [...extraSaved, ...overlaid];
    }
    return papers.filter((p) => {
      const isLibraryItem = p.isSaved || p.source === 'University Repository';
      if (!isLibraryItem) return false;

      const matchesQuery = !query || 
        p.title.toLowerCase().includes(query.toLowerCase()) ||
        p.keywords.some(k => k.toLowerCase().includes(query.toLowerCase()));

      return matchesQuery;
    });
  }, [liveResults, paperById, papers, query]);

  // Filtered Researchers
  const filteredResearchers = useMemo(() => {
    if (liveResults) {
      return liveResults.researchers.map((m) => memberById.get(m.id) || m);
    }
    return members.filter((m) => {
      return !query || 
        m.name.toLowerCase().includes(query.toLowerCase()) ||
        m.department.toLowerCase().includes(query.toLowerCase()) ||
        m.researchInterests.some(i => i.toLowerCase().includes(query.toLowerCase()));
    });
  }, [liveResults, memberById, members, query]);

  // Filtered Discussions
  const filteredDiscussions = useMemo(() => {
    if (liveResults) {
      return liveResults.discussions.map((d) => postById.get(d.id) || d);
    }
    return posts.filter((post) => {
      return !query ||
        post.title.toLowerCase().includes(query.toLowerCase()) ||
        post.content.toLowerCase().includes(query.toLowerCase()) ||
        post.tags.some(t => t.toLowerCase().includes(query.toLowerCase()));
    });
  }, [liveResults, postById, posts, query]);

  const handleResetFilters = () => {
    setSchoolFilter('All');
    setSourceFilter('All');
    setYearFilter('All');
    setSortBy('relevance');
    setQuery('');
    setSearchParams({});
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Search Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-chanakya-navy via-chanakya-navy-light to-chanakya-blue text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider bg-chanakya-gold text-chanakya-navy font-bold px-2 py-0.5 rounded-full">
              F5 Unified Search Centerpiece
            </span>
            <span className="text-xs text-slate-300">Semantic & Keyword Cross-Corpus Retrieval</span>
          </div>

          <h1 className="font-serif font-bold text-2xl sm:text-3xl">
            Unified Research Search
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Query across external scholarly databases (arXiv, OpenAlex, Semantic Scholar), Chanakya institutional library, faculty profiles, and community research discussions simultaneously.
          </p>

          {/* Big Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-5 h-5 absolute left-4 top-3.5 text-chanakya-slate" />
            <input
              type="text"
              placeholder="Search by topic, methodology (e.g. Graph Neural Networks), author, DOI, or keyword..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-12 pr-28 py-3.5 text-xs sm:text-sm bg-white dark:bg-chanakya-dark-surface rounded-2xl text-chanakya-text dark:text-white border-2 border-transparent focus:border-chanakya-gold shadow-lg focus:outline-none"
            />
            <div className="absolute right-2 top-2 flex items-center gap-1.5">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all shadow-sm"
              >
                Search
              </button>
            </div>
          </form>

          {/* Quick Popular Topics & Search Mode Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-300 text-[11px] font-medium">Trending Topics:</span>
              {[
                'Graph Neural Networks',
                'Differential Privacy',
                'Quantum Kernels',
                'Bioinformatics',
                'Sanskrit NLP'
              ].map((topic) => (
                <button
                  key={topic}
                  onClick={() => handleQuickTopicClick(topic)}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] text-white transition-colors border border-white/10"
                >
                  {topic}
                </button>
              ))}
            </div>

            {/* Hybrid / Semantic / Keyword Mode Toggle (F5 Requirement) */}
            <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-xl border border-white/10 text-[11px]">
              <button
                type="button"
                onClick={() => setMode('hybrid')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all flex items-center gap-1 ${
                  mode === 'hybrid' ? 'bg-chanakya-gold text-chanakya-navy font-bold' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>Hybrid Fusion</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('semantic')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all flex items-center gap-1 ${
                  mode === 'semantic' ? 'bg-chanakya-gold text-chanakya-navy font-bold' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>TF-IDF Cosine</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('keyword')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                  mode === 'keyword' ? 'bg-chanakya-gold text-chanakya-navy font-bold' : 'text-slate-300 hover:text-white'
                }`}
              >
                <span>Keyword BM25</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Unified Result Category Panels (Tabs) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setActiveTab('external')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            activeTab === 'external'
              ? 'bg-chanakya-navy text-white border-chanakya-navy dark:bg-chanakya-gold dark:text-chanakya-navy shadow-md'
              : 'bg-white dark:bg-chanakya-dark-surface border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white hover:border-chanakya-blue'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold">External Papers</span>
            <FileText className="w-4 h-4 opacity-70" />
          </div>
          <p className="font-serif font-bold text-xl font-mono">
            {filteredExternalPapers.length}
          </p>
          <span className="text-[10px] opacity-80 block mt-0.5">
            Scholarly Open Sources
          </span>
        </button>

        <button
          onClick={() => setActiveTab('library')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            activeTab === 'library'
              ? 'bg-chanakya-navy text-white border-chanakya-navy dark:bg-chanakya-gold dark:text-chanakya-navy shadow-md'
              : 'bg-white dark:bg-chanakya-dark-surface border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white hover:border-chanakya-blue'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold">University Library</span>
            <Bookmark className="w-4 h-4 opacity-70" />
          </div>
          <p className="font-serif font-bold text-xl font-mono">
            {filteredLibraryPapers.length}
          </p>
          <span className="text-[10px] opacity-80 block mt-0.5">
            Saved & Repository Items
          </span>
        </button>

        <button
          onClick={() => setActiveTab('researchers')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            activeTab === 'researchers'
              ? 'bg-chanakya-navy text-white border-chanakya-navy dark:bg-chanakya-gold dark:text-chanakya-navy shadow-md'
              : 'bg-white dark:bg-chanakya-dark-surface border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white hover:border-chanakya-blue'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold">Researchers</span>
            <Users className="w-4 h-4 opacity-70" />
          </div>
          <p className="font-serif font-bold text-xl font-mono">
            {filteredResearchers.length}
          </p>
          <span className="text-[10px] opacity-80 block mt-0.5">
            Faculty & Scholars
          </span>
        </button>

        <button
          onClick={() => setActiveTab('discussions')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            activeTab === 'discussions'
              ? 'bg-chanakya-navy text-white border-chanakya-navy dark:bg-chanakya-gold dark:text-chanakya-navy shadow-md'
              : 'bg-white dark:bg-chanakya-dark-surface border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white hover:border-chanakya-blue'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold">Discussions</span>
            <MessagesSquare className="w-4 h-4 opacity-70" />
          </div>
          <p className="font-serif font-bold text-xl font-mono">
            {filteredDiscussions.length}
          </p>
          <span className="text-[10px] opacity-80 block mt-0.5">
            Related Community Posts
          </span>
        </button>
      </div>

      {/* Filter Bar Controls */}
      <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-chanakya-slate" />
              <span className="font-semibold text-chanakya-navy dark:text-white">Filters:</span>
            </div>

            {/* School Filter */}
            <select
              value={schoolFilter}
              onChange={(e) => setSchoolFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
            >
              <option value="All">All Schools</option>
              <option value="Engineering">School of Engineering</option>
              <option value="Biosciences">School of Biosciences</option>
              <option value="Management">School of Management Sciences</option>
              <option value="Natural Sciences">School of Mathematics & Natural Sciences</option>
              <option value="Law & Governance">School of Law, Governance</option>
              <option value="Arts">School of Arts & Humanities</option>
            </select>

            {/* Source Filter */}
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
            >
              <option value="All">All Sources</option>
              <option value="arXiv">arXiv</option>
              <option value="OpenAlex">OpenAlex</option>
              <option value="Semantic Scholar">Semantic Scholar</option>
              <option value="Curated RSS">Curated RSS</option>
              <option value="University Repository">University Repository</option>
            </select>

            {/* Year Filter */}
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
            >
              <option value="All">Any Publication Year</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
            </select>
          </div>

          {/* Sort By & Reset */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-chanakya-slate" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none font-semibold"
              >
                <option value="relevance">Most Relevant</option>
                <option value="newest">Newest First</option>
                <option value="citations">Most Cited</option>
                <option value="saved">Most Saved by CU</option>
              </select>
            </div>

            <button
              onClick={handleResetFilters}
              className="p-1.5 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
              title="Reset all filters"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      {/* Result Display Section based on Active Tab */}
      <div className="space-y-4">
        {activeTab === 'external' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-chanakya-slate">
              <span>
                Showing <strong>{filteredExternalPapers.length}</strong> external scholarly results for "{query || 'All topics'}"
                {isSearching && ' · Querying backend...'}
              </span>
              <span className="text-[11px] font-mono bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 px-2 py-0.5 rounded">
                {searchMeta
                  ? `${searchMeta.tookMs ?? 0}ms · ${searchMeta.dedupMerged ?? 0} Dups Merged · ${searchMeta.indexVersion || 'MinHash+PageRank'}`
                  : 'MinHash Deduplicated'}
              </span>
            </div>

            {filteredExternalPapers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredExternalPapers.map((paper) => (
                  <PaperCard key={paper.id} paper={paper} />
                ))}
              </div>
            ) : (
              <div className="p-10 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border text-center space-y-3">
                <Search className="w-8 h-8 text-chanakya-slate mx-auto" />
                <h4 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                  No External Papers Match Query
                </h4>
                <p className="text-xs text-chanakya-slate max-w-sm mx-auto">
                  Try broadening your search keywords or switching between semantic and keyword exact modes.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-chanakya-navy text-white rounded-xl"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'library' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-chanakya-slate">
              <span>Showing <strong>{filteredLibraryPapers.length}</strong> items from University Library & Collections</span>
              <Link to="/library" className="text-chanakya-blue dark:text-chanakya-gold hover:underline font-semibold">
                Go to Library Home →
              </Link>
            </div>

            {filteredLibraryPapers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredLibraryPapers.map((paper) => (
                  <PaperCard key={paper.id} paper={paper} showAddNotes={true} />
                ))}
              </div>
            ) : (
              <div className="p-10 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border text-center space-y-2">
                <Bookmark className="w-8 h-8 text-chanakya-slate mx-auto" />
                <h4 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                  No Saved Library Papers Found
                </h4>
                <p className="text-xs text-chanakya-slate">
                  Click the bookmark icon on any paper to add it to your personal and university library.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'researchers' && (
          <div className="space-y-4">
            <div className="text-xs text-chanakya-slate">
              Showing <strong>{filteredResearchers.length}</strong> university scholars and research advisors
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredResearchers.map((member) => (
                <div
                  key={member.id}
                  className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-3 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start gap-3">
                      <img
                        src={member.avatar}
                        alt={member.name}
                        className="w-12 h-12 rounded-full object-cover border border-chanakya-border shrink-0"
                      />
                      <div>
                        <Link
                          to={`/members/${member.id}`}
                          className="font-serif font-bold text-sm text-chanakya-navy dark:text-white hover:underline block"
                        >
                          {member.name}
                        </Link>
                        <RoleBadge role={member.role} size="sm" />
                        <p className="text-xs text-chanakya-slate mt-1 line-clamp-1">
                          {member.department}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-chanakya-text/80 dark:text-slate-300 mt-3 line-clamp-2">
                      {member.bio}
                    </p>

                    <div className="flex flex-wrap gap-1 mt-3">
                      {member.researchInterests.slice(0, 3).map((interest) => (
                        <span key={interest} className="text-[10px] px-2 py-0.5 rounded bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate">
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-chanakya-border/60 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-mono text-chanakya-slate">{member.publicationCount} publications</span>
                    <button
                      onClick={() => toggleFollowMember(member.id)}
                      className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                        member.isFollowing
                          ? 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-navy dark:text-white'
                          : 'bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy'
                      }`}
                    >
                      {member.isFollowing ? 'Following' : '+ Follow'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'discussions' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-chanakya-slate">
              <span>Showing <strong>{filteredDiscussions.length}</strong> community discussions matching your inquiry</span>
              <Link to="/community/create" className="text-chanakya-blue dark:text-chanakya-gold hover:underline font-semibold">
                + Create Discussion
              </Link>
            </div>

            <div className="space-y-4">
              {filteredDiscussions.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
