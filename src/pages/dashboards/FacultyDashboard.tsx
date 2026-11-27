import React from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { RoleBadge } from '../../components/common/RoleBadge';
import { PaperCard } from '../../components/papers/PaperCard';
import { 
  Award, 
  BookOpen, 
  Users, 
  FileText, 
  PlusCircle, 
  Sparkles, 
  TrendingUp, 
  MessageSquare, 
  ArrowRight,
  ExternalLink,
  Bot
} from 'lucide-react';

export const FacultyDashboard: React.FC = () => {
  const { currentUser, papers, members, posts } = useAppStore();

  const user = currentUser || {
    id: 'usr-faculty-001',
    name: 'Prof. H. S. Subramanya',
    role: 'faculty' as const,
    school: 'School of Biosciences' as const,
    department: 'Structural Biology & Biophysics',
    designationOrProgram: 'Pro Vice-Chancellor & Dean, School of Biosciences',
    publicationCount: 78,
    citationCount: 3420,
    hIndex: 32,
    researchInterests: ['Structural Biology', 'Macromolecular Crystallography', 'DNA Repair Mechanisms', 'Protein-DNA Interactions'],
  };

  const facultyPapers = papers.filter(p => p.authors.some(a => a.includes('Subramanya') || (user.name && a.includes(user.name))));
  const studentScholars = members.filter(m => m.role === 'student');
  const crossCollaborators = members.filter(m => m.role === 'faculty' && m.id !== user.id).slice(0, 3);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Faculty Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-900 via-chanakya-navy to-chanakya-navy-dark text-white p-6 sm:p-8 relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-chanakya-gold/20 to-transparent pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="flex items-center gap-2">
            <RoleBadge role="faculty" size="sm" />
            <span className="text-xs text-amber-200/90 font-mono">Faculty & Research Advisor Workspace</span>
          </div>

          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-white">
            {user.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {user.designationOrProgram} · <strong>{user.school}</strong> ({user.department}). Guiding university cohorts in computational omics and graph neural networks.
          </p>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link
              to="/library/add"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all shadow-md"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Deposit Faculty Publication</span>
            </Link>

            <Link
              to="/community/create"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all"
            >
              <FileText className="w-4 h-4" />
              <span>Broadcast Student RA Call</span>
            </Link>

            <Link
              to="/faculty/profile"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all"
            >
              <BookOpen className="w-4 h-4" />
              <span>Manage Profile & Grants</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <span className="text-xs text-chanakya-slate">Authored Publications</span>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white mt-1">
            {user.publicationCount || 38}
          </p>
          <p className="text-[11px] text-chanakya-blue dark:text-chanakya-gold font-medium mt-1">
            2 new this academic year
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <span className="text-xs text-chanakya-slate">Scholarly Citations</span>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white mt-1">
            {user.citationCount || 1420}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
            +18% year-over-year
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <span className="text-xs text-chanakya-slate">Calculated h-Index</span>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white mt-1">
            {user.hIndex || 19}
          </p>
          <p className="text-[11px] text-chanakya-slate mt-1 font-mono">
            i10-index: 26
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface p-4 border border-chanakya-border dark:border-chanakya-dark-border shadow-xs">
          <span className="text-xs text-chanakya-slate">Student Mentees</span>
          <p className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white mt-1">
            12
          </p>
          <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-1">
            3 RA Applications Pending
          </p>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (2 Cols): Faculty Publications & Student Applications */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Recent Publications */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif font-bold text-lg sm:text-xl text-chanakya-navy dark:text-white">
                  Your Authored & Co-Authored Publications
                </h2>
                <p className="text-xs text-chanakya-slate">
                  Papers indexed in Chanakya University repository, IEEE, and open archives.
                </p>
              </div>
              <Link
                to="/library/add"
                className="text-xs font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline flex items-center gap-1"
              >
                <span>+ Add Paper</span>
              </Link>
            </div>

            <div className="space-y-4">
              {facultyPapers.length > 0 ? (
                facultyPapers.map((paper) => (
                  <PaperCard key={paper.id} paper={paper} showAddNotes={true} />
                ))
              ) : (
                papers.slice(0, 2).map((paper) => (
                  <PaperCard key={paper.id} paper={paper} />
                ))
              )}
            </div>
          </div>

          {/* Student Research Connection Feed */}
          <div className="space-y-4 pt-4 border-t border-chanakya-border dark:border-chanakya-dark-border">
            <h2 className="font-serif font-bold text-lg sm:text-xl text-chanakya-navy dark:text-white">
              Student Lab Inquiries & Project Applicants
            </h2>
            <div className="space-y-3">
              {studentScholars.map((student) => (
                <div key={student.id} className="p-4 rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <img
                      src={student.avatar}
                      alt={student.name}
                      className="w-10 h-10 rounded-full object-cover border border-chanakya-border"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <Link to={`/members/${student.id}`} className="font-bold text-xs sm:text-sm text-chanakya-navy dark:text-white hover:underline">
                          {student.name}
                        </Link>
                        <RoleBadge role="student" size="sm" />
                      </div>
                      <p className="text-xs text-chanakya-slate mt-0.5">
                        {student.designationOrProgram} · {student.department}
                      </p>
                      <p className="text-xs text-chanakya-text/80 dark:text-slate-300 mt-2 line-clamp-2">
                        "{student.bio}"
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {student.researchInterests.map((interest) => (
                          <span key={interest} className="text-[10px] px-2 py-0.5 rounded bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate">
                            {interest}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 shrink-0">
                    <Link
                      to={`/members/${student.id}`}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light text-center"
                    >
                      Inspect Profile
                    </Link>
                    <button
                      onClick={() => alert(`Review message sent to ${student.name}`)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-chanakya-border dark:border-slate-700 hover:bg-chanakya-soft-grey text-center"
                    >
                      Invite for Interview
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column: Interdisciplinary Collaborators & Assistant */}
        <div className="space-y-6">
          
          {/* Cross-Department Collaborators */}
          <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-5 space-y-4 shadow-card">
            <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-chanakya-gold" />
              Recommended Co-Investigators
            </h3>
            <p className="text-xs text-chanakya-slate">
              Faculty from Engineering and Mathematics matching your Omics AI grant proposal:
            </p>

            <div className="space-y-3">
              {crossCollaborators.map((fac) => (
                <div key={fac.id} className="p-3 rounded-xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 border border-chanakya-border/60 dark:border-slate-700 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={fac.avatar}
                      alt={fac.name}
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/members/${fac.id}`}
                        className="font-semibold text-xs text-chanakya-navy dark:text-white hover:underline truncate block"
                      >
                        {fac.name}
                      </Link>
                      <p className="text-[11px] text-chanakya-slate truncate">
                        {fac.school}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <span className="font-mono text-chanakya-slate">{fac.publicationCount} Papers</span>
                    <Link
                      to={`/members/${fac.id}`}
                      className="font-semibold text-chanakya-blue dark:text-chanakya-gold hover:underline"
                    >
                      Connect →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick AI Assistant Card */}
          <div className="rounded-2xl bg-gradient-to-br from-chanakya-navy to-chanakya-blue text-white p-5 space-y-3 shadow-lg">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-chanakya-gold" />
              <h4 className="font-serif font-bold text-sm">Faculty Research Assistant</h4>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              Synthesize citations, draft literature reviews, or check if prior thesis work exists in Chanakya archives.
            </p>
            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-chanakya-gold hover:bg-chanakya-gold-hover text-chanakya-navy transition-all"
            >
              <span>Launch Assistant</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

      </div>

    </div>
  );
};
