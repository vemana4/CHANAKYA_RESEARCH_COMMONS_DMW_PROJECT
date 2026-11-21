import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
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
  ShieldAlert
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
  const { trends, papers, members } = useAppStore();

  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '6mo'>('30d');
  const [selectedSchool, setSelectedSchool] = useState<string>('All');

  // If a topic parameter is passed, show its deep-dive view
  const activeTrend = topic ? trends.find(t => t.id === topic || t.name.toLowerCase().includes(topic.toLowerCase())) : null;

  const filteredTrends = trends.filter(t => {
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
              <span className="font-mono font-bold text-sm text-emerald-600">
                +{activeTrend.growthPercentage}% growth this semester
              </span>
            </div>

            <h2 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
              {activeTrend.name}
            </h2>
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
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      +{trend.growthPercentage}%
                    </span>
                  </div>

                  <Link
                    to={`/trends/${trend.id}`}
                    className="w-full py-1.5 rounded-lg text-xs font-semibold bg-chanakya-soft-grey dark:bg-slate-800 hover:bg-chanakya-navy hover:text-white dark:hover:bg-chanakya-gold dark:hover:text-chanakya-navy text-center block transition-colors"
                  >
                    Inspect Topic Velocity → (TREND-02)
                  </Link>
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
              {[
                { school: 'School of Engineering', velocity: 88, highlight: 'High GNN and Privacy Activity' },
                { school: 'School of Biosciences', velocity: 74, highlight: 'CRISPR & Protein Structure Screening' },
                { school: 'School of Mathematics & Natural Sciences', velocity: 62, highlight: 'Quantum Topology & High Performance' },
                { school: 'School of Arts, Humanities & Social Sciences', velocity: 58, highlight: 'Digital Sanskrit Knowledge Graphs' },
                { school: 'School of Management Sciences', velocity: 41, highlight: 'Rural Agro-Econometric Modeling' },
              ].map((item) => (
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
