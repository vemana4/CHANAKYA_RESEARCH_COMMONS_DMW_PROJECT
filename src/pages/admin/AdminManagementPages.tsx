import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { RoleBadge } from '../../components/common/RoleBadge';
import { UNIVERSITY_SCHOOLS } from '../../mock-data';
import { UserRole } from '../../types';
import { 
  Users, 
  ShieldAlert, 
  Search, 
  Filter, 
  Download, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Trash2, 
  ShieldCheck, 
  TrendingUp, 
  FileText,
  Lock,
  ArrowRight
} from 'lucide-react';

export const AdminMembersPage: React.FC = () => {
  const { members, toggleFollowMember } = useAppStore();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const filtered = members.filter(m => {
    const matchesSearch = !search || 
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.department.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'all' || m.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
            Member Directory & Role Management (ADMIN-01)
          </h1>
          <p className="text-xs text-chanakya-slate">
            Inspect verified university profiles, adjust role assignments, and oversee scholar permissions.
          </p>
        </div>
      </div>

      {/* Filter Row */}
      <div className="p-4 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-chanakya-slate" />
          <input
            type="text"
            placeholder="Filter by name, email, department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-text dark:text-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold text-chanakya-navy dark:text-white">Role Track:</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-text dark:text-white border border-chanakya-border dark:border-slate-700"
          >
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="faculty">Faculty</option>
            <option value="researcher">Researchers</option>
            <option value="admin">Administrators</option>
          </select>
        </div>
      </div>

      {/* Members Table */}
      <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-chanakya-soft-grey/60 dark:bg-slate-800/60 text-chanakya-slate uppercase tracking-wider text-[10px] font-bold border-b border-chanakya-border dark:border-slate-700">
              <tr>
                <th className="p-3.5 pl-5">Scholar</th>
                <th className="p-3.5">Assigned Role</th>
                <th className="p-3.5">School & Department</th>
                <th className="p-3.5">Publications</th>
                <th className="p-3.5">Followers</th>
                <th className="p-3.5 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chanakya-border/60 dark:divide-slate-800">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-chanakya-soft-grey/40 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="p-3.5 pl-5">
                    <div className="flex items-center gap-3">
                      <img src={m.avatar} alt={m.name} className="w-9 h-9 rounded-xl object-cover shrink-0" />
                      <div>
                        <Link to={`/members/${m.id}`} className="font-semibold text-chanakya-navy dark:text-white hover:underline block">
                          {m.name}
                        </Link>
                        <span className="text-[11px] text-chanakya-slate font-mono">{m.email}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5">
                    <RoleBadge role={m.role} size="sm" />
                  </td>
                  <td className="p-3.5">
                    <p className="font-medium text-chanakya-text dark:text-slate-200">{m.school}</p>
                    <span className="text-[11px] text-chanakya-slate">{m.department}</span>
                  </td>
                  <td className="p-3.5 font-mono font-bold text-chanakya-navy dark:text-white">
                    {m.publicationCount}
                  </td>
                  <td className="p-3.5 font-mono text-chanakya-slate">
                    {m.followersCount}
                  </td>
                  <td className="p-3.5 pr-5 text-right">
                    <Link
                      to={`/members/${m.id}`}
                      className="px-2.5 py-1 text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light rounded-lg inline-block"
                    >
                      View (ADMIN-02)
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminMonitoringPage: React.FC = () => {
  const { flaggedItems, updateFlaggedStatus } = useAppStore();
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'reviewed' | 'dismissed'>('all');

  const filtered = flaggedItems.filter(f => filterStatus === 'all' || f.status === filterStatus);

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div>
        <h1 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Content Moderation & Academic Integrity Monitoring
        </h1>
        <p className="text-xs text-chanakya-slate">
          Inspect peer-review reports, potential plagiarism flags, and abusive comments reported by university members.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 text-xs font-semibold">
        {(['all', 'pending', 'reviewed', 'dismissed'] as const).map((st) => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`px-3 py-1.5 rounded-xl uppercase text-[11px] font-mono transition-colors ${
              filterStatus === st
                ? 'bg-chanakya-navy text-white dark:bg-chanakya-gold dark:text-chanakya-navy'
                : 'bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate'
            }`}
          >
            {st} ({st === 'all' ? flaggedItems.length : flaggedItems.filter(f => f.status === st).length})
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-3 shadow-card"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  item.severity === 'high' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' :
                  item.severity === 'medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                  'bg-slate-100 text-slate-700'
                }`}>
                  {item.severity} severity
                </span>
                <span className="text-xs text-chanakya-slate">Reported by <strong>{item.reportedBy}</strong></span>
              </div>

              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                item.status === 'reviewed' ? 'bg-emerald-100 text-emerald-800' :
                item.status === 'dismissed' ? 'bg-slate-200 text-slate-700' :
                'bg-rose-100 text-rose-800'
              }`}>
                {item.status.toUpperCase()}
              </span>
            </div>

            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
              {item.targetTitle}
            </h3>
            <p className="text-xs text-chanakya-text/80 dark:text-slate-300">
              <strong>Reported Reason:</strong> {item.reason}
            </p>

            <div className="pt-2 flex items-center justify-between border-t border-chanakya-border/60 dark:border-slate-800 text-xs">
              <span className="text-chanakya-slate font-mono text-[11px]">{item.timestamp}</span>
              <div className="flex items-center gap-2">
                {item.status !== 'reviewed' && (
                  <button
                    onClick={() => updateFlaggedStatus(item.id, 'reviewed')}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    Mark Reviewed (ADMIN-03)
                  </button>
                )}
                {item.status !== 'dismissed' && (
                  <button
                    onClick={() => updateFlaggedStatus(item.id, 'dismissed')}
                    className="px-3 py-1 rounded-lg text-xs font-medium border border-chanakya-border hover:bg-chanakya-soft-grey"
                  >
                    Dismiss Flag
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminReportsPage: React.FC = () => {
  const handleDownload = (name: string) => {
    const csv = `Chanakya University Research Commons Report\nReport Type: ${name}\nGenerated: ${new Date().toISOString()}\nStatus: Verified\nTotal Records Sampled: 3418 papers, 1482 members\nCompliance: DPDP Act 2023 Compliant`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/\s+/g, '_')}_2026.csv`;
    a.click();
  };

  const reports = [
    { title: 'Annual Institutional Bibliometrics & Citations (2025–26)', format: 'CSV', size: '240 KB', desc: 'Comprehensive breakdown of all publications across 6 academic schools.' },
    { title: 'Cross-School Grant Collaboration Matrix', format: 'CSV', size: '128 KB', desc: 'Edge weight analysis of co-authorship between engineering and life sciences.' },
    { title: 'Student Research Engagement & Collection Statistics', format: 'CSV', size: '412 KB', desc: 'Aggregated reading history velocity and thesis topic bookmark counts.' },
    { title: 'University Repository Compliance & Open Access Audit', format: 'CSV', size: '94 KB', desc: 'ORCID, DOI, and arXiv indexing completeness audit.' },
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div>
        <h1 className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white">
          Institutional Research Reports & Exports (ADMIN-04)
        </h1>
        <p className="text-xs text-chanakya-slate">
          Generate client-side analytical reports for accreditation reviews (NAAC, NIRF) and internal university senate meetings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((rep) => (
          <div key={rep.title} className="p-5 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border space-y-3 shadow-card flex flex-col justify-between">
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                {rep.format} · {rep.size}
              </span>
              <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                {rep.title}
              </h3>
              <p className="text-xs text-chanakya-slate leading-relaxed">
                {rep.desc}
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => handleDownload(rep.title)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Report (ADMIN-04)</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
