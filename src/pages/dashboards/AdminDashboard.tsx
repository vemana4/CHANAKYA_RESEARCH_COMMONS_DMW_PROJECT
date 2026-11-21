import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { MOCK_ADMIN_ANALYTICS } from '../../mock-data';
import { RoleBadge } from '../../components/common/RoleBadge';
import { 
  Users, 
  FileText, 
  Bookmark, 
  MessageSquare, 
  TrendingUp, 
  ShieldAlert, 
  Download, 
  Filter, 
  BarChart3, 
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw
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
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';

export const AdminDashboard: React.FC = () => {
  const { currentUser, flaggedItems, updateFlaggedStatus } = useAppStore();
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '6mo'>('30d');
  const [selectedSchool, setSelectedSchool] = useState<string>('All');

  const pendingFlags = flaggedItems.filter(f => f.status === 'pending');

  const handleExportCSV = () => {
    const rows = [
      ['Metric', 'Value', 'Category'],
      ['Total Registered Members', '1482', 'User Base'],
      ['Total Scholarly Papers Indexed', '3418', 'Library'],
      ['Total Paper Saves', '14920', 'Engagement'],
      ['Total Discussions & Comments', '11770', 'Community'],
      ['Active Research Clusters', '74', 'Analytics'],
      ['School of Engineering Papers', '1120', 'Departments'],
      ['School of Biosciences Papers', '840', 'Departments'],
      ['School of Management Papers', '410', 'Departments'],
      ['School of Natural Sciences Papers', '560', 'Departments'],
    ];
    const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `chanakya_research_analytics_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Admin Executive Header */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-chanakya-navy to-chanakya-navy-dark text-white p-6 sm:p-8 relative overflow-hidden shadow-xl border border-slate-800">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-rose-500/10 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <RoleBadge role="admin" size="sm" />
              <span className="text-xs text-rose-300 font-mono">Central Administrative & Governance Console</span>
            </div>
            <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
              Institutional Research Analytics
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Real-time monitoring across all 6 Chanakya University academic schools. Track research growth, grant collaboration indexes, and repository usage.
            </p>
          </div>

          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all shadow-xs"
            >
              <Download className="w-4 h-4 text-chanakya-gold" />
              <span>Export CSV (ADMIN-04)</span>
            </button>

            <Link
              to="/admin/members"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all shadow-md"
            >
              <Users className="w-4 h-4" />
              <span>Manage Members</span>
            </Link>

            <Link
              to="/admin/monitoring"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-all shadow-xs"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Review Flags ({pendingFlags.length})</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Total Members</span>
            <Users className="w-4 h-4 text-chanakya-blue" />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
            {MOCK_ADMIN_ANALYTICS.overview.totalMembers.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
            +14% this semester
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Total Papers Indexed</span>
            <FileText className="w-4 h-4 text-chanakya-gold" />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
            {MOCK_ADMIN_ANALYTICS.overview.totalPapers.toLocaleString()}
          </p>
          <p className="text-[11px] text-chanakya-slate mt-1 font-mono">
            6 Academic Schools
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Scholarly Saves</span>
            <Bookmark className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
            {MOCK_ADMIN_ANALYTICS.overview.totalSaves.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
            4.3 saves per active user
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Active Research Clusters</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
            {MOCK_ADMIN_ANALYTICS.overview.activeTopics}
          </p>
          <p className="text-[11px] text-chanakya-slate mt-1">
            2 spontaneous topic spikes
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-chanakya-slate" />
          <span className="font-semibold text-chanakya-navy dark:text-white">Timeline Granularity:</span>
          {(['7d', '30d', '90d', '6mo'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                timeRange === r
                  ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy font-bold'
                  : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy'
              }`}
            >
              {r === '7d' ? 'Last 7 Days' : r === '30d' ? 'Last 30 Days' : r === '90d' ? 'Last 90 Days' : 'Last 6 Months'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold text-chanakya-navy dark:text-white">School Filter:</span>
          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className="px-2.5 py-1 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
          >
            <option value="All">All University Schools</option>
            <option value="Engineering">School of Engineering</option>
            <option value="Biosciences">School of Biosciences</option>
            <option value="Management">School of Management Sciences</option>
            <option value="Natural Sciences">School of Mathematics & Natural Sciences</option>
            <option value="Law & Governance">School of Law, Governance & Public Policy</option>
            <option value="Humanities & Arts">School of Arts & Humanities</option>
          </select>
        </div>
      </div>

      {/* Charts Grid: Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Research Activity Over Time (Area Chart - 2 Cols) */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-chanakya-blue" />
                Institutional Research Output & Saves (Monthly)
              </h3>
              <p className="text-xs text-chanakya-slate">
                Aggregated papers indexed, student/faculty saves, and scholarly discussions.
              </p>
            </div>
            <span className="text-[11px] font-mono bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 px-2 py-0.5 rounded">
              Trend: Upward +24%
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MOCK_ADMIN_ANALYTICS.researchActivityTimeline}>
                <defs>
                  <linearGradient id="colorSaves" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B89453" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#B89453" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPapers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#345C87" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#345C87" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="saves" name="Paper Saves" stroke="#B89453" fillOpacity={1} fill="url(#colorSaves)" />
                <Area type="monotone" dataKey="papers" name="Papers Deposited" stroke="#345C87" fillOpacity={1} fill="url(#colorPapers)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Member Distribution (Donut Chart - 1 Col) */}
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
          <div>
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-chanakya-gold" />
              Member Distribution
            </h3>
            <p className="text-xs text-chanakya-slate">
              Active accounts across all four university personas:
            </p>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={MOCK_ADMIN_ANALYTICS.memberDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {MOCK_ADMIN_ANALYTICS.memberDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {MOCK_ADMIN_ANALYTICS.memberDistribution.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-chanakya-slate truncate">{item.name}:</span>
                <strong className="text-chanakya-navy dark:text-white font-mono">{item.value}</strong>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Charts Grid: Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Department Comparison Bar Chart */}
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                School-by-School Research Activity
              </h3>
              <p className="text-xs text-chanakya-slate">
                Comparison of indexed publications and community saves per school.
              </p>
            </div>
            <Link to="/admin/analytics/departments" className="text-xs text-chanakya-blue dark:text-chanakya-gold hover:underline font-semibold">
              Full Breakdown →
            </Link>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MOCK_ADMIN_ANALYTICS.departmentActivity}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="school" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="papers" name="Papers" fill="#172B49" radius={[4, 4, 0, 0]} />
                <Bar dataKey="saves" name="Saves" fill="#B89453" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Real-time Moderation & Content Monitoring (F7 Requirement) */}
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                Live Content & Anomaly Watchdog
              </h3>
              <p className="text-xs text-chanakya-slate">
                Real-time flagged items, spam detections, and automated rate-limit alerts.
              </p>
            </div>
            <Link to="/admin/monitoring" className="text-xs text-chanakya-blue dark:text-chanakya-gold hover:underline font-semibold">
              Audit Log →
            </Link>
          </div>

          <div className="space-y-3">
            {flaggedItems.slice(0, 3).map((item) => (
              <div 
                key={item.id} 
                className="p-3.5 rounded-xl border border-chanakya-border/70 dark:border-slate-800 bg-chanakya-soft-grey/40 dark:bg-slate-800/40 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      item.severity === 'high' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' :
                      item.severity === 'medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                      {item.severity} severity
                    </span>
                    <span className="text-[11px] font-mono text-chanakya-slate">{item.timestamp}</span>
                  </div>

                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                    item.status === 'reviewed' ? 'bg-emerald-100 text-emerald-800' :
                    item.status === 'dismissed' ? 'bg-slate-200 text-slate-700' :
                    'bg-rose-100 text-rose-800'
                  }`}>
                    {item.status.toUpperCase()}
                  </span>
                </div>

                <p className="font-semibold text-xs text-chanakya-navy dark:text-white">
                  {item.targetTitle}
                </p>
                <p className="text-xs text-chanakya-slate line-clamp-1">
                  Reason: {item.reason}
                </p>

                {item.status === 'pending' && (
                  <div className="pt-2 flex items-center gap-2">
                    <button
                      onClick={() => updateFlaggedStatus(item.id, 'reviewed')}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      Mark Reviewed (ADMIN-03)
                    </button>
                    <button
                      onClick={() => updateFlaggedStatus(item.id, 'dismissed')}
                      className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200 hover:bg-slate-300"
                    >
                      Dismiss Flag
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
