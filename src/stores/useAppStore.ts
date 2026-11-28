import { useState, useEffect } from 'react';
import { 
  UserProfile, 
  UserRole, 
  UniversitySchool,
  ResearchPaper, 
  CommunityPost, 
  Collection, 
  TopicTrend, 
  FlaggedItem, 
  PlatformNotification, 
  AssistantConversation,
  PostComment,
  CommentReply,
  UniversityAnnouncement
} from '../types';
import { 
  MOCK_MEMBERS, 
  MOCK_PAPERS, 
  MOCK_POSTS, 
  MOCK_COLLECTIONS, 
  MOCK_TOPIC_TRENDS, 
  MOCK_NOTIFICATIONS, 
  MOCK_FLAGGED_ITEMS, 
  MOCK_CONVERSATIONS,
  OFFICIAL_ANNOUNCEMENTS
} from '../mock-data';
import { api } from '../services/api';

interface AppState {
  currentUser: UserProfile | null;
  theme: 'light' | 'dark';
  papers: ResearchPaper[];
  posts: CommunityPost[];
  members: UserProfile[];
  collections: Collection[];
  trends: TopicTrend[];
  notifications: PlatformNotification[];
  flaggedItems: FlaggedItem[];
  conversations: AssistantConversation[];
  activeConversationId: string;
  announcements: UniversityAnnouncement[];
  followedTopics: string[];
}

const STORAGE_KEYS = {
  CURRENT_USER: 'crc_current_user',
  THEME: 'crc_theme',
  PAPERS: 'crc_papers',
  POSTS: 'crc_posts',
  MEMBERS: 'crc_members',
  COLLECTIONS: 'crc_collections',
  TRENDS: 'crc_trends',
  NOTIFICATIONS: 'crc_notifications',
  FLAGGED_ITEMS: 'crc_flagged_items',
  CONVERSATIONS: 'crc_conversations',
  ACTIVE_CONV: 'crc_active_conv',
  ANNOUNCEMENTS: 'crc_announcements',
  FOLLOWED_TOPICS: 'crc_followed_topics',
};

// Safe JSON parser
function getStorage<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    return defaultValue;
  }
}

function setStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Failed to save to localStorage', e);
  }
}

// Global listeners for reactive updates across components without heavy libraries
type Listener = () => void;
const listeners = new Set<Listener>();

function getInitialAuthenticatedUser(): UserProfile | null {
  try {
    const token = localStorage.getItem('crc_auth_token');
    const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (token && saved) {
      return JSON.parse(saved) as UserProfile;
    }
  } catch {
    // ignore invalid JSON
  }
  return null;
}

// Initialize in-memory state cleanly (no default unauthenticated demo persona)
let globalState: AppState = {
  currentUser: getInitialAuthenticatedUser(),
  theme: (getStorage<string>(STORAGE_KEYS.THEME, 'light') as 'light' | 'dark'),
  papers: getStorage<ResearchPaper[]>(STORAGE_KEYS.PAPERS, MOCK_PAPERS),
  posts: getStorage<CommunityPost[]>(STORAGE_KEYS.POSTS, MOCK_POSTS),
  members: getStorage<UserProfile[]>(STORAGE_KEYS.MEMBERS, MOCK_MEMBERS),
  collections: getStorage<Collection[]>(STORAGE_KEYS.COLLECTIONS, MOCK_COLLECTIONS),
  trends: getStorage<TopicTrend[]>(STORAGE_KEYS.TRENDS, MOCK_TOPIC_TRENDS),
  notifications: getStorage<PlatformNotification[]>(STORAGE_KEYS.NOTIFICATIONS, MOCK_NOTIFICATIONS),
  flaggedItems: getStorage<FlaggedItem[]>(STORAGE_KEYS.FLAGGED_ITEMS, MOCK_FLAGGED_ITEMS),
  conversations: getStorage<AssistantConversation[]>(STORAGE_KEYS.CONVERSATIONS, MOCK_CONVERSATIONS),
  activeConversationId: getStorage<string>(STORAGE_KEYS.ACTIVE_CONV, 'conv-1'),
  announcements: getStorage<UniversityAnnouncement[]>(STORAGE_KEYS.ANNOUNCEMENTS, OFFICIAL_ANNOUNCEMENTS),
  followedTopics: getStorage<string[]>(STORAGE_KEYS.FOLLOWED_TOPICS, []),
};

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function mapBackendPost(r: any, viewerId?: string): CommunityPost {
  return {
    id: r.id,
    authorId: r.author_id || r.author?.id || 'usr-faculty-001',
    authorName: r.authorName || r.author?.name || 'Chanakya Scholar',
    authorRole: r.authorRole || r.author?.role || 'researcher',
    authorDept: r.authorDept || r.author?.department || 'Computer Science & Engineering',
    authorAvatar: r.authorAvatar || r.author?.avatar || '',
    school: r.school || 'School of Engineering',
    createdAt: r.createdAt || r.created_at || 'Recent',
    title: r.title || '',
    content: r.content || '',
    contentType: r.contentType || 'discussion',
    tags: Array.isArray(r.tags) ? r.tags : [],
    images: r.images || [],
    attachedPaperId: r.attached_paper_id || r.attachedPaperId,
    externalLink: r.external_link || r.externalLink,
    upvotes: Number(r.upvotes || 0),
    shares: Number(r.shares ?? r.shares_count ?? 0),
    hasUpvoted: typeof r.hasUpvoted === 'boolean'
      ? r.hasUpvoted
      : (Array.isArray(r.upvoted_by) && viewerId ? r.upvoted_by.includes(viewerId) : false),
    comments: Array.isArray(r.comments) ? r.comments : [],
  };
}

