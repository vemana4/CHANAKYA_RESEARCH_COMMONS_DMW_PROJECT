import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { UNIVERSITY_SCHOOLS } from '../../mock-data';
import { TopicTrend, UniversitySchool } from '../../types';
import { PaperCard } from '../../components/papers/PaperCard';
import {
  TrendingUp,
  Flame,
  Users,
  BarChart2,
  Activity,
  ArrowLeft,
  Check,
  Plus,
  Search,
  Download,
  BookOpen,
  GitBranch,
  Zap,
  Award,
  Layers,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

interface EnrichedTopicTrend extends TopicTrend {
  zScore: number;
  status: string;
  departmentReach: number;
  baselineActivity: number;
  weeklyCurrent: number;
}

type TimelineSeriesFilter = 'all' | 'saves' | 'views' | 'searches' | 'posts';
type StatusFilter = 'all' | 'HIGH_Z' | 'RISING' | 'STEADY';

export const TrendsPage: React.FC = () => {
  const { topic } = useParams<{ topic?: string }>();
  const { trends, papers, members, posts, followedTopics, toggleFollowTopic } = useAppStore();

  const isTopicFollowed = (name: string) =>
    followedTopics.some((t) => t.toLowerCase() === name.toLowerCase());

  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '6mo'>('30d');
  const [selectedSchool, setSelectedSchool] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [seriesFilter, setSeriesFilter] = useState<TimelineSeriesFilter>('all');

  const [liveTrendsRaw, setLiveTrendsRaw] = useState<any[] | null>(null);
  const [analyticsData, setAnalyticsData] = useState<Awaited<
    ReturnType<typeof api.getTrendsAnalytics>
  > | null>(null);

  const windowDays = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : timeRange === '90d' ? 90 : 180;

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.getTrends(12, windowDays),
      api.getTrendsAnalytics(windowDays, selectedSchool),
    ]).then(([trendsRes, analyticsRes]) => {
      if (!active) return;
      if (trendsRes.status === 'fulfilled' && Array.isArray(trendsRes.value) && trendsRes.value.length > 0) {
        setLiveTrendsRaw(trendsRes.value);
      }
      if (analyticsRes.status === 'fulfilled' && analyticsRes.value) {
        setAnalyticsData(analyticsRes.value);
      }
    });
    return () => {
      active = false;
    };
  }, [windowDays, selectedSchool]);

  const effectiveTrends: EnrichedTopicTrend[] = useMemo(() => {
    if (!liveTrendsRaw || liveTrendsRaw.length === 0) {
      return trends.map((t) => ({
        ...t,
        zScore: t.isSpike ? 3.2 : 1.1,
        status: t.isSpike ? 'ACCELERATING' : t.growthPercentage >= 20 ? 'RISING' : 'STEADY',
        departmentReach: 3,
        baselineActivity: Math.max(10, t.weeklyActivity[0] || 15),
        weeklyCurrent: t.weeklyActivity[t.weeklyActivity.length - 1] || 30,
      }));
    }
    return liveTrendsRaw.map((row) => {
      const existing = trends.find(
        (t) => t.id === row.id || t.name.toLowerCase() === String(row.topic || '').toLowerCase()
      );
      const topicLower = String(row.topic || '').toLowerCase();
      const inferSchool = (tl: string): UniversitySchool => {
        if (tl.includes('crispr') || tl.includes('bio') || tl.includes('helicase')) return 'School of Biosciences';
        if (tl.includes('vedic') || tl.includes('sanskrit') || tl.includes('iks')) return 'School of Arts, Humanities and Social Sciences';
        if (tl.includes('health') || tl.includes('law') || tl.includes('policy')) return 'School of Law, Governance and Public Policy';
        if (tl.includes('econom') || tl.includes('financ')) return 'School of Management Sciences';
        if (tl.includes('quantum') && !tl.includes('cryptography')) return 'School of Mathematics and Natural Sciences';
        return 'School of Engineering';
      };
      const category: UniversitySchool = existing?.category || inferSchool(topicLower);
      const base = Math.max(1, Number(row.baseline_activity || 2));
      const curr = Math.max(1, Number(row.weekly_activity || 1));
      const weeklySeries = existing?.weeklyActivity || [
        Math.round(base * 0.65),
        Math.round(base * 0.78),
        Math.round(base * 0.92),
        Math.round(base),
        Math.round((base + curr) * 0.55),
        curr,
      ];
      return {
        id: row.id || topicLower.replace(/\s+/g, '-'),
        name: row.topic,
        category,
        paperCount:
          row.paper_count !== undefined && row.paper_count !== null
            ? Number(row.paper_count)
            : papers.filter(
                (p) =>
                  p.primaryTopic.toLowerCase() === topicLower ||
                  p.keywords.some((k) => k.toLowerCase() === topicLower)
              ).length,
        growthPercentage: Math.round(Number(row.growth_percentage || 0)),
        isSpike: Boolean(row.is_spike),
        discussionCount: Number(row.unique_researchers ?? existing?.discussionCount ?? 0),
        weeklyActivity: weeklySeries,
        monthlyData: existing?.monthlyData || [
          { month: 'W1', papers: Math.round(base), discussions: 2 },
          { month: 'W2', papers: Math.round(base * 1.1), discussions: 4 },
          { month: 'W3', papers: Math.round(curr * 0.8), discussions: 5 },
          { month: 'W4', papers: Math.round(curr), discussions: Number(row.unique_researchers || 6) },
        ],
        description:
          existing?.description ||
          `DuckDB sliding-window momentum tracker (${row.status || 'Active'} · Z-score ${row.z_score ?? 0}).`,
        keyResearchers: existing?.keyResearchers || [],
        zScore: Number(row.z_score ?? 0),
        status: String(row.status || (row.is_spike ? 'ACCELERATING' : 'STEADY')),
        departmentReach: Number(row.department_reach ?? 4),
        baselineActivity: bNum(row.baseline_activity),
        weeklyCurrent: curr,
      };
    });
  }, [liveTrendsRaw, trends, papers]);

  function bNum(val: unknown): number {
    const n = Number(val ?? 0);
    return Number.isFinite(n) ? n : 0;
  }

  // Fallback derived analytics when running offline / tests
  const fallbackAnalytics = useMemo(() => {
    const scopedPapers = papers.filter(
      (p) => selectedSchool === 'All' || p.school.toLowerCase().includes(selectedSchool.toLowerCase())
    );
    const totalCitations = scopedPapers.reduce((acc, p) => acc + (p.citationCount || 0), 0);
    const oaCount = scopedPapers.filter(
      (p) => Boolean(p.url) || p.source === 'arXiv' || p.source === 'OpenAlex'
    ).length;
    const totalSaves = scopedPapers.reduce((acc, p) => acc + (p.savedByCount || 0), 0);

    const timeline = [
      { bucket: 'W1', label: 'Period 1', saves: Math.round(totalSaves * 0.14), views: Math.round(totalSaves * 0.09), searches: 42, posts: Math.max(4, Math.round(posts.length * 0.12)), total: 0 },
      { bucket: 'W2', label: 'Period 2', saves: Math.round(totalSaves * 0.17), views: Math.round(totalSaves * 0.11), searches: 58, posts: Math.max(6, Math.round(posts.length * 0.16)), total: 0 },
      { bucket: 'W3', label: 'Period 3', saves: Math.round(totalSaves * 0.21), views: Math.round(totalSaves * 0.14), searches: 74, posts: Math.max(8, Math.round(posts.length * 0.22)), total: 0 },
      { bucket: 'W4', label: 'Period 4', saves: Math.round(totalSaves * 0.26), views: Math.round(totalSaves * 0.18), searches: 91, posts: Math.max(10, Math.round(posts.length * 0.28)), total: 0 },
    ].map((pt) => ({ ...pt, total: pt.saves + pt.views + pt.searches + pt.posts }));

    const yearMap: Record<number, { year: number; papers: number; citations: number }> = {};
    const srcMap: Record<string, number> = {};
    scopedPapers.forEach((p) => {
      const src = p.source || 'arXiv';
      srcMap[src] = (srcMap[src] || 0) + 1;
      const yr = p.publicationYear || 2025;
      if (yr >= 2019 && yr <= 2027) {
        if (!yearMap[yr]) yearMap[yr] = { year: yr, papers: 0, citations: 0 };
        yearMap[yr].papers += 1;
        yearMap[yr].citations += p.citationCount || 0;
      }
    });

    const deptRankings = UNIVERSITY_SCHOOLS.map((schoolName, idx) => {
      const sp = papers.filter((p) => p.school === schoolName);
      const saves = sp.reduce((acc, p) => acc + (p.savedByCount || 0), 0);
      const views = Math.round(saves * 0.65);
      const searches = Math.round(saves * 0.42);
      const deptPosts = posts.filter((pst: any) => {
        const authorSchool =
          pst?.author?.school ||
          members.find((m) => m.id === pst?.authorId)?.school ||
          pst?.authorDepartment ||
          '';
        return authorSchool === schoolName || String(authorSchool).includes(schoolName.replace('School of ', ''));
      }).length;
      const tot = saves + views + searches + deptPosts;
      return {
        department_id: `school-${idx + 1}`,
        department_name: schoolName.replace('School of ', ''),
        school: schoolName,
        total_events: tot,
        active_members: members.filter((m) => m.school === schoolName).length,
        saves_count: saves,
        views_count: views,
        searches_count: searches,
        posts_count: deptPosts,
        engagement_index: Math.max(20, Math.min(100, Math.round((tot / Math.max(1, totalSaves)) * 100))),
      };
    }).sort((a, b) => b.total_events - a.total_events);

    return {
      summary: {
        window_days: windowDays,
        school: selectedSchool,
        warehouse_total_events: totalSaves + posts.length + 265,
        window_events: timeline.reduce((a, b) => a + b.total, 0),
        prev_window_events: Math.round(timeline.reduce((a, b) => a + b.total, 0) * 0.82),
        events_delta_pct: 21.9,
        active_scholars: members.length,
        total_scholars: members.length,
        department_count: UNIVERSITY_SCHOOLS.length,
        papers_count: scopedPapers.length,
        total_citations: totalCitations,
        avg_citations: scopedPapers.length ? Number((totalCitations / scopedPapers.length).toFixed(1)) : 0,
        open_access_pct: scopedPapers.length ? Number(((oaCount / scopedPapers.length) * 100).toFixed(1)) : 0,
      },
      timeline,
      activity_mix: [
        { key: 'paper_save', name: 'Paper Saves', value: totalSaves, color: '#002561' },
        { key: 'paper_view', name: 'Paper Views', value: Math.round(totalSaves * 0.58), color: '#1F56AE' },
        { key: 'search', name: 'Search Queries', value: 265, color: '#B89453' },
        { key: 'post_created', name: 'Discussions', value: posts.length, color: '#10B981' },
      ],
      department_rankings: deptRankings,
      collaboration_pairs: [],
      top_contributors: members.slice(0, 6).map((m) => ({
        id: m.id,
        name: m.name,
        role: m.role,
        department: m.department,
        school: m.school,
        avatar: m.avatar,
        interactions: m.publicationCount * 4 + 12,
        saves: m.publicationCount * 3,
        posts: Math.max(1, Math.round(m.publicationCount / 3)),
      })),
      publication_sources: Object.entries(srcMap)
        .map(([source, count]) => ({ source, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      publication_years: Object.values(yearMap).sort((a, b) => a.year - b.year),
    };
  }, [papers, members, posts, selectedSchool, windowDays]);

  const effectiveAnalytics = analyticsData || fallbackAnalytics;

  const filteredTrends = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveTrends.filter((t) => {
      const matchesSchool = selectedSchool === 'All' || t.category.toLowerCase().includes(selectedSchool.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'HIGH_Z'
          ? t.isSpike || t.zScore >= 2.0
          : t.status === statusFilter);
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      return matchesSchool && matchesStatus && matchesQuery;
    });
  }, [effectiveTrends, selectedSchool, statusFilter, searchQuery]);

  // Topic Deep Dive Resolution
  const activeTrend = topic
    ? effectiveTrends.find(
        (t) =>
          t.id === topic ||
          t.name.toLowerCase() === decodeURIComponent(topic).toLowerCase() ||
          t.name.toLowerCase().includes(decodeURIComponent(topic).toLowerCase())
      )
    : null;

  const associatedPapers = useMemo(() => {
    if (!activeTrend) return [];
    const tokens = activeTrend.name
      .toLowerCase()
      .split(/[\s&,-]+/)
      .filter((w) => w.length >= 3);
    const matched = papers.filter((p) => {
      const blob = `${p.title} ${p.primaryTopic} ${p.keywords.join(' ')} ${p.abstract}`.toLowerCase();
      return (
        p.primaryTopic.toLowerCase() === activeTrend.name.toLowerCase() ||
        tokens.some((tok) => blob.includes(tok))
      );
    });
    return (matched.length > 0 ? matched : papers).slice(0, 6);
  }, [activeTrend, papers]);

  const totalMixEvents = useMemo(
    () => Math.max(1, effectiveAnalytics.activity_mix.reduce((sum, m) => sum + m.value, 0)),
    [effectiveAnalytics.activity_mix]
  );

  const spikeCount = useMemo(
    () => filteredTrends.filter((t) => t.isSpike || t.status === 'ACCELERATING').length,
    [filteredTrends]
  );

  const highZCount = useMemo(
    () => filteredTrends.filter((t) => t.isSpike || t.zScore >= 2.0).length,
    [filteredTrends]
  );

  const peakZScore = useMemo(() => {
    if (filteredTrends.length === 0) return 0;
    return Math.max(...filteredTrends.map((t) => t.zScore || 0));
  }, [filteredTrends]);

  const handleExportCsv = () => {
    const header = ['Topic', 'School', 'Status', 'Current_Activity', 'Baseline_Activity', 'Z_Score', 'Growth_Pct', 'Papers', 'Researchers'];
    const rows = filteredTrends.map((t) => [
      `"${t.name.replace(/"/g, '""')}"`,
      `"${t.category}"`,
      t.status,
      t.weeklyCurrent,
      t.baselineActivity,
      t.zScore,
      t.growthPercentage,
      t.paperCount,
      t.discussionCount,
    ]);
    const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chanakya_research_trends_${timeRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderStatusBadge = (status: string) => {
    if (status === 'ACCELERATING') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-300 px-2 py-0.5 rounded-full">
          <Flame className="w-3 h-3 fill-current" />
          Spike
        </span>
      );
    }
    if (status === 'RISING') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 rounded-full">
          <TrendingUp className="w-3 h-3" />
          Rising
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300 px-2 py-0.5 rounded-full">
        Steady
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      {/* Executive Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-chanakya-navy to-emerald-950 text-white p-6 sm:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider bg-emerald-400 text-slate-950 font-bold px-2.5 py-0.5 rounded-full">
              F7 Research Intelligence
            </span>
            <span className="text-xs text-slate-300">
              DuckDB Star-Schema Telemetry · Sliding-Window Spike Detection
            </span>
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
            University Research Trends & Activity
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Executive analytics across saves, views, searches, scholarly output, cross-school collaboration corridors, and Poisson Z-score topic momentum.
          </p>
        </div>

        {/* Time Window & Export Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
          <div className="inline-flex items-center gap-1 bg-white/10 p-1 rounded-xl backdrop-blur-xs">
            {(['7d', '30d', '90d', '6mo'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                  timeRange === r
                    ? 'bg-emerald-400 text-slate-950 font-bold shadow-xs'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : r === '90d' ? '90 Days' : '6 Months'}
              </button>
            ))}
          </div>

          {!activeTrend && (
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold whitespace-nowrap transition-colors border border-white/15"
              title="Download CSV Summary"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Topic Deep Dive View */}
      {activeTrend ? (
        <div className="space-y-6">
          <div>
            <Link
              to="/trends"
              className="inline-flex items-center gap-1.5 text-xs text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Research Analytics Overview</span>
            </Link>
          </div>

          <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 sm:p-8 space-y-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full">
                  {activeTrend.category}
                </span>
                {renderStatusBadge(activeTrend.status)}
              </div>
              <span
                className={`font-mono font-bold text-sm ${
                  activeTrend.growthPercentage >= 0 ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {activeTrend.growthPercentage >= 0
                  ? `+${activeTrend.growthPercentage}%`
                  : `${activeTrend.growthPercentage}%`}{' '}
                velocity change
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
                {activeTrend.name}
              </h2>
              <button
                onClick={() => toggleFollowTopic(activeTrend.name)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isTopicFollowed(activeTrend.name)
                    ? 'bg-chanakya-gold text-chanakya-navy'
                    : 'bg-chanakya-navy text-white hover:bg-chanakya-navy-light'
                }`}
              >
                {isTopicFollowed(activeTrend.name) ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>{isTopicFollowed(activeTrend.name) ? 'Following Topic' : 'Follow Topic'}</span>
              </button>
            </div>

            <p className="text-xs sm:text-sm text-chanakya-slate leading-relaxed">
              {activeTrend.description}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="rounded-xl bg-chanakya-soft-grey/70 dark:bg-slate-800/70 p-3">
                <div className="text-[11px] text-chanakya-slate">Matching Papers</div>
                <div className="font-serif font-bold text-xl text-chanakya-navy dark:text-white">
                  {activeTrend.paperCount}
                </div>
              </div>
              <div className="rounded-xl bg-chanakya-soft-grey/70 dark:bg-slate-800/70 p-3">
                <div className="text-[11px] text-chanakya-slate">Active Researchers</div>
                <div className="font-serif font-bold text-xl text-chanakya-navy dark:text-white">
                  {activeTrend.discussionCount}
                </div>
              </div>
              <div className="rounded-xl bg-chanakya-soft-grey/70 dark:bg-slate-800/70 p-3">
                <div className="text-[11px] text-chanakya-slate">Poisson Z-Score</div>
                <div className="font-serif font-bold text-xl text-chanakya-navy dark:text-white">
                  {activeTrend.zScore.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl bg-chanakya-soft-grey/70 dark:bg-slate-800/70 p-3">
                <div className="text-[11px] text-chanakya-slate">Department Reach</div>
                <div className="font-serif font-bold text-xl text-chanakya-navy dark:text-white">
                  {activeTrend.departmentReach} depts
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
              Sliding-Window Publication & Discussion Trajectory
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={activeTrend.monthlyData}>
                  <defs>
                    <linearGradient id="topicPapersGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#002561" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#002561" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="topicDiscGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#B89453" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#B89453" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="papers"
                    name="Research Activity Volume"
                    stroke="#002561"
                    fill="url(#topicPapersGrad)"
                    strokeWidth={2.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="discussions"
                    name="Scholar Interactions"
                    stroke="#B89453"
                    fill="url(#topicDiscGrad)"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
              Associated Scholarly Publications ({associatedPapers.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {associatedPapers.map((p) => (
                <PaperCard key={p.id} paper={p} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Executive Analytics Overview */
        <div className="space-y-6">
          {/* 4-Column Executive KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 shadow-card space-y-2">
              <div className="flex items-center justify-between text-xs text-chanakya-slate">
                <span className="font-semibold">Window Research Events</span>
                <Activity className="w-4 h-4 text-chanakya-blue" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
                  {effectiveAnalytics.summary.window_events.toLocaleString()}
                </span>
                <span
                  className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                    effectiveAnalytics.summary.events_delta_pct >= 0
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {effectiveAnalytics.summary.events_delta_pct >= 0 ? '+' : ''}
                  {effectiveAnalytics.summary.events_delta_pct}%
                </span>
              </div>
              <p className="text-[11px] text-chanakya-slate">
                {effectiveAnalytics.summary.warehouse_total_events.toLocaleString()} total 6-month warehouse events
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 shadow-card space-y-2">
              <div className="flex items-center justify-between text-xs text-chanakya-slate">
                <span className="font-semibold">Active Research Scholars</span>
                <Users className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
                  {effectiveAnalytics.summary.active_scholars}
                </span>
                <span className="text-xs text-chanakya-slate">
                  / {effectiveAnalytics.summary.total_scholars} directory
                </span>
              </div>
              <p className="text-[11px] text-chanakya-slate">
                Engaged across {effectiveAnalytics.summary.department_count} academic units
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 shadow-card space-y-2">
              <div className="flex items-center justify-between text-xs text-chanakya-slate">
                <span className="font-semibold">Scholarly Corpus & Impact</span>
                <BookOpen className="w-4 h-4 text-chanakya-gold" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
                  {effectiveAnalytics.summary.papers_count}
                </span>
                <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 font-semibold">
                  {effectiveAnalytics.summary.open_access_pct}% OA
                </span>
              </div>
              <p className="text-[11px] text-chanakya-slate">
                {effectiveAnalytics.summary.total_citations.toLocaleString()} citations (avg {effectiveAnalytics.summary.avg_citations}/paper)
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 shadow-card space-y-2">
              <div className="flex items-center justify-between text-xs text-chanakya-slate">
                <span className="font-semibold">High-Velocity Fronts (Z ≥ 2)</span>
                <Zap className="w-4 h-4 text-rose-500" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
                  {highZCount}
                </span>
                <span className="text-[11px] font-mono font-bold text-rose-600 dark:text-rose-400">
                  Peak Z: {peakZScore.toFixed(1)}
                </span>
              </div>
              <p className="text-[11px] text-chanakya-slate">
                {spikeCount} surge alert{spikeCount === 1 ? '' : 's'} · {filteredTrends.length} monitored topics
              </p>
            </div>
          </div>

          {/* Interactive Filter Bar */}
          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-chanakya-slate" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter topics, domains, or descriptors..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-text dark:text-white border border-transparent focus:border-chanakya-blue focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-chanakya-navy dark:text-white">School:</span>
              <select
                aria-label="Filter by School"
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none max-w-[240px]"
              >
                <option value="All">All Six Schools</option>
                {UNIVERSITY_SCHOOLS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {([
                { key: 'all', label: 'All Topics' },
                { key: 'HIGH_Z', label: 'High-Z (Z >= 2)' },
                { key: 'RISING', label: 'Rising' },
                { key: 'STEADY', label: 'Steady' },
              ] as const).map((item) => (
                <button
                  key={item.key}
                  onClick={() => setStatusFilter(item.key)}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors ${
                    statusFilter === item.key
                      ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                      : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Analytics Row: Temporal Trajectory + Activity Mix */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Multi-Series Temporal Area Chart */}
            <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 sm:p-6 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-chanakya-blue" />
                    <span>Temporal Research Activity Trajectory</span>
                  </h2>
                  <p className="text-[11px] text-chanakya-slate">
                    Time-bucketed engagement from DuckDB <code className="font-mono">fact_research_activity</code> ({timeRange})
                  </p>
                </div>

                <div className="flex flex-wrap gap-1 text-[11px]">
                  {([
                    { key: 'all', label: 'All Signals' },
                    { key: 'saves', label: 'Saves' },
                    { key: 'views', label: 'Views' },
                    { key: 'searches', label: 'Searches' },
                    { key: 'posts', label: 'Posts' },
                  ] as const).map((s) => (
                    <button
                      key={s.key}
                      onClick={() => setSeriesFilter(s.key)}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                        seriesFilter === s.key
                          ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                          : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart data={effectiveAnalytics.timeline}>
                    <defs>
                      <linearGradient id="savesFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#002561" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#002561" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1F56AE" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#1F56AE" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="searchesFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B89453" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#B89453" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="postsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    {(seriesFilter === 'all' || seriesFilter === 'saves') && (
                      <Area
                        type="monotone"
                        dataKey="saves"
                        name="Paper Saves"
                        stroke="#002561"
                        fill="url(#savesFill)"
                        strokeWidth={2}
                      />
                    )}
                    {(seriesFilter === 'all' || seriesFilter === 'views') && (
                      <Area
                        type="monotone"
                        dataKey="views"
                        name="Paper Views"
                        stroke="#1F56AE"
                        fill="url(#viewsFill)"
                        strokeWidth={2}
                      />
                    )}
                    {(seriesFilter === 'all' || seriesFilter === 'searches') && (
                      <Area
                        type="monotone"
                        dataKey="searches"
                        name="Searches"
                        stroke="#B89453"
                        fill="url(#searchesFill)"
                        strokeWidth={2}
                      />
                    )}
                    {(seriesFilter === 'all' || seriesFilter === 'posts') && (
                      <Area
                        type="monotone"
                        dataKey="posts"
                        name="Discussions"
                        stroke="#10B981"
                        fill="url(#postsFill)"
                        strokeWidth={2}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Scholarly Event Mix Donut */}
            <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 sm:p-6 shadow-card flex flex-col justify-between space-y-4">
              <div>
                <h2 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-chanakya-gold" />
                  <span>Engagement Signal Mix</span>
                </h2>
                <p className="text-[11px] text-chanakya-slate">
                  Distribution across telemetry modalities
                </p>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={effectiveAnalytics.activity_mix}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {effectiveAnalytics.activity_mix.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 text-xs">
                {effectiveAnalytics.activity_mix.map((item) => {
                  const pct = ((item.value / totalMixEvents) * 100).toFixed(1);
                  return (
                    <div key={item.key} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-chanakya-text dark:text-slate-200 font-medium">
                          {item.name}
                        </span>
                      </div>
                      <span className="font-mono text-chanakya-navy dark:text-white font-semibold">
                        {item.value.toLocaleString()} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Secondary Analytics Row: Departmental Comparison + Corpus Trajectory */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Departmental Stacked Engagement Comparison */}
            <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 sm:p-6 shadow-card space-y-4">
              <div>
                <h2 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-chanakya-blue" />
                  <span>Departmental Output & Activity Benchmark</span>
                </h2>
                <p className="text-[11px] text-chanakya-slate">
                  Stacked interaction breakdown across DuckDB dimensional departments
                </p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={effectiveAnalytics.department_rankings}
                    margin={{ top: 8, right: 8, left: 0, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
                    <XAxis
                      dataKey="department_name"
                      tick={{ fontSize: 10 }}
                      interval={0}
                      tickFormatter={(v: string) =>
                        v.length > 16 ? `${v.slice(0, 14)}…` : v
                      }
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="saves_count" name="Saves" stackId="dept" fill="#002561" />
                    <Bar dataKey="views_count" name="Views" stackId="dept" fill="#1F56AE" />
                    <Bar dataKey="searches_count" name="Searches" stackId="dept" fill="#B89453" />
                    <Bar dataKey="posts_count" name="Posts" stackId="dept" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {effectiveAnalytics.department_rankings.slice(0, 4).map((d) => (
                  <div
                    key={d.department_id}
                    className="rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 px-3 py-2 flex items-center justify-between text-[11px]"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-semibold text-chanakya-navy dark:text-white truncate">
                        {d.department_name}
                      </div>
                      <div className="text-chanakya-slate truncate">{d.active_members} active scholars</div>
                    </div>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                      {d.engagement_index}% idx
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Yearly Publication Output & Citation Curve + Sources */}
            <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 sm:p-6 shadow-card space-y-4">
              <div>
                <h2 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  <span>Publication Output & Citation Curve</span>
                </h2>
                <p className="text-[11px] text-chanakya-slate">
                  Annual indexed volume vs cumulative citation impact ({selectedSchool === 'All' ? 'All Schools' : selectedSchool})
                </p>
              </div>

              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <ComposedChart data={effectiveAnalytics.publication_years}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
                    <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar yAxisId="left" dataKey="papers" name="Indexed Papers" fill="#002561" radius={[4, 4, 0, 0]} />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="citations"
                      name="Citations"
                      stroke="#B89453"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {effectiveAnalytics.publication_sources.length > 0 && (
                <div className="pt-2 border-t border-chanakya-border/60 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold text-chanakya-slate uppercase tracking-wider">
                    Primary Indexing Sources
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {effectiveAnalytics.publication_sources.map((src) => (
                      <span
                        key={src.source}
                        className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-navy dark:text-white font-medium"
                      >
                        <span>{src.source}</span>
                        <span className="font-mono text-chanakya-blue dark:text-chanakya-gold font-bold">
                          {src.count}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Topic Momentum & Spike Leaderboard Table */}
          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border shadow-card overflow-hidden">
            <div className="px-6 py-4 border-b border-chanakya-border dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                  Topic Velocity & Poisson Z-Score Leaderboard
                </h2>
                <p className="text-[11px] text-chanakya-slate">
                  Sliding-window statistical spike comparison ({timeRange} current vs prior baseline window)
                </p>
              </div>
              <span className="text-xs font-mono text-chanakya-slate">
                Showing {filteredTrends.length} topics
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-chanakya-soft-grey/70 dark:bg-slate-800/70 text-[11px] uppercase tracking-wider text-chanakya-slate border-b border-chanakya-border dark:border-slate-800">
                    <th className="py-3 px-4 font-semibold">Research Topic</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold text-right">Current / Base</th>
                    <th className="py-3 px-3 font-semibold text-right">Z-Score</th>
                    <th className="py-3 px-3 font-semibold text-right">Growth</th>
                    <th className="py-3 px-3 font-semibold text-right">Scholars</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-chanakya-border/60 dark:divide-slate-800">
                  {filteredTrends.map((t) => (
                    <tr
                      key={t.id}
                      className="hover:bg-chanakya-soft-grey/40 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <Link
                          to={`/trends/${t.id}`}
                          className="font-semibold text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold block"
                        >
                          {t.name}
                        </Link>
                        <span className="text-[11px] text-chanakya-slate">{t.category}</span>
                      </td>
                      <td className="py-3 px-3">{renderStatusBadge(t.status)}</td>
                      <td className="py-3 px-3 text-right font-mono text-chanakya-navy dark:text-white">
                        {t.weeklyCurrent} <span className="text-chanakya-slate">/ {t.baselineActivity}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-chanakya-navy dark:text-chanakya-gold">
                        {t.zScore.toFixed(2)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono font-bold ${
                          t.growthPercentage >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {t.growthPercentage >= 0 ? `+${t.growthPercentage}%` : `${t.growthPercentage}%`}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-chanakya-slate">
                        {t.discussionCount}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => toggleFollowTopic(t.name)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                              isTopicFollowed(t.name)
                                ? 'bg-chanakya-gold text-chanakya-navy'
                                : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-navy dark:text-white hover:bg-chanakya-navy hover:text-white'
                            }`}
                          >
                            {isTopicFollowed(t.name) ? 'Following' : '+ Follow'}
                          </button>
                          <Link
                            to={`/trends/${t.id}`}
                            className="text-[11px] font-semibold text-chanakya-blue hover:underline dark:text-chanakya-gold"
                          >
                            Inspect →
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Collaboration Corridors & Leading Faculty Contributors */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cross-Department Collaboration Matrix */}
            <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 sm:p-6 shadow-card space-y-4">
              <div>
                <h2 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-chanakya-blue" />
                  <span>Interdisciplinary Collaboration Corridors</span>
                </h2>
                <p className="text-[11px] text-chanakya-slate">
                  Co-engaged research papers shared across Chanakya University departments
                </p>
              </div>

              {effectiveAnalytics.collaboration_pairs.length > 0 ? (
                <div className="space-y-3">
                  {effectiveAnalytics.collaboration_pairs.map((pair, idx) => {
                    const maxShared = Math.max(
                      1,
                      effectiveAnalytics.collaboration_pairs[0]?.shared_interactions || 1
                    );
                    const pct = Math.max(12, Math.round((pair.shared_interactions / maxShared) * 100));
                    return (
                      <div key={`${pair.dept_a}-${pair.dept_b}-${idx}`} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-semibold text-chanakya-navy dark:text-white truncate">
                            {pair.dept_a_name} ↔ {pair.dept_b_name}
                          </span>
                          <span className="font-mono font-bold text-chanakya-blue dark:text-chanakya-gold shrink-0">
                            {pair.shared_interactions.toLocaleString()} co-events
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-chanakya-soft-grey dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-chanakya-navy via-chanakya-blue to-chanakya-gold"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 p-4 text-xs text-chanakya-slate">
                  Cross-department collaboration telemetry populates automatically from live DuckDB paper co-interactions.
                </div>
              )}
            </div>

            {/* Leading Faculty & Research Contributors */}
            <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 sm:p-6 shadow-card space-y-4">
              <div>
                <h2 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-chanakya-gold" />
                  <span>Leading Research Contributors ({timeRange})</span>
                </h2>
                <p className="text-[11px] text-chanakya-slate">
                  Most active scholars by saves, discussions, and research engagement
                </p>
              </div>

              <div className="space-y-2.5">
                {effectiveAnalytics.top_contributors.map((contrib) => (
                  <Link
                    key={contrib.id}
                    to={`/members/${contrib.id}`}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-chanakya-soft-grey/50 dark:bg-slate-800/50 hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          contrib.avatar ||
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(contrib.name)}&background=002561&color=fff`
                        }
                        alt={contrib.name}
                        onError={(e) => {
                          const img = e.currentTarget;
                          img.onerror = null;
                          img.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(contrib.name)}&background=002561&color=fff`;
                        }}
                        className="w-9 h-9 rounded-xl object-cover border border-chanakya-border dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-chanakya-navy dark:text-white truncate">
                          {contrib.name}
                        </div>
                        <div className="text-[11px] text-chanakya-slate truncate">
                          {contrib.department} · <span className="capitalize">{contrib.role}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono font-bold text-chanakya-navy dark:text-chanakya-gold">
                        {contrib.interactions} events
                      </div>
                      <div className="text-[10px] text-chanakya-slate">
                        {contrib.saves} saves · {contrib.posts} posts
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Topic Sparkline Cards Grid */}
          <div className="space-y-3">
            <h2 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
              Emerging Topic Spotlights
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {filteredTrends.map((trend) => {
                const sparkData = trend.weeklyActivity.map((val, idx) => ({
                  step: `T-${trend.weeklyActivity.length - idx}`,
                  val,
                }));
                return (
                  <div
                    key={trend.id}
                    className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-3 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[10px] text-chanakya-slate truncate pr-2">
                          {trend.category.replace('School of ', '')}
                        </span>
                        {renderStatusBadge(trend.status)}
                      </div>

                      <Link
                        to={`/trends/${trend.id}`}
                        className="font-serif font-bold text-base text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold leading-snug block"
                      >
                        {trend.name}
                      </Link>

                      <p className="text-xs text-chanakya-slate line-clamp-2 leading-relaxed">
                        {trend.description}
                      </p>
                    </div>

                    {/* Inline Momentum Sparkline */}
                    <div className="h-14 w-full">
                      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <AreaChart data={sparkData}>
                          <Area
                            type="monotone"
                            dataKey="val"
                            stroke={trend.isSpike ? '#E11D48' : '#1F56AE'}
                            fill={trend.isSpike ? '#FFE4E6' : '#DBEAFE'}
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="pt-2 border-t border-chanakya-border/60 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-chanakya-slate">
                          {trend.paperCount} papers · {trend.discussionCount} scholars
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            trend.growthPercentage >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {trend.growthPercentage >= 0
                            ? `+${trend.growthPercentage}%`
                            : `${trend.growthPercentage}%`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          to={`/trends/${trend.id}`}
                          className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-chanakya-soft-grey dark:bg-slate-800 hover:bg-chanakya-navy hover:text-white dark:hover:bg-chanakya-gold dark:hover:text-chanakya-navy text-center transition-colors"
                        >
                          Inspect Topic &rarr;
                        </Link>
                        <button
                          onClick={() => toggleFollowTopic(trend.name)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors border ${
                            isTopicFollowed(trend.name)
                              ? 'bg-chanakya-gold/15 text-chanakya-navy dark:text-chanakya-gold border-chanakya-gold'
                              : 'bg-white dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy border-chanakya-border dark:border-slate-700'
                          }`}
                          title={isTopicFollowed(trend.name) ? 'Unfollow Topic' : 'Follow Topic in Your Feed'}
                        >
                          {isTopicFollowed(trend.name) ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Plus className="w-3 h-3" />
                          )}
                          <span>{isTopicFollowed(trend.name) ? 'Following' : 'Follow'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
