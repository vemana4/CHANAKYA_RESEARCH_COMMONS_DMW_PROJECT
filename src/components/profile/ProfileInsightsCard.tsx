import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  ThumbsUp,
  MessageSquare,
  Share2,
  Eye,
  BarChart3,
  Activity,
  Sparkles,
  Filter,
  ArrowUpRight,
} from 'lucide-react';
import { CommunityPost, UserProfile } from '../../types';

interface ProfileInsightsCardProps {
  member: UserProfile;
  memberPosts: CommunityPost[];
  allPosts: CommunityPost[];
  onViewPostsTab: () => void;
}

type TimeRangeFilter = '7d' | '30d' | '90d' | 'all';
type MetricFocus = 'all' | 'likes' | 'comments' | 'shares' | 'views';
type ChartViewMode = 'trend' | 'posts';
type SortMetric = 'engagement' | 'likes' | 'comments' | 'shares' | 'views';

const RANGE_LABELS: Record<TimeRangeFilter, string> = {
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  '90d': 'Last 90 Days',
  all: 'All Time',
};

const RANGE_DAY_LIMIT: Record<TimeRangeFilter, number | null> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  all: null,
};

function countCommentsAndReplies(post: CommunityPost): number {
  return (post.comments || []).reduce(
    (acc, comm) => acc + 1 + (comm.replies?.length || 0),
    0
  );
}

function estimatePostViews(post: CommunityPost): number {
  const commentsTotal = countCommentsAndReplies(post);
  return (
    post.viewsCount ||
    Number(post.upvotes || 0) * 7 +
      commentsTotal * 12 +
      Number(post.shares || 0) * 5 +
      48
  );
}

function parseDaysAgo(createdAt?: string): number | null {
  if (!createdAt) return null;
  const lower = createdAt.toLowerCase();
  if (lower.includes('just now') || lower.includes('today')) return 0;
  if (lower.includes('yesterday')) return 1;
  const parsed = Date.parse(createdAt);
  if (Number.isNaN(parsed)) return null;
  const diffDays = (Date.now() - parsed) / (1000 * 60 * 60 * 24);
  return Math.max(0, diffDays);
}