function mergePostsIntoStore(incomingPosts: CommunityPost[]) {
  const existingMap = new Map(globalState.posts.map((p) => [p.id, p]));
  incomingPosts.forEach((ip) => {
    const existing = existingMap.get(ip.id);
    if (existing) {
      existingMap.set(ip.id, {
        ...ip,
        hasUpvoted: typeof existing.hasUpvoted === 'boolean' ? existing.hasUpvoted : ip.hasUpvoted,
        isSaved: typeof existing.isSaved === 'boolean' ? existing.isSaved : ip.isSaved,
        shares: Math.max(Number(existing.shares || 0), Number(ip.shares || 0)),
        upvotes: typeof existing.upvotes === 'number' && existing.hasUpvoted !== ip.hasUpvoted ? existing.upvotes : ip.upvotes,
        comments: existing.comments && existing.comments.length > (ip.comments?.length || 0) ? existing.comments : (ip.comments || []),
      });
    } else {
      existingMap.set(ip.id, ip);
    }
  });
  globalState.posts = Array.from(existingMap.values());
  setStorage(STORAGE_KEYS.POSTS, globalState.posts);
  notifyListeners();
}

function mergePapersIntoStore(incomingPapers: ResearchPaper[], markMissingSavedFalse = false) {
  const existingMap = new Map(globalState.papers.map((p) => [p.id, p]));
  incomingPapers.forEach((ip) => {
    const existing = existingMap.get(ip.id);
    if (existing) {
      const savedFlag = markMissingSavedFalse
        ? Boolean(ip.isSaved)
        : Boolean(existing.isSaved || ip.isSaved);
      existingMap.set(ip.id, {
        ...existing,
        ...ip,
        isSaved: savedFlag,
        notes: existing.notes ?? ip.notes,
        savedByCount: Math.max(Number(existing.savedByCount || 0), Number(ip.savedByCount || 0)),
      });
    } else {
      existingMap.set(ip.id, ip);
    }
  });
  globalState.papers = Array.from(existingMap.values());
  setStorage(STORAGE_KEYS.PAPERS, globalState.papers);
  notifyListeners();
}

// Hydrate canonical papers and announcements live from backend API
let hasHydrated = false;
async function hydrateFromBackend() {
  if (hasHydrated) return;
  hasHydrated = true;
  try {
    const livePapers = await api.getPapers({ limit: 600 });
    if (livePapers && livePapers.length > 0) {
      const mapped: ResearchPaper[] = livePapers.map((p) => ({
        id: p.id,
        title: p.title,
        abstract: p.abstract,
        authors: Array.isArray(p.authors) ? p.authors : ['Faculty Researcher'],
        school: (p.school as any) || (p.department as any) || 'School of Mathematics and Natural Sciences',
        department: p.department || 'Physics & Natural Sciences',
        publicationYear: p.year || 2024,
        source: (p.primary_source as any) || 'University Repository',
        sources: p.sources || [p.primary_source || 'University Repository'],
        citationCount: p.citation_count || 0,
        savedByCount: p.saved_by_count || 0,
        isSaved: false,
        url: p.pdf_url || (p.doi ? `https://doi.org/${p.doi}` : undefined),
        doi: p.doi,
        primaryTopic: p.primary_topic || (Array.isArray(p.tags) && p.tags[0]) || 'Multidisciplinary Research',
        keywords: p.tags || ['Structural Biology', 'Data Mining', 'Indian Knowledge Systems'],
        addedDate: p.created_at ? p.created_at.split('T')[0] : '2026-11-20',
        journalOrConference: 'Chanakya University Research Repository'
      }));
      mergePapersIntoStore(mapped);
    }
  } catch (e) {
    console.warn('[Hydration] Backend offline, falling back to local dataset');
  }

  try {
    const liveAnnouncements = await api.getAnnouncements();
    if (liveAnnouncements && liveAnnouncements.length > 0) {
      globalState.announcements = liveAnnouncements;
      setStorage(STORAGE_KEYS.ANNOUNCEMENTS, liveAnnouncements);
      notifyListeners();
    }
  } catch (e) {
    console.warn('[Hydration] Backend announcements fetch skipped, using cached/mock');
  }

  try {
    const livePosts = await api.getPosts('latest');
    if (Array.isArray(livePosts) && livePosts.length > 0) {
      const mappedPosts = livePosts.map((r: any) => mapBackendPost(r, globalState.currentUser?.id));
      mergePostsIntoStore(mappedPosts);
    }
  } catch (e) {
    console.warn('[Hydration] Backend posts fetch skipped, using cached/mock');
  }

  try {
    const liveMembers = await api.getMembers(300);
    if (Array.isArray(liveMembers) && liveMembers.length > 0) {
      const existingMemberMap = new Map(globalState.members.map((m) => [m.id, m]));
      const mappedMembers: UserProfile[] = liveMembers.map((m: any) => {
        const existing = existingMemberMap.get(m.id);
        return {
          id: m.id,
          name: m.name || existing?.name || 'Chanakya Scholar',
          email: m.email || existing?.email || `${m.id}@chanakyauniversity.edu.in`,
          role: m.role || existing?.role || 'faculty',
          school: (m.school as UniversitySchool) || existing?.school || 'School of Engineering',
          department: m.department || existing?.department || 'Computer Science & Engineering',
          designationOrProgram: m.designation || existing?.designationOrProgram || 'Faculty & Scholar',
          avatar:
            m.avatar ||
            existing?.avatar ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(m.name || 'CU')}&background=002561&color=fff`,
          bio: m.bio || existing?.bio || `${m.designation || 'Scholar'} · ${m.department || 'Chanakya University'}`,
          personalWebsite: m.personal_website || existing?.personalWebsite,
          joinedDate: m.joined_date || existing?.joinedDate || '2026-11-22',
          researchInterests: Array.isArray(m.research_interests) ? m.research_interests : (existing?.researchInterests || []),
          publicationCount: Number(m.publications_count ?? existing?.publicationCount ?? 0),
          citationCount: existing?.citationCount ?? 0,
          followersCount: Number(m.followers_count ?? existing?.followersCount ?? 0),
          followingCount: existing?.followingCount ?? 0,
          isFollowing: existing?.isFollowing ?? false,
          status: m.status || existing?.status || 'active',
          isVerified: m.is_verified ?? existing?.isVerified ?? true,
        };
      });
      globalState.members = mappedMembers;
      setStorage(STORAGE_KEYS.MEMBERS, mappedMembers);
      notifyListeners();
    }
  } catch (e) {
    console.warn('[Hydration] Backend members fetch skipped, using cached/mock');
  }

  if (api.getToken()) {
    try {
      const me = await api.getMe();
      if (me && me.id) {
        const existingMeMember = globalState.members.find(
          (m) => m.id === me.id || m.email.toLowerCase() === String(me.email || '').toLowerCase()
        );
        const mappedUser: UserProfile = {
          id: me.id,
          name: me.name || existingMeMember?.name || 'University Member',
          email: me.email,
          role: me.role,
          school: (me.school as UniversitySchool) || existingMeMember?.school || 'School of Engineering',
          department: me.department || existingMeMember?.department || 'Computer Science & Engineering',
          designationOrProgram:
            me.designation || existingMeMember?.designationOrProgram || `${me.role} Scholar`,
          avatar:
            me.avatar ||
            existingMeMember?.avatar ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(me.name || 'CU')}&background=002561&color=fff`,
          bio: me.bio || existingMeMember?.bio || '',
          joinedDate: existingMeMember?.joinedDate || '2026-11-22',
          researchInterests: me.research_interests || existingMeMember?.researchInterests || [],
          publicationCount: me.publications_count ?? existingMeMember?.publicationCount ?? 0,
          citationCount: existingMeMember?.citationCount ?? 0,
          followersCount: existingMeMember?.followersCount ?? 0,
          followingCount: existingMeMember?.followingCount ?? 0,
          status: 'active',
          isVerified: me.email_verified ?? true,
        };
        globalState.currentUser = mappedUser;
        setStorage(STORAGE_KEYS.CURRENT_USER, mappedUser);
        notifyListeners();

        // Hydrate user's saved library flags from backend
        api.getLibrary()
          .then((libRes) => {
            if (Array.isArray(libRes?.papers)) {
              const savedIds = new Set(libRes.papers.map((p: any) => p.id));
              globalState.papers = globalState.papers.map((p) => ({
                ...p,
                isSaved: savedIds.has(p.id) || Boolean(p.isSaved),
              }));
              setStorage(STORAGE_KEYS.PAPERS, globalState.papers);
              notifyListeners();
            }
          })
          .catch(() => {});
      }
    } catch {
      // Invalid or expired JWT: clear stale local session
      api.clearTokens();
      globalState.currentUser = null;
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      notifyListeners();
    }
  }
}

