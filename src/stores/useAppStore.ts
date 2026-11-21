import { useState, useEffect } from 'react';
import { 
  UserProfile, 
  UserRole, 
  ResearchPaper, 
  CommunityPost, 
  Collection, 
  TopicTrend, 
  FlaggedItem, 
  PlatformNotification, 
  AssistantConversation,
  PostComment,
  CommentReply
} from '../types';
import { 
  DEMO_USERS, 
  MOCK_MEMBERS, 
  MOCK_PAPERS, 
  MOCK_POSTS, 
  MOCK_COLLECTIONS, 
  MOCK_TOPIC_TRENDS, 
  MOCK_NOTIFICATIONS, 
  MOCK_FLAGGED_ITEMS, 
  MOCK_CONVERSATIONS 
} from '../mock-data';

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

// Initialize in-memory state
let globalState: AppState = {
  currentUser: getStorage<UserProfile | null>(STORAGE_KEYS.CURRENT_USER, DEMO_USERS.student),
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
};

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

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
  const setCurrentUser = (roleOrUser: UserRole | UserProfile | null) => {
    if (typeof roleOrUser === 'string') {
      globalState.currentUser = DEMO_USERS[roleOrUser] || null;
    } else {
      globalState.currentUser = roleOrUser;
    }
    setStorage(STORAGE_KEYS.CURRENT_USER, globalState.currentUser);
    notifyListeners();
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
    globalState.papers = globalState.papers.map((paper) => {
      if (paper.id === paperId) {
        const isSaved = !paper.isSaved;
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
  };

  const updatePaperNotes = (paperId: string, notes: string) => {
    globalState.papers = globalState.papers.map((p) => 
      p.id === paperId ? { ...p, notes } : p
    );
    setStorage(STORAGE_KEYS.PAPERS, globalState.papers);
    notifyListeners();
  };

  const addPaper = (paper: Omit<ResearchPaper, 'id' | 'savedByCount' | 'addedDate'>) => {
    const newPaper: ResearchPaper = {
      ...paper,
      id: `paper-${Date.now()}`,
      savedByCount: 1,
      isSaved: true,
      addedDate: new Date().toISOString().split('T')[0],
    };
    globalState.papers = [newPaper, ...globalState.papers];
    setStorage(STORAGE_KEYS.PAPERS, globalState.papers);
    notifyListeners();
    return newPaper;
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
    globalState.posts = globalState.posts.map((post) => {
      if (post.id === postId) {
        const hasUpvoted = !post.hasUpvoted;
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

  const addPost = (postData: { title: string; content: string; tags: string[]; attachedPaperId?: string; externalLink?: string }) => {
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
    if (!globalState.currentUser) return;
    const newComment: PostComment = {
      id: `comm-${Date.now()}`,
      authorId: globalState.currentUser.id,
      authorName: globalState.currentUser.name,
      authorRole: globalState.currentUser.role,
      authorAvatar: globalState.currentUser.avatar,
      authorDept: globalState.currentUser.department,
      content,
      timestamp: 'Just now',
      upvotes: 0,
      replies: [],
    };

    globalState.posts = globalState.posts.map((post) => {
      if (post.id === postId) {
        return {
          ...post,
          comments: [...post.comments, newComment],
        };
      }
      return post;
    });
    setStorage(STORAGE_KEYS.POSTS, globalState.posts);
    notifyListeners();
  };

  const addReply = (postId: string, commentId: string, content: string) => {
    if (!globalState.currentUser) return;
    const newReply: CommentReply = {
      id: `rep-${Date.now()}`,
      authorId: globalState.currentUser.id,
      authorName: globalState.currentUser.name,
      authorRole: globalState.currentUser.role,
      authorAvatar: globalState.currentUser.avatar,
      authorDept: globalState.currentUser.department,
      content,
      timestamp: 'Just now',
      upvotes: 0,
    };

    globalState.posts = globalState.posts.map((post) => {
      if (post.id === postId) {
        return {
          ...post,
          comments: post.comments.map((comm) => {
            if (comm.id === commentId) {
              return {
                ...comm,
                replies: [...comm.replies, newReply],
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

  const sendAssistantMessage = (content: string) => {
    const activeConv = globalState.conversations.find(c => c.id === globalState.activeConversationId);
    if (!activeConv) return;

    const userMsg = {
      id: `msg-${Date.now()}`,
      sender: 'user' as const,
      content,
      timestamp: 'Just now'
    };

    // Auto-synthesize smart research response with real citations from our corpus
    const matchedPaper = globalState.papers.find(p => 
      content.toLowerCase().includes('drug') || 
      content.toLowerCase().includes('bio') || 
      content.toLowerCase().includes('graph') ||
      content.toLowerCase().includes('privacy') ||
      content.toLowerCase().includes('quantum')
    ) || globalState.papers[0];

    const aiMsg = {
      id: `msg-ai-${Date.now()}`,
      sender: 'assistant' as const,
      content: `Based on Chanakya University's indexed research repository and affiliated scholarly archives, here is an analytical breakdown of your query:\n\n### Key Research Insights:\n- **Methodological Innovation**: The primary investigated methodology leverages **${matchedPaper.title}** [1], demonstrating robust empirical metrics.\n- **Departmental Synergy**: Contributions from **${matchedPaper.school}** (${matchedPaper.department}) emphasize interdisciplinary data validation.\n- **Open Science Availability**: Preprints and benchmark models are accessible via **${matchedPaper.source}** and institutional open repository vaults.\n\n*Would you like me to formulate a comparative table with complementary papers or extract methodology notes for your literature review?*`,
      timestamp: 'Just now',
      citations: [
        {
          id: `cit-${matchedPaper.id}`,
          number: 1,
          title: matchedPaper.title,
          authors: matchedPaper.authors.join(', '),
          year: matchedPaper.publicationYear,
          source: `${matchedPaper.source} / ${matchedPaper.journalOrConference}`,
          retrievedPassage: matchedPaper.abstract.substring(0, 240) + '...',
          url: matchedPaper.url || `https://doi.org/${matchedPaper.doi}`
        }
      ]
    };

    const updatedConv: AssistantConversation = {
      ...activeConv,
      title: activeConv.title === 'New Scholarly Inquiry' ? content.slice(0, 32) + '...' : activeConv.title,
      updatedAt: 'Just now',
      messages: [...activeConv.messages, userMsg, aiMsg]
    };

    globalState.conversations = globalState.conversations.map(c => 
      c.id === updatedConv.id ? updatedConv : c
    );
    setStorage(STORAGE_KEYS.CONVERSATIONS, globalState.conversations);
    notifyListeners();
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

  return {
    ...globalState,
    setCurrentUser,
    toggleTheme,
    toggleSavePaper,
    updatePaperNotes,
    addPaper,
    toggleFollowMember,
    toggleUpvotePost,
    toggleSavePost,
    addPost,
    deletePost,
    reportPost,
    addComment,
    addReply,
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
  };
}
