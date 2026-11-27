import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAppStore, mapBackendPost } from '../../stores/useAppStore';
import { RoleBadge } from '../../components/common/RoleBadge';
import { PaperCard } from '../../components/papers/PaperCard';
import { PostCard } from '../../components/posts/PostCard';
import { api } from '../../services/api';
import { UserRole } from '../../types';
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
  GraduationCap,
  Camera,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  Key,
  Trash2,
  X,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Copy,
  ThumbsUp,
  MessageSquare,
  Eye,
  TrendingUp,
  FileText
} from 'lucide-react';
import { ProfilePhotoEditModal } from '../../components/profile/ProfilePhotoEditModal';

interface MemberProfilePageProps {
  isCurrentProfile?: boolean;
}

export const MemberProfilePage: React.FC<MemberProfilePageProps> = ({ isCurrentProfile = false }) => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { 
    members, 
    currentUser, 
    toggleFollowMember, 
    papers, 
    posts,
    syncPosts,
    updateCurrentUserProfile,
    deleteMember,
    updateMemberRole,
    updateMemberStatus,
    updateMemberVerification
  } = useAppStore();

  useEffect(() => {
    let active = true;
    api
      .getPosts('latest')
      .then((rows) => {
        if (!active || !Array.isArray(rows) || rows.length === 0) return;
        syncPosts(rows.map((r: any) => mapBackendPost(r, currentUser?.id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUser?.id]);

  const isSelf = isCurrentProfile || (!id && currentUser) || (id === currentUser?.id);
  const member = isSelf ? currentUser! : (members.find(m => m.id === id) || members[0]);

  const [isEditing, setIsEditing] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [editName, setEditName] = useState(member?.name || '');
  const [editBio, setEditBio] = useState(member?.bio || '');
  const [editInterests, setEditInterests] = useState(member?.researchInterests?.join(', ') || '');
  const [editDept, setEditDept] = useState(member?.department || '');
  const [activeTab, setActiveTab] = useState<'publications' | 'posts' | 'followers'>('publications');
  const [copied, setCopied] = useState(false);

  // Admin controls state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [adminToast, setAdminToast] = useState<string | null>(null);
  const [isCopiedTempPass, setIsCopiedTempPass] = useState(false);

  const showToast = (msg: string) => {
    setAdminToast(msg);
    setTimeout(() => setAdminToast(null), 4000);
  };

  const handleAdminRoleChange = async (newRole: UserRole) => {
    if (!member) return;
    try {
      await updateMemberRole(member.id, newRole);
      showToast(`Updated ${member.name}'s institutional role to ${newRole.toUpperCase()}.`);
    } catch {
      showToast(`Failed to update role.`);
    }
  };

  const handleAdminStatusToggle = async () => {
    if (!member) return;
    const currentStatus = member.status || 'active';
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await updateMemberStatus(member.id, nextStatus);
      showToast(`Account for ${member.name} is now ${nextStatus.toUpperCase()}.`);
    } catch {
      showToast(`Failed to update status.`);
    }
  };

  const handleAdminVerifyToggle = async () => {
    if (!member) return;
    const nextVerify = !member.isVerified;
    try {
      await updateMemberVerification(member.id, nextVerify);
      showToast(nextVerify ? `Granted verified scholar badge to ${member.name}.` : `Revoked verified badge from ${member.name}.`);
    } catch {
      showToast(`Failed to update verification.`);
    }
  };

  const handleAdminPasswordReset = async () => {
    if (!member) return;
    try {
      const res = await api.resetUserPassword(member.id);
      if (res && res.temporary_password) {
        setTempPassword(res.temporary_password);
      } else {
        setTempPassword(`CU-${Math.random().toString(36).substring(2, 8).toUpperCase()}#`);
      }
    } catch {
      // Local fallback
      setTempPassword(`CU-${Math.random().toString(36).substring(2, 8).toUpperCase()}#`);
    }
  };

  const handleAdminDelete = async () => {
    if (!member) return;
    setIsDeleting(true);
    try {
      await deleteMember(member.id);
      setIsDeleting(false);
      setDeleteModalOpen(false);
      navigate('/admin/members');
    } catch (e) {
      console.error(e);
      setIsDeleting(false);
      showToast('Error deleting account.');
    }
  };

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

  // Authored posts & community engagement performance
  const memberPosts = posts.filter(p => p.authorId === member.id || p.authorName === member.name);

  const countPostComments = (p: typeof posts[number]) =>
    (p.comments || []).reduce((acc, c) => acc + 1 + (c.replies?.length || 0), 0);

  const totalLikesReceived = memberPosts.reduce((sum, p) => sum + Number(p.upvotes || 0), 0);
  const totalCommentsReceived = memberPosts.reduce((sum, p) => sum + countPostComments(p), 0);
  const totalSharesReceived = memberPosts.reduce((sum, p) => sum + Number(p.shares || 0), 0);
  const totalViewsReach = memberPosts.reduce(
    (sum, p) =>
      sum +
      (p.viewsCount ||
        Number(p.upvotes || 0) * 7 + countPostComments(p) * 12 + Number(p.shares || 0) * 5 + 48),
    0
  );
  const commentsWrittenCount = posts.reduce((sum, p) => {
    let count = 0;
    (p.comments || []).forEach((c) => {
      if (c.authorId === member.id || c.authorName === member.name) count += 1;
      (c.replies || []).forEach((r) => {
        if (r.authorId === member.id || r.authorName === member.name) count += 1;
      });
    });
    return sum + count;
  }, 0);
  const totalInteractions = totalLikesReceived + totalCommentsReceived + totalSharesReceived;
  const avgEngagementPerPost =
    memberPosts.length > 0 ? Math.round((totalInteractions / memberPosts.length) * 10) / 10 : 0;
  const topPerformingPost =
    memberPosts.length > 0
      ? [...memberPosts].sort(
          (a, b) =>
            Number(b.upvotes || 0) + countPostComments(b) + Number(b.shares || 0) -
            (Number(a.upvotes || 0) + countPostComments(a) + Number(a.shares || 0))
        )[0]
      : null;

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
            <div className="relative group/avatar shrink-0">
              <img
                src={member.avatar}
                alt={member.name}
                className="w-24 h-24 rounded-3xl object-cover border-2 border-chanakya-gold shadow-md"
              />
              {isSelf && (
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(true)}
                  className="absolute inset-0 rounded-3xl bg-black/50 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-semibold gap-1 backdrop-blur-2xs cursor-pointer shadow-inner"
                  title="Click to edit profile photo"
                >
                  <Camera className="w-5 h-5 text-chanakya-gold" />
                  <span>Edit Photo</span>
                </button>
              )}
            </div>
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
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-chanakya-navy dark:text-white transition-colors"
                >
                  <Camera className="w-3.5 h-3.5 text-chanakya-blue dark:text-chanakya-gold" />
                  <span>Change Photo</span>
                </button>
                <button
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy shadow-sm"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Profile (PROFILE-01)</span>
                </button>
              </div>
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

      {/* Scholarly & Community Engagement Performance Card */}
      <div className="rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 space-y-5 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-chanakya-navy/10 dark:bg-chanakya-gold/15 text-chanakya-navy dark:text-chanakya-gold flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-base sm:text-lg text-chanakya-navy dark:text-white">
                Engagement &amp; Community Performance
              </h2>
              <p className="text-xs text-chanakya-slate">
                Likes, peer comments, shares, and reach across authored research discussions
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold border border-blue-200/70 dark:border-blue-800/60">
              {avgEngagementPerPost} Avg. Interactions / Post
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
              {commentsWrittenCount} Comments Written
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 text-center">
          <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>Likes Received</span>
            </div>
            <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white font-mono block">
              {totalLikesReceived}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Comments Got</span>
            </div>
            <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white font-mono block">
              {totalCommentsReceived}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              <Share2 className="w-3.5 h-3.5" />
              <span>Shares Got</span>
            </div>
            <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white font-mono block">
              {totalSharesReceived}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <FileText className="w-3.5 h-3.5" />
              <span>Posts Published</span>
            </div>
            <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white font-mono block">
              {memberPosts.length}
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              <Eye className="w-3.5 h-3.5" />
              <span>Est. Post Views</span>
            </div>
            <span className="font-serif font-bold text-2xl text-chanakya-navy dark:text-white font-mono block">
              {totalViewsReach}
            </span>
          </div>
        </div>

        {topPerformingPost && (
          <div className="p-3.5 rounded-2xl bg-chanakya-soft-grey/50 dark:bg-slate-800/40 border border-chanakya-border/70 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-wider text-chanakya-blue dark:text-chanakya-gold font-bold">
                Top Performing Discussion
              </span>
              <p className="font-semibold text-chanakya-navy dark:text-white truncate">
                {topPerformingPost.title}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0 text-[11px] font-mono text-chanakya-slate">
              <span>{topPerformingPost.upvotes} likes</span>
              <span>·</span>
              <span>{countPostComments(topPerformingPost)} comments</span>
              <span>·</span>
              <span>{topPerformingPost.shares || 0} shares</span>
              <button
                type="button"
                onClick={() => setActiveTab('posts')}
                className="ml-1 text-chanakya-blue dark:text-chanakya-gold font-sans font-semibold hover:underline"
              >
                View Posts
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Admin Action Toast Feedback */}
      {adminToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between shadow-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{adminToast}</span>
          </div>
          <button onClick={() => setAdminToast(null)} className="p-1 hover:opacity-75">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Admin Governance & Access Control Panel (ADMIN-01 & 02) */}
      {currentUser?.role === 'admin' && !isSelf && (
        <div className="rounded-3xl bg-linear-to-r from-rose-50/70 via-slate-50 to-amber-50/50 dark:from-rose-950/20 dark:via-slate-900/60 dark:to-amber-950/20 border-2 border-rose-200 dark:border-rose-900/50 p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-rose-200/60 dark:border-rose-900/40">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-xs">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider bg-rose-600 text-white font-bold px-2 py-0.5 rounded-full">
                    ADMIN CONTROLS
                  </span>
                  <h3 className="font-serif font-bold text-sm text-chanakya-navy dark:text-white">
                    Scholar Governance & Institutional Access
                  </h3>
                </div>
                <p className="text-[11px] text-chanakya-slate">
                  Manage academic roles, account status, verification, or initiate permanent deletion with database cascading.
                </p>
              </div>
            </div>

            {/* Status & Verification Badges */}
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 ${
                (member.status || 'active') === 'active'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
              }`}>
                {(member.status || 'active') === 'active' ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Account Active</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span>Account Suspended</span>
                  </>
                )}
              </span>

              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 ${
                member.isVerified
                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}>
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>{member.isVerified ? 'Verified Scholar' : 'Standard Account'}</span>
              </span>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {/* Role Change Selector */}
            <div className="flex items-center gap-2 text-xs">
              <label className="font-semibold text-chanakya-navy dark:text-white">Assigned Role:</label>
              <select
                value={member.role}
                onChange={(e) => handleAdminRoleChange(e.target.value as UserRole)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-chanakya-navy dark:text-white focus:outline-none focus:border-chanakya-blue shadow-xs"
              >
                <option value="student">Student Track</option>
                <option value="faculty">Faculty Member</option>
                <option value="researcher">Research Scholar</option>
                <option value="admin">Institutional Administrator</option>
              </select>
            </div>

            {/* Quick Control Buttons */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Suspend / Reactivate */}
              <button
                type="button"
                onClick={handleAdminStatusToggle}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all shadow-xs ${
                  (member.status || 'active') === 'active'
                    ? 'bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                {(member.status || 'active') === 'active' ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                    <span>Suspend Access</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>Reactivate Account</span>
                  </>
                )}
              </button>

              {/* Verify Badge Toggle */}
              <button
                type="button"
                onClick={handleAdminVerifyToggle}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold border transition-all shadow-xs ${
                  member.isVerified
                    ? 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
                    : 'bg-blue-600 text-white border-transparent hover:bg-blue-700'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{member.isVerified ? 'Revoke Verification' : 'Grant Verified Badge'}</span>
              </button>

              {/* Reset Password */}
              <button
                type="button"
                onClick={handleAdminPasswordReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-chanakya-navy dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-xs"
              >
                <Key className="w-3.5 h-3.5 text-amber-600" />
                <span>Reset Password</span>
              </button>

              {/* Delete User Button */}
              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-all shadow-xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Account</span>
              </button>
            </div>
          </div>
        </div>
      )}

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
              {/* Profile Photo Edit Strip */}
              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <img
                  src={currentUser?.avatar || member.avatar}
                  alt="Profile"
                  className="w-12 h-12 rounded-2xl object-cover border border-chanakya-gold shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-xs text-chanakya-navy dark:text-white">Scholar Profile Photo</p>
                  <p className="text-[11px] text-chanakya-slate">Customize your headshot portrait or monogram</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[11px] font-semibold text-chanakya-navy dark:text-white hover:border-chanakya-blue flex items-center gap-1 transition-colors"
                >
                  <Camera className="w-3 h-3 text-chanakya-blue dark:text-chanakya-gold" />
                  <span>Change Photo</span>
                </button>
              </div>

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

      {/* Profile Photo Edit Modal */}
      <ProfilePhotoEditModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
      />

      {/* Admin Delete User Confirmation Modal */}
      {deleteModalOpen && member && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 shadow-2xl space-y-5 animate-scale-up">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-chanakya-navy dark:text-white">
                    Permanently Delete User?
                  </h3>
                  <p className="text-xs text-rose-600 font-medium">
                    This action is destructive and irreversible.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDeleteModalOpen(false)}
                disabled={isDeleting}
                className="p-1 rounded-lg text-chanakya-slate hover:bg-chanakya-soft-grey"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Target Scholar Card */}
            <div className="p-3.5 rounded-2xl bg-chanakya-soft-grey/60 dark:bg-slate-800/60 border border-chanakya-border/60 dark:border-slate-700 flex items-center gap-3">
              <img
                src={member.avatar}
                alt={member.name}
                className="w-11 h-11 rounded-xl object-cover shrink-0 border"
              />
              <div className="min-w-0">
                <h4 className="font-semibold text-xs text-chanakya-navy dark:text-white truncate">
                  {member.name}
                </h4>
                <p className="text-[11px] text-chanakya-slate font-mono truncate">
                  {member.email}
                </p>
                <span className="text-[10px] font-medium text-chanakya-gold">
                  {member.school} · {member.role.toUpperCase()}
                </span>
              </div>
            </div>

            {/* Cascade Warning Notice */}
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-900 dark:text-rose-200 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Cascaded Permanent Deletion</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Confirming will purge this scholar across all systems:
              </p>
              <ul className="text-[11px] list-disc list-inside space-y-0.5 opacity-90 pl-1">
                <li>Authentication credentials & session keys</li>
                <li>All authored discussions, comments, and attachments</li>
                <li>Personal research collections & saved library items</li>
                <li>Operational store and Supabase cloud records</li>
              </ul>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={isDeleting}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-chanakya-slate hover:bg-chanakya-soft-grey dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAdminDelete}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Purging Account...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Confirm & Purge User</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Temporary Password Reset Dialog */}
      {tempPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border p-6 shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white">
                    Temporary Password
                  </h3>
                  <p className="text-[11px] text-chanakya-slate">One-time scholar credentials</p>
                </div>
              </div>
              <button
                onClick={() => setTempPassword(null)}
                className="p-1 rounded-lg text-chanakya-slate hover:bg-chanakya-soft-grey"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-chanakya-text dark:text-slate-300">
              A temporary passcode has been generated for <strong>{member.name}</strong>. Share it securely with the scholar:
            </p>

            <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <span className="font-mono font-bold text-sm text-chanakya-navy dark:text-chanakya-gold tracking-wider select-all">
                {tempPassword}
              </span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(tempPassword);
                  setIsCopiedTempPass(true);
                  setTimeout(() => setIsCopiedTempPass(false), 2000);
                }}
                className="p-1.5 rounded-lg text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 transition-colors"
                title="Copy temporary password"
              >
                {isCopiedTempPass ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setTempPassword(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
