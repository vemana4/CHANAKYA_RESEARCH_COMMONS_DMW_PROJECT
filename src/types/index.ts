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
  status?: 'active' | 'suspended' | 'pending';
  isVerified?: boolean;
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

export interface PostImage {
  id?: string;
  url: string;
  thumbnailUrl?: string;
  filename?: string;
  caption?: string;
  altText?: string;
  width?: number;
  height?: number;
  size?: number;
}

export type PostContentType = 
  | 'announcement'
  | 'collaboration'
  | 'project_update'
  | 'publication'
  | 'event'
  | 'discussion'
  | 'funding';

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorAvatar: string;
  authorDept: string;
  authorDesignation?: string;
  isVerified?: boolean;
  school: UniversitySchool;
  createdAt: string;
  title: string;
  content: string;
  contentType?: PostContentType;
  collaborationSlots?: number;
  tags: string[];
  images?: PostImage[];
  attachedPaperId?: string;
  attachedPaper?: ResearchPaper;
  externalLink?: string;
  upvotes: number;
  hasUpvoted?: boolean;
  shares?: number;
  isSaved?: boolean;
  isReported?: boolean;
  viewsCount?: number;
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

export interface FacultyProfile {
  id: string;
  fullName: string;
  schoolId: string;
  schoolName: UniversitySchool;
  departmentId: string;
  departmentName: string;
  designation: string;
  qualifications: string;
  academicAffiliations: string;
  researchAreas: string[];
  profileUrl: string;
  photoUrl: string;
  sourceUrl: string;
  lastVerifiedAt: string;
  verificationStatus: 'VERIFIED_OFFICIAL';
}

export interface AssistantMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isPending?: boolean;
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

export type NewsCategory = 
  | 'Campus Milestone'
  | 'Research Milestone'
  | 'Academic Conference'
  | 'Global MoU & Partnership'
  | 'University Event'
  | 'Research Publication'
  | 'Distinguished Lecture & IKS'
  | 'Student Innovation';

export interface UniversityAnnouncement {
  id: string;
  university_id?: string;
  title: string;
  category: NewsCategory;
  content: string;
  excerpt?: string;
  published_date: string;
  source_url?: string;
  cover_image?: string;
  images?: PostImage[];
  author_name?: string;
  author_role?: string;
  is_featured?: boolean;
  is_active?: boolean;
  verification_status?: string;
  last_verified_at?: string;
  created_at?: string;
}

export interface CarouselSlide {
  id: string;
  title: string;
  subtitle?: string;
  tagline?: string;
  badge_text?: string;
  cta_text?: string;
  cta_url?: string;
  bg_gradient?: string;
  bg_image?: string;
  cover_image?: string;
  theme_color?: 'gold' | 'cyan' | 'navy' | 'indigo' | 'amber';
  order: number;
  is_active: boolean;
}

export interface TickerItem {
  id: string;
  text: string;
  link_url?: string;
  is_active: boolean;
  priority: number;
}
