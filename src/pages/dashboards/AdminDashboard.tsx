import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { MOCK_ADMIN_ANALYTICS } from '../../mock-data';
import { RoleBadge } from '../../components/common/RoleBadge';
import { api } from '../../services/api';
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
  RefreshCw,
  Newspaper,
  Plus,
  HardDrive,
  UploadCloud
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
  const { currentUser, flaggedItems, updateFlaggedStatus, members, papers, trends, posts, announcements } = useAppStore();
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '6mo'>('30d');
  const [selectedSchool, setSelectedSchool] = useState<string>('All');
  const [storageInfo, setStorageInfo] = useState<{
    provider: string;
    configured: boolean;
    bucket_name: string;
    public_url_configured: boolean;
    local_fallback_files: number;
    remote_reachable?: boolean;
  } | null>(null);
  const [isSyncingR2, setIsSyncingR2] = useState(false);
  const [r2SyncFeedback, setR2SyncFeedback] = useState<string | null>(null);

  useEffect(() => {
    api.getStorageStatus(true).then(setStorageInfo).catch(() => {});
  }, []);

  const handleSyncLakehouseToR2 = async () => {
    setIsSyncingR2(true);
    setR2SyncFeedback(null);
    try {
      const res = await api.syncLakehouseToR2();
      setR2SyncFeedback(`Synced ${res.gold_parquet_objects.length} Gold Parquet tables (${res.provider}).`);
      api.getStorageStatus(true).then(setStorageInfo).catch(() => {});
    } catch (err: any) {
      setR2SyncFeedback(err?.message || 'Storage sync requires an active admin backend session.');
    } finally {
      setIsSyncingR2(false);
    }
  };

  const pendingFlags = flaggedItems.filter(f => f.status === 'pending');

  const totalMembersCount = members.length || MOCK_ADMIN_ANALYTICS.overview.totalMembers;
  const totalPapersCount = papers.length || MOCK_ADMIN_ANALYTICS.overview.totalPapers;
  const totalSavesCount = papers.reduce((acc, p) => acc + (p.savedByCount || (p.isSaved ? 1 : 0)), 0);
  const activeTopicsCount = trends.length || MOCK_ADMIN_ANALYTICS.overview.activeTopics;

  const handleExportCSV = () => {
    const rows = [
      ['Metric', 'Value', 'Category'],
      ['Total Registered Members', String(totalMembersCount), 'User Base'],
      ['Total Scholarly Papers Indexed', String(totalPapersCount), 'Library'],
      ['Total Paper Saves', String(totalSavesCount), 'Engagement'],
      ['Total Discussions & Announcements', String(posts.length), 'Community'],
      ['Active Research Clusters', String(activeTopicsCount), 'Analytics'],
      ['School of Engineering Papers', String(papers.filter(p => p.school === 'School of Engineering').length), 'Departments'],
      ['School of Biosciences Papers', String(papers.filter(p => p.school === 'School of Biosciences').length), 'Departments'],
      ['School of Management Sciences Papers', String(papers.filter(p => p.school === 'School of Management Sciences').length), 'Departments'],
      ['School of Mathematics and Natural Sciences Papers', String(papers.filter(p => p.school === 'School of Mathematics and Natural Sciences').length), 'Departments'],
      ['School of Law, Governance and Public Policy Papers', String(papers.filter(p => p.school === 'School of Law, Governance and Public Policy').length), 'Departments'],
      ['School of Arts, Humanities and Social Sciences Papers', String(papers.filter(p => p.school === 'School of Arts, Humanities and Social Sciences').length), 'Departments'],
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
              to="/admin/news"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-md"
            >
              <Newspaper className="w-4 h-4" />
              <span>Post News & Dispatches</span>
            </Link>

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
            {totalMembersCount.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
            Verified Directory
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Total Papers Indexed</span>
            <FileText className="w-4 h-4 text-chanakya-gold" />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
            {totalPapersCount.toLocaleString()}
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
            {totalSavesCount.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
            Active Library Saves
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <div className="flex items-center justify-between text-chanakya-slate text-xs mb-2">
            <span>Active Research Clusters</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
            {activeTopicsCount}
          </p>
          <p className="text-[11px] text-chanakya-slate mt-1">
            Multidisciplinary Areas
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

      {/* University News & Main Page Happenings Admin Widget */}
      <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 sm:p-8 space-y-5 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-chanakya-border dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
              <Newspaper className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider bg-chanakya-gold text-chanakya-navy font-bold px-2 py-0.5 rounded-full">
                  MAIN PORTAL DISPATCHES
                </span>
                <span className="text-xs text-chanakya-slate">Syndicated on Homepage</span>
              </div>
              <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
                Happenings at Chanakya University
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/admin/news"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-chanakya-navy text-white text-xs font-semibold hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Post News with Photos</span>
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white"
            >
              <span>View On Main Page</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {announcements.slice(0, 4).map((ann) => (
            <div key={ann.id} className="p-4 rounded-2xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40 border border-chanakya-border/60 dark:border-slate-700/60 space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="relative h-28 rounded-xl overflow-hidden bg-slate-900 border mb-2">
                  <img src={ann.cover_image || '/chanakya-college.png'} alt={ann.title} className="w-full h-full object-cover" />
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-[9px] font-semibold bg-white/90 dark:bg-slate-900/90 text-chanakya-navy dark:text-white">
                    {ann.category}
                  </span>
                  {ann.is_featured && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-chanakya-gold text-chanakya-navy text-[9px] font-bold">
                      ★ Featured
                    </span>
                  )}
                </div>
                <h4 className="font-serif font-bold text-xs text-chanakya-navy dark:text-white line-clamp-2">
                  {ann.title}
                </h4>
                <p className="text-[11px] text-chanakya-slate line-clamp-2 mt-1">
                  {ann.excerpt || ann.content}
                </p>
              </div>
              <div className="pt-2 border-t border-chanakya-border/60 dark:border-slate-700/60 flex items-center justify-between text-[10px] text-chanakya-slate">
                <span>{ann.published_date}</span>
                <Link to="/admin/news" className="text-chanakya-blue dark:text-chanakya-gold font-semibold hover:underline">
                  Manage →
                </Link>
              </div>
            </div>
          ))}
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

      {/* University News & Main Page Happenings Admin Widget */}
      <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 sm:p-8 space-y-5 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-chanakya-border dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
              <Newspaper className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider bg-chanakya-gold text-chanakya-navy font-bold px-2 py-0.5 rounded-full">
                  MAIN PORTAL DISPATCHES
                </span>
                <span className="text-xs text-chanakya-slate">Syndicated on Homepage</span>
              </div>
              <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
                Happenings at Chanakya University
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/admin/news"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-chanakya-navy text-white text-xs font-semibold hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Post News with Photos</span>
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white"
            >
              <span>View On Main Page</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {announcements.slice(0, 4).map((ann) => (
            <div key={ann.id} className="p-4 rounded-2xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40 border border-chanakya-border/60 dark:border-slate-700/60 space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="relative h-28 rounded-xl overflow-hidden bg-slate-900 border mb-2">
                  <img src={ann.cover_image || '/chanakya-college.png'} alt={ann.title} className="w-full h-full object-cover" />
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-[9px] font-semibold bg-white/90 dark:bg-slate-900/90 text-chanakya-navy dark:text-white">
                    {ann.category}
                  </span>
                  {ann.is_featured && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-chanakya-gold text-chanakya-navy text-[9px] font-bold">
                      ★ Featured
                    </span>
                  )}
                </div>
                <h4 className="font-serif font-bold text-xs text-chanakya-navy dark:text-white line-clamp-2">
                  {ann.title}
                </h4>
                <p className="text-[11px] text-chanakya-slate line-clamp-2 mt-1">
                  {ann.excerpt || ann.content}
                </p>
              </div>
              <div className="pt-2 border-t border-chanakya-border/60 dark:border-slate-700/60 flex items-center justify-between text-[10px] text-chanakya-slate">
                <span>{ann.published_date}</span>
                <Link to="/admin/news" className="text-chanakya-blue dark:text-chanakya-gold font-semibold hover:underline">
                  Manage →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cloudflare R2 Object Storage & Lakehouse Backup Status */}
      <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-4 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/50 text-orange-600 flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                  Cloudflare R2 Object Storage & Lakehouse Backup
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                  storageInfo === null
                    ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    : storageInfo.configured
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                }`}>
                  {storageInfo === null
                    ? 'Checking R2...'
                    : storageInfo.configured
                      ? 'Cloudflare R2 Active'
                      : 'Local Fallback Active'}
                </span>
              </div>
              <p className="text-xs text-chanakya-slate mt-0.5">
                {storageInfo
                  ? `Bucket: ${storageInfo.bucket_name} • Public CDN URL: ${storageInfo.public_url_configured ? 'Enabled' : 'Proxied (/api/v1/storage/objects)'}${storageInfo.remote_reachable === false ? ' • Check R2 keys' : ''}`
                  : 'Connect R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY to persist uploads & Parquet marts in Cloudflare R2.'}
              </p>
            </div>
          </div>

          <button
            onClick={handleSyncLakehouseToR2}
            disabled={isSyncingR2}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-chanakya-navy hover:bg-chanakya-navy-light text-white dark:bg-chanakya-gold dark:text-chanakya-navy text-xs font-semibold transition-all disabled:opacity-60"
          >
            <UploadCloud className="w-4 h-4" />
            <span>{isSyncingR2 ? 'Syncing Parquet & Backup...' : 'Sync Gold Parquet to R2'}</span>
          </button>
        </div>

        {r2SyncFeedback && (
          <div className="text-xs px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-text dark:text-slate-200 border border-chanakya-border dark:border-slate-700">
            {r2SyncFeedback}
          </div>
        )}
      </div>

    </div>
  );
};
