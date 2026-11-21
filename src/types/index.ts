export type UserRole = 'student' | 'faculty' | 'researcher' | 'admin';

export type UniversitySchool = 
  | 'School of Engineering'
  | 'School of Biosciences'
  | 'School of Management Sciences'
  | 'School of Mathematics and Natural Sciences'
  | 'School of Law, Governance and Public Policy'
  | 'School of Arts, Humanities and Social Sciences';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  school: UniversitySchool;
  department: string;
  avatar: string;
  designationOrProgram: string;
  bio: string;
  joinedDate: string;
  researchInterests: string[];
  publicationCount: number;
  citationCount: number;
  hIndex?: number;
  studentId?: string;
  facultyId?: string;
  semester?: string;
  personalWebsite?: string;
  followersCount: number;
  followingCount: number;
  isFollowing?: boolean;
}

export type PaperSource = 'arXiv' | 'OpenAlex' | 'Semantic Scholar' | 'Curated RSS' | 'University Repository';

export interface ResearchPaper {
  id: string;
  title: string;
  authors: string[];
  publicationYear: number;
  journalOrConference: string;
  abstract: string;
  doi?: string;
  arxivId?: string;
  source: PaperSource;
  sources?: PaperSource[]; // when merged
  keywords: string[];
  citationCount: number;
  savedByCount: number;
  isSaved?: boolean;
  school: UniversitySchool;
  department: string;
  primaryTopic: string;
  url?: string;
  addedDate: string;
  notes?: string;
  savedInCollections?: string[];
}

export interface Collection {
  id: string;
  title: string;
  description: string;
  paperIds: string[];
  isPrivate: boolean;
  createdBy: string;
  updatedAt: string;
}

export interface CommentReply {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorAvatar: string;
  authorDept: string;
  content: string;
  timestamp: string;
  upvotes: number;
  hasUpvoted?: boolean;
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorAvatar: string;
  authorDept: string;
  content: string;
  timestamp: string;
  upvotes: number;
  hasUpvoted?: boolean;
  replies: CommentReply[];
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorAvatar: string;
  authorDept: string;
  school: UniversitySchool;
  createdAt: string;
  title: string;
  content: string;
  tags: string[];
  attachedPaperId?: string;
  attachedPaper?: ResearchPaper;
  externalLink?: string;
  upvotes: number;
  hasUpvoted?: boolean;
  isSaved?: boolean;
  isReported?: boolean;
  comments: PostComment[];
}

export interface SearchFilters {
  query: string;
  mode: 'keyword' | 'semantic';
  school?: string;
  department?: string;
  researchArea?: string;
  year?: string;
  source?: string;
  sort: 'relevance' | 'newest' | 'saved' | 'citations';
}

export interface RecommendationItem {
  id: string;
  type: 'paper' | 'researcher' | 'co-save';
  paper?: ResearchPaper;
  researcher?: UserProfile;
  reason: string;
  score: number;
}

export interface TopicTrend {
  id: string;
  name: string;
  category: UniversitySchool;
  paperCount: number;
  growthPercentage: number;
  isSpike: boolean;
  discussionCount: number;
  weeklyActivity: number[];
  monthlyData: { month: string; papers: number; discussions: number }[];
  description: string;
  keyResearchers: string[];
}

export interface AssistantMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: {
    id: string;
    number: number;
    title: string;
    authors: string;
    year: number;
    source: string;
    retrievedPassage: string;
    url?: string;
  }[];
}

export interface AssistantConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: AssistantMessage[];
}

export interface PlatformNotification {
  id: string;
  title: string;
  description: string;
  type: 'paper' | 'discussion' | 'follow' | 'system' | 'mention';
  timestamp: string;
  isRead: boolean;
  link?: string;
}

export interface FlaggedItem {
  id: string;
  type: 'post' | 'comment' | 'member' | 'spike';
  targetTitle: string;
  authorName: string;
  reportedBy: string;
  reason: string;
  timestamp: string;
  severity: 'low' | 'medium' | 'high';
  status: 'pending' | 'reviewed' | 'dismissed';
}