// Trigger initial hydration
setTimeout(() => hydrateFromBackend(), 100);

export function useAppStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const update = () => setTick((t) => t + 1);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  // Actions
  const setCurrentUser = (user: UserProfile | null) => {
    globalState.currentUser = user;
    if (user) {
      setStorage(STORAGE_KEYS.CURRENT_USER, user);
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
    notifyListeners();
  };

  const setAuthSession = (backendUser: any, accessToken?: string) => {
    if (accessToken) {
      api.setToken(accessToken);
    }
    const existingMember = globalState.members.find(
      (m) => m.id === backendUser.id || m.email.toLowerCase() === String(backendUser.email || '').toLowerCase()
    );
    const profile: UserProfile = {
      id: backendUser.id,
      name: backendUser.name || existingMember?.name || 'University Member',
      email: backendUser.email,
      role: backendUser.role,
      school: (backendUser.school as UniversitySchool) || existingMember?.school || 'School of Engineering',
      department: backendUser.department || existingMember?.department || 'Computer Science & Engineering',
      designationOrProgram:
        backendUser.designation || existingMember?.designationOrProgram || `${backendUser.role} Scholar`,
      avatar:
        backendUser.avatar ||
        existingMember?.avatar ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(backendUser.name || 'CU')}&background=002561&color=fff`,
      bio: backendUser.bio || existingMember?.bio || '',
      joinedDate: existingMember?.joinedDate || new Date().toISOString().split('T')[0],
      researchInterests: backendUser.research_interests || existingMember?.researchInterests || [],
      publicationCount: backendUser.publications_count ?? existingMember?.publicationCount ?? 0,
      citationCount: existingMember?.citationCount ?? 0,
      followersCount: existingMember?.followersCount ?? 0,
      followingCount: existingMember?.followingCount ?? 0,
      status: 'active',
      isVerified: backendUser.email_verified ?? true,
    };
    setCurrentUser(profile);
    return profile;
  };

  const logout = async () => {
    await api.logout();
    setCurrentUser(null);
  };

  const toggleTheme = () => {
    const next = globalState.theme === 'light' ? 'dark' : 'light';
    globalState.theme = next;
    setStorage(STORAGE_KEYS.THEME, next);
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    notifyListeners();
  };

  const toggleSavePaper = (paperId: string) => {
    let nextSaved = false;
    globalState.papers = globalState.papers.map((paper) => {
      if (paper.id === paperId) {
        const isSaved = !paper.isSaved;
        nextSaved = isSaved;
        return {
          ...paper,
          isSaved,
          savedByCount: isSaved ? paper.savedByCount + 1 : Math.max(0, paper.savedByCount - 1),
        };
      }
      return paper;
    });
    setStorage(STORAGE_KEYS.PAPERS, globalState.papers);
    notifyListeners();

    if (api.getToken()) {
      const req = nextSaved ? api.savePaper(paperId) : api.unsavePaper(paperId);
      req
        .then((res: any) => {
          if (typeof res?.saved_by_count === 'number') {
            globalState.papers = globalState.papers.map((p) =>
              p.id === paperId ? { ...p, savedByCount: res.saved_by_count } : p
            );
            setStorage(STORAGE_KEYS.PAPERS, globalState.papers);
            notifyListeners();
          }
        })
        .catch(() => {});
    }
  };

  const updatePaperNotes = (paperId: string, notes: string) => {
    globalState.papers = globalState.papers.map((p) =>
      p.id === paperId ? { ...p, notes } : p
    );
    setStorage(STORAGE_KEYS.PAPERS, globalState.papers);
    notifyListeners();

    if (api.getToken()) {
      api.savePaperNotes(paperId, notes).catch(() => {});
    }
  };

  const addPaper = (paper: Omit<ResearchPaper, 'id' | 'savedByCount' | 'addedDate'> & { id?: string; savedByCount?: number }) => {
    const newId = paper.id || `paper-${Date.now()}`;
    const existingIdx = globalState.papers.findIndex((p) => p.id === newId);
    const newPaper: ResearchPaper = {
      ...paper,
      id: newId,
      savedByCount: paper.savedByCount ?? 1,
      isSaved: true,
      addedDate: new Date().toISOString().split('T')[0],
    };
    if (existingIdx >= 0) {
      globalState.papers = globalState.papers.map((p) => (p.id === newId ? { ...p, ...newPaper } : p));
    } else {
      globalState.papers = [newPaper, ...globalState.papers];
    }
    setStorage(STORAGE_KEYS.PAPERS, globalState.papers);
    notifyListeners();
    return newPaper;
  };

  const toggleFollowTopic = (topic: string) => {
    const cleanTopic = topic.trim();
    if (!cleanTopic) return;
    const isFollowed = globalState.followedTopics.some((t) => t.toLowerCase() === cleanTopic.toLowerCase());
    if (isFollowed) {
      globalState.followedTopics = globalState.followedTopics.filter((t) => t.toLowerCase() !== cleanTopic.toLowerCase());
      if (api.getToken()) {
        api.unfollowTopic(cleanTopic).catch(() => {});
      }
    } else {
      globalState.followedTopics = [...globalState.followedTopics, cleanTopic];
      if (api.getToken()) {
        api.followTopic(cleanTopic).catch(() => {});
      }
    }
    setStorage(STORAGE_KEYS.FOLLOWED_TOPICS, globalState.followedTopics);
    notifyListeners();
  };

  const toggleFollowMember = (memberId: string) => {
    globalState.members = globalState.members.map((mem) => {
      if (mem.id === memberId) {
        const isFollowing = !mem.isFollowing;
        return {
          ...mem,
          isFollowing,
          followersCount: isFollowing ? mem.followersCount + 1 : Math.max(0, mem.followersCount - 1),
        };
      }
      return mem;
    });
    setStorage(STORAGE_KEYS.MEMBERS, globalState.members);
    notifyListeners();
  };

  const toggleUpvotePost = (postId: string) => {
    let targetPost = globalState.posts.find((p) => p.id === postId);
    if (!targetPost) return;

    const hasUpvoted = !targetPost.hasUpvoted;
    globalState.posts = globalState.posts.map((post) => {
      if (post.id === postId) {
        return {
          ...post,
          hasUpvoted,
          upvotes: hasUpvoted ? post.upvotes + 1 : Math.max(0, post.upvotes - 1),
        };
      }
      return post;
    });
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();

    if (api.getToken()) {
      api.toggleUpvotePost(postId)
        .then((res) => {
          if (res && typeof res.upvotes === 'number') {
            globalState.posts = globalState.posts.map((p) =>
              p.id === postId
                ? {
                    ...p,
                    upvotes: res.upvotes,
                    hasUpvoted: typeof res.hasUpvoted === 'boolean' ? res.hasUpvoted : res.user_upvoted,
                  }
                : p
            );
            setStorage(STORAGE_KEYS.POSTS, globalState.posts);
            notifyListeners();
          }
        })
        .catch((err) => {
          console.warn('[Community] Toggle upvote sync failed:', err);
        });
    }
  };

  const syncPosts = (incomingPosts: CommunityPost[]) => {
    mergePostsIntoStore(incomingPosts);
  };

  const syncPapers = (incomingPapers: ResearchPaper[]) => {
    mergePapersIntoStore(incomingPapers);
  };

  const sharePost = (postId: string) => {
    globalState.posts = globalState.posts.map((post) => {
      if (post.id === postId) {
        return { ...post, shares: (post.shares || 0) + 1 };
      }
      return post;
    });
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();

    api.sharePost(postId)
      .then((res) => {
        if (res && typeof res.shares === 'number') {
          globalState.posts = globalState.posts.map((p) =>
            p.id === postId ? { ...p, shares: Math.max(p.shares || 0, res.shares) } : p
          );
          setStorage(STORAGE_KEYS.POSTS, globalState.posts);
          notifyListeners();
        }
      })
      .catch((err) => {
        console.warn('[Community] Share count sync skipped:', err);
      });
  };

  const toggleSavePost = (postId: string) => {
    globalState.posts = globalState.posts.map((post) => {
      if (post.id === postId) {
        return { ...post, isSaved: !post.isSaved };
      }
      return post;
    });
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();
  };

  const addPost = (postData: { 
    title: string; 
    content: string; 
    tags: string[]; 
    images?: any[];
    contentType?: any;
    attachedPaperId?: string; 
    externalLink?: string;
  }) => {
    if (!globalState.currentUser) return;
    const attachedPaper = postData.attachedPaperId ? globalState.papers.find(p => p.id === postData.attachedPaperId) : undefined;
    const newPost: CommunityPost = {
      id: `post-${Date.now()}`,
      authorId: globalState.currentUser.id,
      authorName: globalState.currentUser.name,
      authorRole: globalState.currentUser.role,
      authorAvatar: globalState.currentUser.avatar,
      authorDept: globalState.currentUser.department,
      school: globalState.currentUser.school,
      createdAt: 'Just now',
      title: postData.title,
      content: postData.content,
      tags: postData.tags,
      images: postData.images || [],
      contentType: postData.contentType,
      attachedPaperId: postData.attachedPaperId,
      attachedPaper,
      externalLink: postData.externalLink,
      upvotes: 1,
      hasUpvoted: true,
      comments: [],
    };
    globalState.posts = [newPost, ...globalState.posts];
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();
    return newPost;
  };

  const deletePost = (postId: string) => {
    globalState.posts = globalState.posts.filter((p) => p.id !== postId);
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();
  };

  const updatePost = (postId: string, updates: Partial<CommunityPost>) => {
    globalState.posts = globalState.posts.map((p) => {
      if (p.id === postId) {
        const attachedPaper = updates.attachedPaperId !== undefined
          ? (updates.attachedPaperId ? globalState.papers.find(paper => paper.id === updates.attachedPaperId) : undefined)
          : p.attachedPaper;
        return { ...p, ...updates, attachedPaper };
      }
      return p;
    });
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();
  };

  const reportPost = (postId: string, reason: string) => {
    const post = globalState.posts.find(p => p.id === postId);
    if (post) {
      const flagged: FlaggedItem = {
        id: `flag-${Date.now()}`,
        type: 'post',
        targetTitle: post.title,
        authorName: post.authorName,
        reportedBy: globalState.currentUser?.name || 'Anonymous',
        reason,
        timestamp: 'Just now',
        severity: 'medium',
        status: 'pending'
      };
      globalState.flaggedItems = [flagged, ...globalState.flaggedItems];
      setStorage(STORAGE_KEYS.FLAGGED_ITEMS, globalState.flaggedItems);
      
      globalState.posts = globalState.posts.map(p => p.id === postId ? { ...p, isReported: true } : p);
      setStorage(STORAGE_KEYS.POSTS, globalState.posts);
      notifyListeners();
    }
  };

  const addComment = (postId: string, content: string) => {
    const author = globalState.currentUser || {
      id: 'guest-scholar',
      name: 'Visiting Scholar',
      role: 'student' as UserRole,
      avatar: 'https://ui-avatars.com/api/?name=Visiting+Scholar&background=002561&color=fff',
      department: 'Academic Community Guest',
    };

    const newComment: PostComment = {
      id: `comm-${Date.now()}`,
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorAvatar: author.avatar,
      authorDept: author.department,
      content,
      timestamp: 'Just now',
      upvotes: 0,
      replies: [],
    };

    globalState.posts = globalState.posts.map((post) => {
      if (post.id === postId) {
        return {
          ...post,
          comments: [...(post.comments || []), newComment],
        };
      }
      return post;
    });
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();

    if (api.getToken()) {
      api.addPostComment(postId, content)
        .then((res) => {
          if (res?.comments && Array.isArray(res.comments)) {
            globalState.posts = globalState.posts.map((p) =>
              p.id === postId ? { ...p, comments: res.comments } : p
            );
            setStorage(STORAGE_KEYS.POSTS, globalState.posts);
            notifyListeners();
          }
        })
        .catch((err) => {
          console.warn('[Community] Add comment sync failed:', err);
        });
    }
  };

  const addReply = (postId: string, commentId: string, content: string) => {
    const author = globalState.currentUser || {
      id: 'guest-scholar',
      name: 'Visiting Scholar',
      role: 'student' as UserRole,
      avatar: 'https://ui-avatars.com/api/?name=Visiting+Scholar&background=002561&color=fff',
      department: 'Academic Community Guest',
    };

    const newReply: CommentReply = {
      id: `rep-${Date.now()}`,
      authorId: author.id,
      authorName: author.name,
      authorRole: author.role,
      authorAvatar: author.avatar,
      authorDept: author.department,
      content,
      timestamp: 'Just now',
      upvotes: 0,
    };

    globalState.posts = globalState.posts.map((post) => {
      if (post.id === postId) {
        return {
          ...post,
          comments: (post.comments || []).map((comm) => {
            if (comm.id === commentId) {
              return {
                ...comm,
                replies: [...(comm.replies || []), newReply],
              };
            }
            return comm;
          }),
        };
      }
      return post;
    });
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();

    if (api.getToken()) {
      api.addPostComment(postId, content, commentId)
        .then((res) => {
          if (res?.comments && Array.isArray(res.comments)) {
            globalState.posts = globalState.posts.map((p) =>
              p.id === postId ? { ...p, comments: res.comments } : p
            );
            setStorage(STORAGE_KEYS.POSTS, globalState.posts);
            notifyListeners();
          }
        })
        .catch((err) => {
          console.warn('[Community] Add reply sync failed:', err);
        });
    }
  };

  const deleteComment = (postId: string, commentId: string) => {
    globalState.posts = globalState.posts.map((post) => {
      if (post.id === postId) {
        const filteredComments = (post.comments || [])
          .filter((comm) => comm.id !== commentId)
          .map((comm) => ({
            ...comm,
            replies: (comm.replies || []).filter((rep) => rep.id !== commentId),
          }));
        return {
          ...post,
          comments: filteredComments,
        };
      }
      return post;
    });
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();

    if (api.getToken()) {
      api.deletePostComment(postId, commentId)
        .then((res) => {
          if (res?.comments && Array.isArray(res.comments)) {
            globalState.posts = globalState.posts.map((p) =>
              p.id === postId ? { ...p, comments: res.comments } : p
            );
            setStorage(STORAGE_KEYS.POSTS, globalState.posts);
            notifyListeners();
          }
        })
        .catch((err) => {
          console.warn('[Community] Delete comment sync failed:', err);
        });
    }
  };

  const createCollection = (title: string, description: string, isPrivate: boolean) => {
    const newCol: Collection = {
      id: `col-${Date.now()}`,
      title,
      description,
      isPrivate,
      paperIds: [],
      createdBy: globalState.currentUser?.name || 'Member',
      updatedAt: new Date().toISOString().split('T')[0],
    };
    globalState.collections = [newCol, ...globalState.collections];
    setStorage(STORAGE_KEYS.COLLECTIONS, globalState.collections);
    notifyListeners();
    return newCol;
  };

  const deleteCollection = (collectionId: string) => {
    globalState.collections = globalState.collections.filter(c => c.id !== collectionId);
    setStorage(STORAGE_KEYS.COLLECTIONS, globalState.collections);
    notifyListeners();
  };

  const addPaperToCollection = (collectionId: string, paperId: string) => {
    globalState.collections = globalState.collections.map((col) => {
      if (col.id === collectionId && !col.paperIds.includes(paperId)) {
        return { ...col, paperIds: [...col.paperIds, paperId], updatedAt: 'Today' };
      }
      return col;
    });
    setStorage(STORAGE_KEYS.COLLECTIONS, globalState.collections);
    notifyListeners();

    if (api.getToken()) {
      api.addPaperToCollection(collectionId, paperId).catch(() => {});
    }
  };

  const removePaperFromCollection = (collectionId: string, paperId: string) => {
    globalState.collections = globalState.collections.map((col) => {
      if (col.id === collectionId) {
        return { ...col, paperIds: col.paperIds.filter(id => id !== paperId) };
      }
      return col;
    });
    setStorage(STORAGE_KEYS.COLLECTIONS, globalState.collections);
    notifyListeners();

    if (api.getToken()) {
      api.removePaperFromCollection(collectionId, paperId).catch(() => {});
    }
  };

  // Assistant actions
  const setActiveConversationId = (id: string) => {
    globalState.activeConversationId = id;
    setStorage(STORAGE_KEYS.ACTIVE_CONV, id);
    notifyListeners();
  };

  const createNewConversation = () => {
    const newConv: AssistantConversation = {
      id: `conv-${Date.now()}`,
      title: 'New Scholarly Inquiry',
      updatedAt: 'Just now',
      messages: [
        {
          id: `msg-welcome-${Date.now()}`,
          sender: 'assistant',
          content: 'Hello! I am your Chanakya AI Research Assistant. You can ask me to summarize university papers, synthesize research across departments, explore external citations, or compare methodologies. What topic would you like to explore today?',
          timestamp: 'Just now'
        }
      ]
    };
    globalState.conversations = [newConv, ...globalState.conversations];
    globalState.activeConversationId = newConv.id;
    setStorage(STORAGE_KEYS.CONVERSATIONS, globalState.conversations);
    setStorage(STORAGE_KEYS.ACTIVE_CONV, newConv.id);
    notifyListeners();
    return newConv.id;
  };

  const sendAssistantMessage = (
    content: string,
    preferredProvider?: string,
    preferredModel?: string
  ) => {
    const activeConv = globalState.conversations.find(c => c.id === globalState.activeConversationId);
    if (!activeConv) return;

    const userMsg = {
      id: `msg-${Date.now()}`,
      sender: 'user' as const,
      content,
      timestamp: 'Just now'
    };

    const normalized = content.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const greetingSet = new Set([
      'hi', 'hii', 'hiii', 'hello', 'hey', 'heyy', 'hola', 'namaste', 'yo', 'sup',
      'good morning', 'good afternoon', 'good evening', 'how are you', 'whats up',
      'who are you', 'what can you do', 'help', 'thanks', 'thank you', 'bye', 'ok', 'okay'
    ]);
    const stopSet = new Set([
      'explain', 'summarize', 'compare', 'research', 'models', 'model', 'paper', 'papers',
      'chanakya', 'university', 'recent', 'developments', 'what', 'which', 'where', 'when',
      'with', 'from', 'about', 'that', 'this', 'have', 'here', 'show', 'tell', 'give', 'help'
    ]);
    const isCasual =
      greetingSet.has(normalized) ||
      (normalized.split(' ').length <= 3 &&
        ['hi', 'hii', 'hello', 'hey', 'thanks', 'bye'].includes(normalized.split(' ')[0]));

    const queryTokens = normalized
      .split(' ')
      .filter((w) => w.length >= 4 && !stopSet.has(w));

    const matchedPaper = !isCasual && queryTokens.length > 0
      ? globalState.papers.find((p) => {
          const blob = `${p.title} ${p.primaryTopic} ${p.keywords.join(' ')} ${p.abstract}`.toLowerCase();
          return queryTokens.some((tok) => blob.includes(tok));
        })
      : undefined;

    const fallbackCitations = matchedPaper
      ? [{
          id: `cit-${matchedPaper.id}`,
          number: 1,
          title: matchedPaper.title,
          authors: Array.isArray(matchedPaper.authors) ? matchedPaper.authors.join(', ') : 'Faculty Researcher',
          year: matchedPaper.publicationYear,
          source: `${matchedPaper.source} / ${matchedPaper.journalOrConference}`,
          retrievedPassage: matchedPaper.abstract.substring(0, 240) + '...',
          url: matchedPaper.url || `https://doi.org/${matchedPaper.doi}`
        }]
      : [];

    const fallbackText = isCasual
      ? `Hi! I'm your Chanakya University Research Assistant. Ask me any research, coding, or methodology question, or ask to explore our ${globalState.papers.length} indexed papers and ${globalState.members.length} scholars!`
      : matchedPaper
        ? `Based on Chanakya University's repository, **${matchedPaper.title}** [1] in **${matchedPaper.school}** examines methodology closely aligned with your query: ${matchedPaper.abstract.substring(0, 220)}...`
        : `I didn't find a direct paper match for "${content.trim()}" in the local cache — ask with topic keywords or connect online to synthesize with our free-tier AI models.`;

    const aiMsgId = `msg-ai-${Date.now()}`;
    const initialAiMsg = {
      id: aiMsgId,
      sender: 'assistant' as const,
      isPending: true,
      content: fallbackText,
      timestamp: 'Just now',
      citations: fallbackCitations
    };

    const updatedConv: AssistantConversation = {
      ...activeConv,
      title: activeConv.title === 'New Scholarly Inquiry' ? content.slice(0, 32) + (content.length > 32 ? '...' : '') : activeConv.title,
      updatedAt: 'Just now',
      messages: [...activeConv.messages, userMsg, initialAiMsg]
    };

    globalState.conversations = globalState.conversations.map(c => 
      c.id === updatedConv.id ? updatedConv : c
    );
    setStorage(STORAGE_KEYS.CONVERSATIONS, globalState.conversations);
    notifyListeners();

    // Call FastAPI Grounded RAG + Free-Tier LLM backend to replace pending bubble with live synthesis
    return api.askAssistant(content, activeConv.id, preferredProvider, preferredModel).then(res => {
      if (!res || !res.answer) return;
      const citations = (res.citations || []).map((c, idx) => ({
        id: `cit-${c.paper_id}`,
        number: idx + 1,
        title: c.title,
        authors: Array.isArray(c.authors) ? c.authors.join(', ') : 'Researcher',
        year: c.year,
        source: c.source,
        retrievedPassage:
          res.retrieved_passages?.find(p => p.paper_id === c.paper_id)?.text ||
          res.retrieved_passages?.[idx]?.text ||
          'Indexed in Chanakya Scholarly Library.',
        url: `https://doi.org/${c.doi}`
      }));

      const providerLabel =
        res.provider === 'google_gemini'
          ? `Gemini (${res.model})`
          : res.provider === 'groq_free'
            ? `Groq Free (${res.model})`
            : res.provider === 'openrouter_free'
              ? `OpenRouter Free (${res.model})`
              : res.provider === 'pollinations_free'
                ? `Pollinations Free AI (${res.model})`
                : `Chanakya AI`;

      const enrichedAiMsg = {
        id: aiMsgId,
        sender: 'assistant' as const,
        isPending: false,
        content: res.answer,
        timestamp: providerLabel,
        citations
      };

      globalState.conversations = globalState.conversations.map(c => {
        if (c.id === updatedConv.id) {
          return {
            ...c,
            messages: c.messages.map(m => m.id === aiMsgId ? enrichedAiMsg : m)
          };
        }
        return c;
      });
      setStorage(STORAGE_KEYS.CONVERSATIONS, globalState.conversations);
      notifyListeners();
    }).catch(() => {
      // Clear pending flag so offline conversational/fallback message renders cleanly
      globalState.conversations = globalState.conversations.map(c => {
        if (c.id === updatedConv.id) {
          return {
            ...c,
            messages: c.messages.map(m => m.id === aiMsgId ? { ...m, isPending: false } : m)
          };
        }
        return c;
      });
      setStorage(STORAGE_KEYS.CONVERSATIONS, globalState.conversations);
      notifyListeners();
    });
  };

  const clearActiveConversation = () => {
    globalState.conversations = globalState.conversations.map(c => {
      if (c.id === globalState.activeConversationId) {
        return {
          ...c,
          messages: [{
            id: `msg-reset-${Date.now()}`,
            sender: 'assistant',
            content: 'Conversation has been cleared. What would you like to investigate next?',
            timestamp: 'Just now'
          }]
        };
      }
      return c;
    });
    setStorage(STORAGE_KEYS.CONVERSATIONS, globalState.conversations);
    notifyListeners();
  };

  const markNotificationRead = (notifId: string) => {
    globalState.notifications = globalState.notifications.map(n => 
      n.id === notifId ? { ...n, isRead: true } : n
    );
    setStorage(STORAGE_KEYS.NOTIFICATIONS, globalState.notifications);
    notifyListeners();
  };

  const markAllNotificationsRead = () => {
    globalState.notifications = globalState.notifications.map(n => ({ ...n, isRead: true }));
    setStorage(STORAGE_KEYS.NOTIFICATIONS, globalState.notifications);
    notifyListeners();
  };

  const updateFlaggedStatus = (flagId: string, status: 'reviewed' | 'dismissed') => {
    globalState.flaggedItems = globalState.flaggedItems.map(f =>
      f.id === flagId ? { ...f, status } : f
    );
    setStorage(STORAGE_KEYS.FLAGGED_ITEMS, globalState.flaggedItems);
    notifyListeners();

    if (api.getToken()) {
      api.reviewModerationFlag(flagId, status === 'reviewed' ? 'APPROVE' : 'DISMISS').catch(() => {});
    }
  };

  const updateCurrentUserProfile = (updates: Partial<UserProfile>) => {
    if (!globalState.currentUser) return;
    const updated = { ...globalState.currentUser, ...updates };
    globalState.currentUser = updated;
    setStorage(STORAGE_KEYS.CURRENT_USER, updated);
    globalState.members = globalState.members.map(m => m.id === updated.id ? updated : m);
    setStorage(STORAGE_KEYS.MEMBERS, globalState.members);
    notifyListeners();
  };

  const deleteMember = async (memberId: string) => {
    try {
      await api.deleteUser(memberId);
    } catch (e) {
      console.warn('[Admin] Backend delete call failed, falling back to local state:', e);
    }
    globalState.members = globalState.members.filter(m => m.id !== memberId);
    globalState.posts = globalState.posts.filter(p => p.authorId !== memberId);
    setStorage(STORAGE_KEYS.MEMBERS, globalState.members);
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();
  };

  const updateMemberRole = async (memberId: string, role: UserRole) => {
    try {
      await api.updateUserRole(memberId, role);
    } catch (e) {
      console.warn('[Admin] Backend role update call failed:', e);
    }
    globalState.members = globalState.members.map(m => m.id === memberId ? { ...m, role } : m);
    if (globalState.currentUser?.id === memberId) {
      globalState.currentUser = { ...globalState.currentUser, role };
      setStorage(STORAGE_KEYS.CURRENT_USER, globalState.currentUser);
    }
    setStorage(STORAGE_KEYS.MEMBERS, globalState.members);
    notifyListeners();
  };

  const updateMemberStatus = async (memberId: string, status: 'active' | 'suspended' | 'pending') => {
    try {
      await api.updateUserStatus(memberId, status);
    } catch (e) {
      console.warn('[Admin] Backend status update call failed:', e);
    }
    globalState.members = globalState.members.map(m => m.id === memberId ? { ...m, status } : m);
    setStorage(STORAGE_KEYS.MEMBERS, globalState.members);
    notifyListeners();
  };

  const updateMemberVerification = async (memberId: string, isVerified: boolean) => {
    try {
      await api.updateUserVerification(memberId, isVerified);
    } catch (e) {
      console.warn('[Admin] Backend verification update call failed:', e);
    }
    globalState.members = globalState.members.map(m => m.id === memberId ? { ...m, isVerified } : m);
    setStorage(STORAGE_KEYS.MEMBERS, globalState.members);
    notifyListeners();
  };

  const fetchAnnouncements = async (category?: string, featuredOnly?: boolean) => {
    try {
      const data = await api.getAnnouncements(category, featuredOnly);
      if (data && data.length > 0) {
        globalState.announcements = data;
        setStorage(STORAGE_KEYS.ANNOUNCEMENTS, data);
        notifyListeners();
      }
    } catch (e) {
      console.warn('[Announcements] Live fetch failed, using stored:', e);
    }
  };

  const addAnnouncement = async (annData: Partial<UniversityAnnouncement>) => {
    let created: UniversityAnnouncement;
    try {
      created = await api.createAnnouncement(annData);
    } catch (e) {
      console.warn('[Admin] Backend announcement creation failed, using local fallback:', e);
      created = {
        id: `ann-${Date.now()}`,
        university_id: 'univ-chanakya-01',
        title: annData.title || 'Untitled University Announcement',
        category: annData.category || 'Campus Milestone',
        content: annData.content || '',
        excerpt: annData.excerpt || annData.content?.slice(0, 160) || '',
        published_date: annData.published_date || new Date().toISOString().split('T')[0],
        source_url: annData.source_url || 'https://chanakyauniversity.edu.in',
        cover_image: annData.cover_image || '/chanakya-college.png',
        images: annData.images || [],
        author_name: globalState.currentUser?.name || 'Office of University Communications',
        author_role: 'Institutional Administrator',
        is_featured: !!annData.is_featured,
        is_active: true,
        verification_status: 'VERIFIED_OFFICIAL'
      };
    }
    globalState.announcements = [created, ...globalState.announcements];
    setStorage(STORAGE_KEYS.ANNOUNCEMENTS, globalState.announcements);
    notifyListeners();
    return created;
  };

  const updateAnnouncement = async (id: string, updates: Partial<UniversityAnnouncement>) => {
    try {
      await api.updateAnnouncement(id, updates);
    } catch (e) {
      console.warn('[Admin] Backend announcement update failed:', e);
    }
    globalState.announcements = globalState.announcements.map(a => 
      a.id === id ? { ...a, ...updates } : a
    );
    setStorage(STORAGE_KEYS.ANNOUNCEMENTS, globalState.announcements);
    notifyListeners();
  };

  const deleteAnnouncement = async (id: string) => {
    try {
      await api.deleteAnnouncement(id);
    } catch (e) {
      console.warn('[Admin] Backend announcement delete failed:', e);
    }
    globalState.announcements = globalState.announcements.filter(a => a.id !== id);
    setStorage(STORAGE_KEYS.ANNOUNCEMENTS, globalState.announcements);
    notifyListeners();
  };

  const syncOfficialNews = async () => {
    try {
      const res = await api.syncOfficialNews();
      const freshAnnouncements = await api.getAnnouncements();
      if (freshAnnouncements && freshAnnouncements.length > 0) {
        globalState.announcements = freshAnnouncements;
        setStorage(STORAGE_KEYS.ANNOUNCEMENTS, freshAnnouncements);
        notifyListeners();
      }
      return res;
    } catch (e) {
      console.warn('[Sync] Official news sync failed:', e);
      throw e;
    }
  };

  return {
    ...globalState,
    setCurrentUser,
    setAuthSession,
    logout,
    toggleTheme,
    toggleSavePaper,
    syncPapers,
    updatePaperNotes,
    addPaper,
    toggleFollowTopic,
    toggleFollowMember,
    toggleUpvotePost,
    toggleSavePost,
    sharePost,
    syncPosts,
    addPost,
    updatePost,
    deletePost,
    reportPost,
    addComment,
    addReply,
    deleteComment,
    createCollection,
    deleteCollection,
    addPaperToCollection,
    removePaperFromCollection,
    setActiveConversationId,
    createNewConversation,
    sendAssistantMessage,
    clearActiveConversation,
    markNotificationRead,
    markAllNotificationsRead,
    updateFlaggedStatus,
    updateCurrentUserProfile,
    deleteMember,
    updateMemberRole,
    updateMemberStatus,
    updateMemberVerification,
    fetchAnnouncements,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    syncOfficialNews,
    hydrateFromBackend,
  };
}
