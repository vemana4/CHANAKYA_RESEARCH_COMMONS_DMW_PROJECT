import React, { useEffect, useState, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { RoleBadge } from '../../components/common/RoleBadge';
import { api } from '../../services/api';
import { UNIVERSITY_SCHOOLS, OFFICIAL_FACULTY_DIRECTORY } from '../../mock-data';
import { FacultyProfile, UniversitySchool } from '../../types';
import { 
  Users, 
  Search, 
  Filter, 
  BookOpen, 
  ExternalLink, 
  Check, 
  Plus, 
  Sparkles,
  GraduationCap,
  Award,
  Microscope,
  ShieldCheck,
  Building2
} from 'lucide-react';

interface MemberDirectoryPageProps {
  defaultTab?: 'registered' | 'faculty';
}

export const MemberDirectoryPage: React.FC<MemberDirectoryPageProps> = ({ defaultTab }) => {
  const { members, toggleFollowMember } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();

  const resolvedTab: 'registered' | 'faculty' =
    defaultTab ?? (location.pathname.includes('/members/faculty') ? 'faculty' : 'registered');
  const [activeTab, setActiveTab] = useState<'registered' | 'faculty'>(resolvedTab);

  useEffect(() => {
    setActiveTab(resolvedTab);
  }, [resolvedTab]);

  const handleTabChange = (tab: 'registered' | 'faculty') => {
    setActiveTab(tab);
    if (tab === 'faculty' && location.pathname !== '/members/faculty') {
      navigate('/members/faculty');
    } else if (tab === 'registered' && location.pathname !== '/members/directory') {
      navigate('/members/directory');
    }
  };
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [schoolFilter, setSchoolFilter] = useState<string>('all');
  const [liveFaculty, setLiveFaculty] = useState<FacultyProfile[]>(OFFICIAL_FACULTY_DIRECTORY);

  useEffect(() => {
    let active = true;
    api
      .getFacultyDirectory()
      .then((rows) => {
        if (!active || !Array.isArray(rows) || rows.length === 0) return;
        const mapped: FacultyProfile[] = rows.map((f: any) => ({
          id: f.id,
          fullName: f.full_name || f.fullName || 'Faculty Member',
          schoolId: f.school_id || f.schoolId || 'school-ahss',
          schoolName: (f.school_name || f.schoolName || 'School of Arts, Humanities and Social Sciences') as UniversitySchool,
          departmentId: f.department_id || f.departmentId || 'dept-cse',
          departmentName: f.department_name || f.departmentName || 'Interdisciplinary Studies',
          designation: f.designation || 'Faculty Member',
          qualifications: f.qualifications || 'Chanakya University Faculty',
          academicAffiliations: f.academic_affiliations || f.academicAffiliations || 'Chanakya University',
          researchAreas: Array.isArray(f.research_areas) ? f.research_areas : (f.researchAreas || []),
          profileUrl: f.profile_url || f.profileUrl || 'https://chanakyauniversity.edu.in/faculty/',
          photoUrl:
            f.photo_url ||
            f.photoUrl ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(f.full_name || 'CU')}&background=002561&color=fff`,
          sourceUrl: f.source_url || f.sourceUrl || 'https://chanakyauniversity.edu.in/faculty/',
          lastVerifiedAt: f.last_verified_at || f.lastVerifiedAt || '2026-11-27',
          verificationStatus: 'VERIFIED_OFFICIAL',
        }));
        setLiveFaculty(mapped);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchesQuery = !query || 
        m.name.toLowerCase().includes(query.toLowerCase()) ||
        m.department.toLowerCase().includes(query.toLowerCase()) ||
        m.researchInterests.some(i => i.toLowerCase().includes(query.toLowerCase()));

      const matchesRole = roleFilter === 'all' || m.role === roleFilter;
      const matchesSchool = schoolFilter === 'all' || m.school === schoolFilter;

      return matchesQuery && matchesRole && matchesSchool;
    });
  }, [members, query, roleFilter, schoolFilter]);

  const filteredFaculty = useMemo(() => {
    return liveFaculty.filter((f) => {
      const matchesQuery = !query || 
        f.fullName.toLowerCase().includes(query.toLowerCase()) ||
        f.departmentName.toLowerCase().includes(query.toLowerCase()) ||
        f.designation.toLowerCase().includes(query.toLowerCase()) ||
        f.researchAreas.some(area => area.toLowerCase().includes(query.toLowerCase()));

      const matchesSchool = schoolFilter === 'all' || f.schoolName === schoolFilter;
      return matchesQuery && matchesSchool;
    });
  }, [liveFaculty, query, schoolFilter]);

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-chanakya-navy via-chanakya-navy-light to-chanakya-blue text-white p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider bg-chanakya-gold text-chanakya-navy font-bold px-2 py-0.5 rounded-full">
              F1 Profiles & Directory
            </span>
            <span className="text-xs text-slate-300">Scholars, Advisors & Research Cohorts</span>
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
            University Research Directory
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Discover professors, doctoral researchers, and undergraduate scholars across all six schools at Chanakya University.
          </p>
        </div>
      </div>

      {/* Directory Tab Selector */}
      <div className="flex flex-wrap items-center gap-3 border-b border-chanakya-border dark:border-slate-800 pb-2">
        <button
          onClick={() => handleTabChange('registered')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'registered'
              ? 'bg-chanakya-navy text-white shadow-xs'
              : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Active Research Cohorts ({members.length})</span>
        </button>

        <button
          onClick={() => handleTabChange('faculty')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'faculty'
              ? 'bg-chanakya-gold text-chanakya-navy shadow-xs'
              : 'text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Verified University Faculty Directory ({liveFaculty.length})</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-chanakya-slate" />
            <input
              type="text"
              placeholder="Search scholars by name, department, or keyword..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-text dark:text-white border border-transparent focus:border-chanakya-blue focus:outline-none"
            />
          </div>

          {/* Role Filter */}
          {activeTab === 'registered' && (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-chanakya-navy dark:text-white">Role:</span>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="faculty">Faculty & Guides</option>
                <option value="researcher">Research Fellows</option>
                <option value="admin">Administrators</option>
              </select>
            </div>
          )}

          {/* School Filter */}
          <div className="flex items-center gap-2">
            <span className="font-semibold text-chanakya-navy dark:text-white">School:</span>
            <select
              value={schoolFilter}
              onChange={(e) => setSchoolFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
            >
              <option value="all">All Schools</option>
              {UNIVERSITY_SCHOOLS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* Directory Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {activeTab === 'faculty' ? (
          filteredFaculty.map((f) => (
            <div
              key={f.id}
              className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <img
                    src={f.photoUrl}
                    alt={f.fullName}
                    onError={(e) => {
                      const img = e.currentTarget;
                      img.onerror = null;
                      img.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(f.fullName)}&background=002561&color=fff`;
                    }}
                    className="w-14 h-14 rounded-2xl object-cover border border-chanakya-border dark:border-slate-700 shrink-0 shadow-xs"
                  />
                  <div className="min-w-0">
                    <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white leading-tight truncate">
                      {f.fullName}
                    </h3>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Verified Faculty</span>
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-chanakya-navy dark:text-chanakya-gold mt-1 line-clamp-1">
                      {f.designation}
                    </p>
                    <p className="text-[11px] text-chanakya-slate line-clamp-1">
                      {f.departmentName} · {f.schoolName}
                    </p>
                  </div>
                </div>

                <div className="text-[11px] text-chanakya-slate space-y-1 bg-chanakya-soft-grey/60 dark:bg-slate-800/60 p-2.5 rounded-xl">
                  <p className="line-clamp-2"><strong>Qualifications:</strong> {f.qualifications}</p>
                  <p className="line-clamp-1"><strong>Affiliations:</strong> {f.academicAffiliations}</p>
                </div>

                <div className="flex flex-wrap gap-1">
                  {f.researchAreas.slice(0, 3).map((area) => (
                    <span
                      key={area}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate dark:text-slate-300"
                    >
                      #{area}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-chanakya-border/60 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                {(() => {
                  const matchedMember = members.find(
                    (m) => m.id === f.id || m.name.toLowerCase() === f.fullName.toLowerCase()
                  );
                  return matchedMember ? (
                    <Link
                      to={`/members/${matchedMember.id}`}
                      className="text-[11px] font-semibold text-chanakya-blue hover:underline dark:text-chanakya-gold"
                    >
                      Commons Profile →
                    </Link>
                  ) : (
                    <span className="text-[10px] text-chanakya-slate font-mono">
                      Official Public Record
                    </span>
                  );
                })()}

                <a
                  href={f.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light text-xs transition-all shadow-xs"
                >
                  <span>University Profile</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))
        ) : (
          filteredMembers.map((member) => (
            <div
              key={member.id}
              className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <img
                    src={member.avatar}
                    alt={member.name}
                    onError={(e) => {
                      const img = e.currentTarget;
                      img.onerror = null;
                      img.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=002561&color=fff`;
                    }}
                    className="w-14 h-14 rounded-2xl object-cover border border-chanakya-border dark:border-slate-700 shrink-0 shadow-xs"
                  />
                  <div className="min-w-0">
                    <Link
                      to={`/members/${member.id}`}
                      className="font-serif font-bold text-base text-chanakya-navy dark:text-white hover:text-chanakya-blue dark:hover:text-chanakya-gold leading-tight truncate block"
                    >
                      {member.name}
                    </Link>
                    <div className="mt-1">
                      <RoleBadge role={member.role} size="sm" />
                    </div>
                    <p className="text-xs text-chanakya-slate mt-1 line-clamp-1">
                      {member.department}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-chanakya-text/80 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {member.bio}
                </p>

                <div className="flex flex-wrap gap-1">
                  {member.researchInterests.slice(0, 3).map((interest) => (
                    <span
                      key={interest}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate dark:text-slate-300"
                    >
                      #{interest}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-chanakya-border/60 dark:border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-chanakya-slate text-[11px]">
                  <span><strong>{member.publicationCount}</strong> Pubs</span>
                  <span>·</span>
                  <span><strong>{member.followersCount}</strong> Followers</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleFollowMember(member.id)}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all text-xs ${
                      member.isFollowing
                        ? 'bg-chanakya-soft-grey text-chanakya-navy dark:bg-slate-800 dark:text-white'
                        : 'bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy shadow-xs'
                    }`}
                  >
                    {member.isFollowing ? 'Following (MEMBER-02)' : '+ Follow (MEMBER-01)'}
                  </button>
                  <Link
                    to={`/members/${member.id}`}
                    className="p-1 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white"
                    title="View Full Profile (MEMBER-03)"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
};
