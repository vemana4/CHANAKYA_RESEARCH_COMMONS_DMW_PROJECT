import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAppStore } from '../../stores/useAppStore';
import { RoleBadge } from '../../components/common/RoleBadge';
import { PaperCard } from '../../components/papers/PaperCard';
import { PostCard } from '../../components/posts/PostCard';
import { 
  Users, 
  BookOpen, 
  Globe, 
  Calendar, 
  MapPin, 
  Edit3, 
  Check, 
  Plus, 
  Share2, 
  ExternalLink,
  ArrowLeft,
  GraduationCap
} from 'lucide-react';

interface MemberProfilePageProps {
  isCurrentProfile?: boolean;
}

export const MemberProfilePage: React.FC<MemberProfilePageProps> = ({ isCurrentProfile = false }) => {
  const { id } = useParams<{ id?: string }>();
  const { 
    members, 
    currentUser, 
    toggleFollowMember, 
    papers, 
    posts,
    updateCurrentUserProfile 
  } = useAppStore();

  const isSelf = isCurrentProfile || (!id && currentUser) || (id === currentUser?.id);
  const member = isSelf ? currentUser! : (members.find(m => m.id === id) || members[0]);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(member?.name || '');
  const [editBio, setEditBio] = useState(member?.bio || '');
  const [editInterests, setEditInterests] = useState(member?.researchInterests.join(', ') || '');
  const [editDept, setEditDept] = useState(member?.department || '');
  const [activeTab, setActiveTab] = useState<'publications' | 'posts' | 'followers'>('publications');
  const [copied, setCopied] = useState(false);

  if (!member) {
    return (
      <div className="p-12 text-center">
        <h2 className="font-serif font-bold text-xl">Scholar Not Found</h2>
        <Link to="/members/directory" className="text-xs text-chanakya-blue underline">
          Return to Member Directory
        </Link>
      </div>
    );
  }

  // Authored papers
  const authoredPapers = papers.filter(p => 
    p.authors.some(a => a.toLowerCase().includes(member.name.toLowerCase().split(' ')[0]))
  );

  // Authored posts
  const memberPosts = posts.filter(p => p.authorId === member.id || p.authorName === member.name);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUserProfile({
      name: editName,
      bio: editBio,
      department: editDept,
      researchInterests: editInterests.split(',').map(s => s.trim()).filter(Boolean),
    });
    setIsEditing(false);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-5xl mx-auto">
      
      {/* Back button */}
      <div>
        <Link
          to="/members/directory"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Member Directory</span>
        </Link>
      </div>

      {/* Profile Header Card */}
      <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 sm:p-8 space-y-6 shadow-card">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <img
              src={member.avatar}
              alt={member.name}
              className="w-24 h-24 rounded-3xl object-cover border-2 border-chanakya-gold shadow-md shrink-0"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif font-bold text-2xl sm:text-3xl text-chanakya-navy dark:text-white">
                  {member.name}
                </h1>
                <RoleBadge role={member.role} size="md" />
              </div>

              <p className="text-xs sm:text-sm font-semibold text-chanakya-text dark:text-slate-200">
                {member.designationOrProgram}
              </p>

              <p className="text-xs text-chanakya-slate flex items-center gap-2">
                <span>{member.school}</span>
                <span>·</span>
                <span className="font-semibold text-chanakya-navy dark:text-white">{member.department}</span>
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-chanakya-slate pt-1">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Joined {member.joinedDate}
                </span>
                {member.personalWebsite && (
                  <a
                    href={member.personalWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-chanakya-blue dark:text-chanakya-gold hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Academic Website</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {isSelf ? (
              <button
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy shadow-sm"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile (PROFILE-01)</span>
              </button>
            ) : (
              <button
                onClick={() => toggleFollowMember(member.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-xs ${
                  member.isFollowing
                    ? 'bg-chanakya-soft-grey text-chanakya-navy dark:bg-slate-800 dark:text-white'
                    : 'bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy'
                }`}
              >
                {member.isFollowing ? 'Following (MEMBER-02)' : '+ Follow Scholar (MEMBER-01)'}
              </button>
            )}

            <button
              onClick={handleCopyLink}
              className="p-2 rounded-xl border border-chanakya-border dark:border-chanakya-dark-border hover:bg-chanakya-soft-grey text-chanakya-slate"
              title="Copy Profile Link"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Bio */}
        <div className="pt-2">
          <p className="text-xs sm:text-sm text-chanakya-text/90 dark:text-slate-300 leading-relaxed">
            {member.bio}
          </p>
        </div>

        {/* Research Interests Tags */}
        <div className="space-y-1.5 pt-2">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-chanakya-slate">
            Research Specializations & Keywords
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {member.researchInterests.map((interest) => (
              <Link
                key={interest}
                to={`/search?q=${encodeURIComponent(interest)}`}
                className="text-xs px-3 py-1 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-navy dark:text-slate-200 hover:bg-chanakya-blue hover:text-white transition-colors"
              >
                #{interest}
              </Link>
            ))}
          </div>
        </div>

        {/* Followers / Stats Counter Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-chanakya-border dark:border-slate-800 text-center">
          <div className="p-3 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40">
            <span className="text-[11px] text-chanakya-slate block">Publications</span>
            <span className="font-serif font-bold text-xl text-chanakya-navy dark:text-white font-mono">
              {member.publicationCount}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40">
            <span className="text-[11px] text-chanakya-slate block">Citations</span>
            <span className="font-serif font-bold text-xl text-chanakya-navy dark:text-white font-mono">
              {member.citationCount}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40">
            <span className="text-[11px] text-chanakya-slate block">Followers</span>
            <span className="font-serif font-bold text-xl text-chanakya-navy dark:text-white font-mono">
              {member.followersCount}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40">
            <span className="text-[11px] text-chanakya-slate block">Following</span>
            <span className="font-serif font-bold text-xl text-chanakya-navy dark:text-white font-mono">
              {member.followingCount}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-3 border-b border-chanakya-border dark:border-chanakya-dark-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('publications')}
          className={`pb-2 px-3 transition-colors flex items-center gap-1.5 border-b-2 -mb-2.5 ${
            activeTab === 'publications'
              ? 'border-chanakya-navy text-chanakya-navy dark:border-chanakya-gold dark:text-chanakya-gold'
              : 'border-transparent text-chanakya-slate hover:text-chanakya-navy'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Publications ({authoredPapers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('posts')}
          className={`pb-2 px-3 transition-colors flex items-center gap-1.5 border-b-2 -mb-2.5 ${
            activeTab === 'posts'
              ? 'border-chanakya-navy text-chanakya-navy dark:border-chanakya-gold dark:text-chanakya-gold'
              : 'border-transparent text-chanakya-slate hover:text-chanakya-navy'
          }`}
        >
          <span>Discussions & Posts ({memberPosts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('followers')}
          className={`pb-2 px-3 transition-colors flex items-center gap-1.5 border-b-2 -mb-2.5 ${
            activeTab === 'followers'
              ? 'border-chanakya-navy text-chanakya-navy dark:border-chanakya-gold dark:text-chanakya-gold'
              : 'border-transparent text-chanakya-slate hover:text-chanakya-navy'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Network & Followers</span>
        </button>
      </div>

      {/* Tab 1: Authored Publications */}
      {activeTab === 'publications' && (
        <div className="space-y-4">
          {authoredPapers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {authoredPapers.map((paper) => (
                <PaperCard key={paper.id} paper={paper} />
              ))}
            </div>
          ) : (
            <div className="p-8 text-center rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border space-y-2">
              <BookOpen className="w-8 h-8 text-chanakya-slate mx-auto opacity-50" />
              <p className="text-xs text-chanakya-slate">
                No authored publications currently listed under this profile.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Discussions */}
      {activeTab === 'posts' && (
        <div className="space-y-4">
          {memberPosts.length > 0 ? (
            memberPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))
          ) : (
            <div className="p-8 text-center rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border space-y-2">
              <p className="text-xs text-chanakya-slate">No discussions published yet.</p>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Followers */}
      {activeTab === 'followers' && (
        <div className="rounded-2xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-4">
          <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
            Followers and Scholarly Connections ({member.followersCount})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {members.slice(0, 4).map((m) => (
              <div key={m.id} className="p-3 rounded-xl bg-chanakya-soft-grey/40 dark:bg-slate-800/40 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <img src={m.avatar} alt={m.name} className="w-8 h-8 rounded-full object-cover" />
                  <div>
                    <Link to={`/members/${m.id}`} className="font-semibold text-chanakya-navy dark:text-white hover:underline block truncate">
                      {m.name}
                    </Link>
                    <span className="text-[11px] text-chanakya-slate">{m.department}</span>
                  </div>
                </div>
                <RoleBadge role={m.role} size="sm" showIcon={false} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Profile Modal (PROFILE-01 / PROFILE-02) */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-chanakya-dark-surface rounded-3xl p-6 border border-chanakya-border dark:border-chanakya-dark-border shadow-2xl space-y-4">
            <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
              Edit Scholar Profile (PROFILE-01)
            </h3>

            <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                  Full Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                  Department
                </label>
                <input
                  type="text"
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                  Biography & Research Focus
                </label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-chanakya-text dark:text-slate-200">
                  Research Interests (comma separated)
                </label>
                <input
                  type="text"
                  value={editInterests}
                  onChange={(e) => setEditInterests(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-text dark:text-white focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3.5 py-1.5 text-xs text-chanakya-slate hover:bg-chanakya-soft-grey rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light rounded-xl shadow-xs"
                >
                  Save Changes (PROFILE-02)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