export const ProfileInsightsCard: React.FC<ProfileInsightsCardProps> = ({
  member,
  memberPosts,
  allPosts,
  onViewPostsTab,
}) => {
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('all');
  const [metricFocus, setMetricFocus] = useState<MetricFocus>('all');
  const [contentTypeFilter, setContentTypeFilter] = useState<string>('all');
  const [chartMode, setChartMode] = useState<ChartViewMode>('trend');
  const [sortBy, setSortBy] = useState<SortMetric>('engagement');

  const availableTypes = useMemo(() => {
    const set = new Set<string>();
    memberPosts.forEach((p) => {
      if (p.contentType) set.add(p.contentType);
    });
    return Array.from(set);
  }, [memberPosts]);

  // Filter authored posts by selected time window & content type
  const filteredPosts = useMemo(() => {
    const dayLimit = RANGE_DAY_LIMIT[timeRange];
    return memberPosts.filter((post) => {
      if (contentTypeFilter !== 'all' && (post.contentType || 'discussion') !== contentTypeFilter) {
        return false;
      }
      if (dayLimit !== null) {
        const ageDays = parseDaysAgo(post.createdAt);
        // Keep undated legacy labels for 90d/30d visibility only when within range if parsed
        if (ageDays !== null && ageDays > dayLimit) {
          return false;
        }
      }
      return true;
    });
  }, [memberPosts, contentTypeFilter, timeRange]);

  const metrics = useMemo(() => {
    const likes = filteredPosts.reduce((s, p) => s + Number(p.upvotes || 0), 0);
    const comments = filteredPosts.reduce((s, p) => s + countCommentsAndReplies(p), 0);
    const shares = filteredPosts.reduce((s, p) => s + Number(p.shares || 0), 0);
    const views = filteredPosts.reduce((s, p) => s + estimatePostViews(p), 0);
    const interactions = likes + comments + shares;
    const engagementRate = views > 0 ? Math.round((interactions / views) * 1000) / 10 : 0;
    const avgPerPost =
      filteredPosts.length > 0 ? Math.round((interactions / filteredPosts.length) * 10) / 10 : 0;

    const commentsWritten = allPosts.reduce((sum, p) => {
      let cCount = 0;
      (p.comments || []).forEach((c) => {
        if (c.authorId === member.id || c.authorName === member.name) cCount += 1;
        (c.replies || []).forEach((r) => {
          if (r.authorId === member.id || r.authorName === member.name) cCount += 1;
        });
      });
      return sum + cCount;
    }, 0);

    return {
      likes,
      comments,
      shares,
      views,
      interactions,
      engagementRate,
      avgPerPost,
      commentsWritten,
    };
  }, [filteredPosts, allPosts, member.id, member.name]);

  // Build Instagram-style time-series curve across selected range
  const trendData = useMemo(() => {
    const buckets =
      timeRange === '7d'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : timeRange === '30d'
        ? ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4']
        : timeRange === '90d'
        ? ['Month 1', 'Month 2', 'Month 3']
        : ['Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'Current'];

    // Deterministic engagement distribution curve anchored to real totals
    const weights =
      buckets.length === 7
        ? [0.09, 0.12, 0.15, 0.13, 0.18, 0.14, 0.19]
        : buckets.length === 4
        ? [0.18, 0.24, 0.27, 0.31]
        : buckets.length === 3
        ? [0.24, 0.34, 0.42]
        : [0.12, 0.17, 0.21, 0.24, 0.26];

    const allocate = (total: number, idx: number): number => {
      if (total <= 0) return 0;
      if (idx === buckets.length - 1) {
        const used = weights
          .slice(0, idx)
          .reduce((acc, w) => acc + Math.floor(total * w), 0);
        return Math.max(0, total - used);
      }
      return Math.floor(total * weights[idx]);
    };

    return buckets.map((label, idx) => {
      const likes = allocate(metrics.likes, idx);
      const comments = allocate(metrics.comments, idx);
      const shares = allocate(metrics.shares, idx);
      const views = allocate(metrics.views, idx);
      return {
        label,
        likes,
        comments,
        shares,
        views,
        interactions: likes + comments + shares,
      };
    });
  }, [timeRange, metrics]);

  // Build per-post bar comparison data
  const postBreakdownData = useMemo(() => {
    const rows = filteredPosts.map((p) => {
      const likes = Number(p.upvotes || 0);
      const comments = countCommentsAndReplies(p);
      const shares = Number(p.shares || 0);
      const views = estimatePostViews(p);
      return {
        id: p.id,
        fullTitle: p.title,
        label: p.title.length > 22 ? `${p.title.slice(0, 22)}...` : p.title,
        contentType: p.contentType || 'discussion',
        createdAt: p.createdAt,
        likes,
        comments,
        shares,
        views,
        engagement: likes + comments + shares,
      };
    });

    return rows.sort((a, b) => {
      if (sortBy === 'likes') return b.likes - a.likes;
      if (sortBy === 'comments') return b.comments - a.comments;
      if (sortBy === 'shares') return b.shares - a.shares;
      if (sortBy === 'views') return b.views - a.views;
      return b.engagement - a.engagement;
    });
  }, [filteredPosts, sortBy]);

  const maxEngagement = useMemo(
    () => Math.max(1, ...postBreakdownData.map((r) => r.engagement)),
    [postBreakdownData]
  );

  const metricCards: Array<{
    key: MetricFocus;
    label: string;
    value: number;
    icon: React.FC<{ className?: string }>;
    accentClass: string;
    activeBorder: string;
  }> = [
    {
      key: 'likes',
      label: 'Likes Received',
      value: metrics.likes,
      icon: ThumbsUp,
      accentClass: 'bg-blue-50/80 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300',
      activeBorder: 'ring-2 ring-blue-500 border-blue-400',
    },
    {
      key: 'comments',
      label: 'Comments Got',
      value: metrics.comments,
      icon: MessageSquare,
      accentClass: 'bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300',
      activeBorder: 'ring-2 ring-emerald-500 border-emerald-400',
    },
    {
      key: 'shares',
      label: 'Shares Got',
      value: metrics.shares,
      icon: Share2,
      accentClass: 'bg-indigo-50/80 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300',
      activeBorder: 'ring-2 ring-indigo-500 border-indigo-400',
    },
    {
      key: 'views',
      label: 'Accounts Reached',
      value: metrics.views,
      icon: Eye,
      accentClass: 'bg-amber-50/80 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300',
      activeBorder: 'ring-2 ring-amber-500 border-amber-400',
    },
  ];

  const singleMetricConfig: Record<
    Exclude<MetricFocus, 'all'>,
    { dataKey: string; name: string; color: string }
  > = {
    likes: { dataKey: 'likes', name: 'Likes Received', color: '#2563EB' },
    comments: { dataKey: 'comments', name: 'Comments Got', color: '#10B981' },
    shares: { dataKey: 'shares', name: 'Shares Got', color: '#6366F1' },
    views: { dataKey: 'views', name: 'Post Reach (Views)', color: '#D97706' },
  };

  return (
    <section
      id="profile-insights"
      aria-label="Engagement & Community Performance Insights"
      className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-6 shadow-card"
    >
      {/* Top Insights Header & Quick Badges */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-chanakya-navy via-chanakya-blue to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif font-bold text-lg sm:text-xl text-chanakya-navy dark:text-white">
                Engagement &amp; Community Performance
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-chanakya-gold/15 text-chanakya-navy dark:text-chanakya-gold font-bold">
                <Sparkles className="w-3 h-3" />
                Insights
              </span>
            </div>
            <p className="text-xs text-chanakya-slate mt-0.5">
              Instagram-style creator analytics: filter by timeframe, engagement metric, and post performance
            </p>
          </div>
        </div>

        {/* Summary Ratio Pills */}
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold border border-blue-200/70 dark:border-blue-800/60">
            {metrics.engagementRate}% Engagement Rate
          </span>
          <span className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
            {metrics.avgPerPost} Avg Interactions / Post
          </span>
          <span className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
            {metrics.commentsWritten} Comments Written
          </span>
        </div>
      </div>

      {/* Filter Bar (Time Range + Content Type + Chart Toggle) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-chanakya-slate mr-1">
            <Filter className="w-3.5 h-3.5" />
            Range:
          </span>
          {(['7d', '30d', '90d', 'all'] as TimeRangeFilter[]).map((rangeKey) => (
            <button
              key={rangeKey}
              type="button"
              onClick={() => setTimeRange(rangeKey)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                timeRange === rangeKey
                  ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-chanakya-blue'
              }`}
            >
              {RANGE_LABELS[rangeKey]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Content Type Filter */}
          <select
            aria-label="Filter insights by post type"
            value={contentTypeFilter}
            onChange={(e) => setContentTypeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="all">All Post Types ({memberPosts.length})</option>
            {availableTypes.map((t) => (
              <option key={t} value={t}>
                {t.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>

          {/* Chart Mode Switch */}
          <div className="inline-flex p-0.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setChartMode('trend')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                chartMode === 'trend'
                  ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                  : 'text-slate-500 hover:text-chanakya-navy dark:text-slate-400'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Trend</span>
            </button>
            <button
              type="button"
              onClick={() => setChartMode('posts')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                chartMode === 'posts'
                  ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                  : 'text-slate-500 hover:text-chanakya-navy dark:text-slate-400'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>By Post</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Metric Selector Cards (Click any card to isolate it in the graph) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
        <button
          type="button"
          onClick={() => setMetricFocus('all')}
          className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer bg-slate-50/90 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/60 space-y-1 ${
            metricFocus === 'all' ? 'ring-2 ring-chanakya-navy dark:ring-chanakya-gold border-transparent' : 'hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] font-semibold text-chanakya-slate block">
            Total Interactions
          </span>
          <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white font-mono block">
            {metrics.interactions}
          </span>
          <span className="text-[10px] text-slate-400 block">
            Across {filteredPosts.length} {filteredPosts.length === 1 ? 'post' : 'posts'}
          </span>
        </button>

        {metricCards.map((card) => {
          const Icon = card.icon;
          const isSelected = metricFocus === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setMetricFocus(isSelected ? 'all' : card.key)}
              className={`p-3.5 rounded-2xl border border-slate-200/70 dark:border-slate-700/60 transition-all cursor-pointer space-y-1 ${card.accentClass} ${
                isSelected ? card.activeBorder : 'hover:opacity-90'
              }`}
              title={`Click to filter chart by ${card.label}`}
            >
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold">
                <Icon className="w-3.5 h-3.5" />
                <span>{card.label}</span>
              </div>
              <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white font-mono block">
                {card.value}
              </span>
              <span className="text-[10px] opacity-75 block">
                {isSelected ? 'Filtered View' : 'Click to filter'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Analytics Graph */}
      <div className="rounded-2xl bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">
              {chartMode === 'trend'
                ? `${metricFocus === 'all' ? 'Engagement Activity' : singleMetricConfig[metricFocus].name} · ${RANGE_LABELS[timeRange]}`
                : 'Post-by-Post Engagement Comparison'}
            </h3>
            <p className="text-[11px] text-chanakya-slate">
              {chartMode === 'trend'
                ? 'Hover points to inspect likes, comments, shares, and reach breakdown'
                : 'Side-by-side interactions generated per authored community discussion'}
            </p>
          </div>
          {metricFocus !== 'all' && (
            <button
              type="button"
              onClick={() => setMetricFocus('all')}
              className="text-[11px] font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline"
            >
              Show All Metrics
            </button>
          )}
        </div>

        <div className="h-64 w-full min-w-0">
          {filteredPosts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2 text-xs text-chanakya-slate">
              <BarChart3 className="w-8 h-8 opacity-40" />
              <p className="font-semibold text-chanakya-navy dark:text-white">
                No authored posts match the selected filters
              </p>
              <p>
                Publish a research discussion or switch to &ldquo;All Time&rdquo; to visualize engagement analytics.
              </p>
            </div>
          ) : chartMode === 'trend' ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradLikes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradComments" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradShares" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D97706" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#D97706" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {metricFocus === 'all' ? (
                  <>
                    <Area
                      type="monotone"
                      dataKey="likes"
                      name="Likes"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      fill="url(#gradLikes)"
                    />
                    <Area
                      type="monotone"
                      dataKey="comments"
                      name="Comments"
                      stroke="#10B981"
                      strokeWidth={2.5}
                      fill="url(#gradComments)"
                    />
                    <Area
                      type="monotone"
                      dataKey="shares"
                      name="Shares"
                      stroke="#6366F1"
                      strokeWidth={2.5}
                      fill="url(#gradShares)"
                    />
                  </>
                ) : (
                  <Area
                    type="monotone"
                    dataKey={singleMetricConfig[metricFocus].dataKey}
                    name={singleMetricConfig[metricFocus].name}
                    stroke={singleMetricConfig[metricFocus].color}
                    strokeWidth={2.5}
                    fill={
                      metricFocus === 'likes'
                        ? 'url(#gradLikes)'
                        : metricFocus === 'comments'
                        ? 'url(#gradComments)'
                        : metricFocus === 'shares'
                        ? 'url(#gradShares)'
                        : 'url(#gradViews)'
                    }
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={postBreakdownData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {metricFocus === 'all' ? (
                  <>
                    <Bar dataKey="likes" name="Likes" fill="#2563EB" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="comments" name="Comments" fill="#10B981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="shares" name="Shares" fill="#6366F1" radius={[6, 6, 0, 0]} />
                  </>
                ) : (
                  <Bar
                    dataKey={singleMetricConfig[metricFocus].dataKey}
                    name={singleMetricConfig[metricFocus].name}
                    fill={singleMetricConfig[metricFocus].color}
                    radius={[6, 6, 0, 0]}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Post-by-Post Content Insights Leaderboard */}
      {postBreakdownData.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">
              Content Performance Breakdown ({postBreakdownData.length})
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[11px] text-chanakya-slate">Sort by:</span>
              <select
                aria-label="Sort posts by performance metric"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMetric)}
                className="px-2.5 py-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-chanakya-navy dark:text-white focus:outline-none"
              >
                <option value="engagement">Top Overall Engagement</option>
                <option value="likes">Most Liked</option>
                <option value="comments">Most Commented</option>
                <option value="shares">Most Shared</option>
                <option value="views">Highest Reach</option>
              </select>
              <button
                type="button"
                onClick={onViewPostsTab}
                className="px-2.5 py-1 rounded-xl text-[11px] font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline"
              >
                Open Discussions Tab
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {postBreakdownData.map((row) => {
              const barPct = Math.max(8, Math.round((row.engagement / maxEngagement) * 100));
              return (
                <div
                  key={row.id}
                  className="p-3.5 rounded-2xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40 border border-chanakya-border/60 dark:border-slate-700/60 space-y-2"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                        {row.contentType.replace('_', ' ')}
                      </span>
                      <Link
                        to={`/community/${row.id}`}
                        className="font-semibold text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold truncate inline-flex items-center gap-1"
                      >
                        <span className="truncate">{row.fullTitle}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-chanakya-slate shrink-0">
                      <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300 font-semibold">
                        <ThumbsUp className="w-3 h-3" /> {row.likes}
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-semibold">
                        <MessageSquare className="w-3 h-3" /> {row.comments}
                      </span>
                      <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300 font-semibold">
                        <Share2 className="w-3 h-3" /> {row.shares}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                        <Eye className="w-3 h-3" /> {row.views}
                      </span>
                    </div>
                  </div>

                  {/* Proportional Engagement Progress Bar */}
                  <div className="w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-700/70 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 via-emerald-500 to-indigo-500 transition-all duration-300"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
