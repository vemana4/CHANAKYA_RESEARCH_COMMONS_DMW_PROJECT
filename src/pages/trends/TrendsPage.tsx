import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { TopicTrend, UniversitySchool } from '../../types';
import { PaperCard } from '../../components/papers/PaperCard';
import { 
  TrendingUp, 
  Flame, 
  ArrowUpRight, 
  Calendar, 
  Filter, 
  Users, 
  Sparkles, 
  BarChart2, 
  Activity, 
  ArrowLeft,
  ShieldAlert,
  Check,
  Plus
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';

export const TrendsPage: React.FC = () => {
  const { topic } = useParams<{ topic?: string }>();
  const { trends, papers, members, followedTopics, toggleFollowTopic } = useAppStore();

  const isTopicFollowed = (name: string) =>
    followedTopics.some((t) => t.toLowerCase() === name.toLowerCase());

  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '6mo'>('30d');
  const [selectedSchool, setSelectedSchool] = useState<string>('All');
  const [liveTrendsRaw, setLiveTrendsRaw] = useState<any[] | null>(null);

  const windowDays = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : timeRange === '90d' ? 90 : 180;

  useEffect(() => {
    let active = true;
    api.getTrends(12, windowDays)
      .then((rows) => {
        if (active && Array.isArray(rows) && rows.length > 0) {
          setLiveTrendsRaw(rows);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [windowDays]);

  const effectiveTrends: TopicTrend[] = useMemo(() => {
    if (!liveTrendsRaw || liveTrendsRaw.length === 0) {
      return trends;
    }
    return liveTrendsRaw.map((row) => {
      const existing = trends.find(
        (t) => t.id === row.id || t.name.toLowerCase() === String(row.topic || '').toLowerCase()
      );
      const topicLower = String(row.topic || '').toLowerCase();
      const matchingPaper = papers.find(
        (p) =>
          p.primaryTopic.toLowerCase() === topicLower ||
          p.keywords.some((k) => k.toLowerCase() === topicLower)
      );
      const inferSchool = (tl: string): UniversitySchool => {
        if (tl.includes('crispr') || tl.includes('bio') || tl.includes('helicase')) return 'School of Biosciences';
        if (tl.includes('vedic') || tl.includes('sanskrit') || tl.includes('iks')) return 'School of Arts, Humanities and Social Sciences';
        if (tl.includes('health') || tl.includes('econom') || tl.includes('financ') || tl.includes('policy')) return 'School of Management Sciences';
        if (tl.includes('quantum') && !tl.includes('cryptography')) return 'School of Mathematics and Natural Sciences';
        return 'School of Engineering';
      };
      const category: UniversitySchool = existing?.category || inferSchool(topicLower);
      const base = Math.max(1, Number(row.baseline_activity || 2));
      const curr = Math.max(1, Number(row.weekly_activity || 1));
      const weeklySeries = existing?.weeklyActivity || [
        Math.round(base * 0.6),
        Math.round(base * 0.75),
        Math.round(base * 0.9),
        Math.round(base * 1.0),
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
          { month: 'W1', papers: Math.round(base), discussions: 1 },
          { month: 'W2', papers: Math.round(base * 1.1), discussions: 2 },
          { month: 'W3', papers: Math.round(curr * 0.8), discussions: 2 },
          { month: 'W4', papers: Math.round(curr), discussions: Number(row.unique_researchers || 3) },
        ],
        description:
          existing?.description ||
          `DuckDB sliding-window momentum tracker (${row.status || 'Active'} · Z-score ${row.z_score ?? 0}).`,
        keyResearchers: existing?.keyResearchers || [],
      };
    });
  }, [liveTrendsRaw, trends, papers]);

  const schoolMomentum = useMemo(() => {
    const schools: UniversitySchool[] = [
      'School of Engineering',
      'School of Biosciences',
      'School of Mathematics and Natural Sciences',
      'School of Arts, Humanities and Social Sciences',
      'School of Management Sciences',
    ];
    const counts = schools.map((school) => {
      const schoolTrends = effectiveTrends.filter((t) => t.category === school);
      const sp = papers.filter((p) => p.school === school);
      const trendScore = schoolTrends.reduce(
        (acc, t) => acc + (t.weeklyActivity[t.weeklyActivity.length - 1] || 0) + t.paperCount * 3,
        0
      );
      const paperScore = sp.length * 2 + sp.reduce((acc, p) => acc + (p.savedByCount || 0), 0);
      const totalPapers = Math.max(
        sp.length,
        schoolTrends.reduce((acc, t) => acc + t.paperCount, 0)
      );
      const topicNames = schoolTrends.map((t) => t.name).slice(0, 2).join(' & ');
      return {
        school,
        rawScore: trendScore + paperScore,
        highlight: topicNames
          ? `${totalPapers} papers · ${topicNames}`
          : `${totalPapers} institutional papers`,
      };
    });
    const maxRaw = Math.max(1, ...counts.map((c) => c.rawScore));
    return counts
      .sort((a, b) => b.rawScore - a.rawScore)
      .map((c) => ({
        school: c.school,
        velocity: Math.max(18, Math.min(96, Math.round((c.rawScore / maxRaw) * 95))),
        highlight: c.highlight,
      }));
  }, [papers, effectiveTrends]);

  // If a topic parameter is passed, show its deep-dive view
  const activeTrend = topic ? effectiveTrends.find(t => t.id === topic || t.name.toLowerCase().includes(topic.toLowerCase())) : null;

  const filteredTrends = effectiveTrends.filter(t => {
    return selectedSchool === 'All' || t.category.includes(selectedSchool);
  });

  return (
    <div className="space-y-8 animate-fade-in max-w-6xl mx-auto">
      
      {/* Trends Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-chanakya-navy to-emerald-950 text-white p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider bg-emerald-500 text-slate-950 font-bold px-2 py-0.5 rounded-full">
              F7 Research Trends & Spikes
            </span>
            <span className="text-xs text-slate-300">Spike Detection & Velocity Monitoring</span>
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
            University Research Trends & Activity
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Monitor real-time citation momentum, emerging interdisciplinary topics, sudden paper spikes, and departmental output across Chanakya University.
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(['7d', '30d', '90d', '6mo'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                timeRange === r
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : r === '90d' ? '90 Days' : '6 Months'}
            </button>
          ))}
        </div>
      </div>

      {/* If Viewing Specific Topic Deep Dive */}
      {activeTrend ? (
        <div className="space-y-6">
          <div>
            <Link to="/trends" className="inline-flex items-center gap-1.5 text-xs text-chanakya-slate hover:text-chanakya-navy font-semibold">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to All University Trends</span>
            </Link>
          </div>

          <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 sm:p-8 space-y-4 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full">
                {activeTrend.category}
              </span>
              <span className={`font-mono font-bold text-sm ${activeTrend.growthPercentage >= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                {activeTrend.growthPercentage >= 0 ? `+${activeTrend.growthPercentage}%` : `${activeTrend.growthPercentage}%`} growth this semester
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
                {isTopicFollowed(activeTrend.name) ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{isTopicFollowed(activeTrend.name) ? 'Following Topic' : 'Follow Topic'}</span>
              </button>
            </div>
            <p className="text-xs sm:text-sm text-chanakya-slate leading-relaxed">
              {activeTrend.description}
            </p>

            <div className="pt-2 flex flex-wrap gap-4 text-xs text-chanakya-slate">
              <span><strong>{activeTrend.paperCount}</strong> Deposited Papers</span>
              <span>·</span>
              <span><strong>{activeTrend.discussionCount}</strong> Discussion Threads</span>
              <span>·</span>
              <span>Lead Researchers: <strong>{activeTrend.keyResearchers.join(', ')}</strong></span>
            </div>
          </div>

          {/* Activity Over Time Chart */}
          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
              6-Month Publication & Discussion Trajectory
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activeTrend.monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="papers" name="Papers Deposited" stroke="#172B49" strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="discussions" name="Discussions" stroke="#B89453" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Papers in this trend */}
          <div className="space-y-4">
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
              Associated Scholarly Publications
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {papers.slice(0, 4).map((p) => (
                <PaperCard key={p.id} paper={p} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* All Trends Overview */
        <div className="space-y-8">
          
          {/* Spikes Highlight Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {filteredTrends.map((trend) => (
              <div
                key={trend.id}
                className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[10px] text-chanakya-slate">
                      {trend.category.replace('School of ', '')}
                    </span>
                    {trend.isSpike && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-300 px-2 py-0.5 rounded-full animate-pulse">
                        <Flame className="w-3 h-3 fill-current" />
                        Sudden Spike
                      </span>
                    )}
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

                <div className="pt-3 border-t border-chanakya-border/60 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-chanakya-slate">{trend.paperCount} papers · {trend.discussionCount} posts</span>
                    <span className={`font-mono font-bold ${trend.growthPercentage >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {trend.growthPercentage >= 0 ? `+${trend.growthPercentage}%` : `${trend.growthPercentage}%`}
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
                      {isTopicFollowed(trend.name) ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      <span>{isTopicFollowed(trend.name) ? 'Following' : 'Follow'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Department Research Momentum Comparison */}
          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-4 shadow-card">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-chanakya-blue" />
              Cross-School Growth Velocities ({timeRange})
            </h3>
            <div className="space-y-3">
              {schoolMomentum.map((item) => (
                <div key={item.school} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-chanakya-navy dark:text-white">{item.school}</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{item.velocity}% Index</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-chanakya-soft-grey dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-chanakya-navy to-chanakya-gold rounded-full" style={{ width: `${item.velocity}%` }} />
                  </div>
                  <p className="text-[11px] text-chanakya-slate italic">{item.highlight}</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
