/**
 * Chanakya Research Commons - API Service Client
 * Connects frontend directly to the FastAPI Backend and Supabase Cloud Data Platform.
 */

function normalizeApiBaseUrl(raw?: string): string {
  if (!raw || !raw.trim()) {
    return import.meta.env.DEV ? 'http://localhost:8000/api/v1' : '/api/v1';
  }
  let url = raw.trim().replace(/\/+$/, '');
  if (!url.startsWith('/') && !/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  return url.endsWith('/api/v1') ? url : `${url}/api/v1`;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

export interface BackendCitation {
  citation_id: string;
  paper_id: string;
  title: string;
  authors: string[];
  year: number;
  doi: string;
  source: string;
}

export interface AssistantResponse {
  conversation_id: string;
  message_id: string;
  question: string;
  answer: string;
  model?: string;
  provider?: string;
  citations: BackendCitation[];
  retrieved_passages?: Array<{
    paper_id?: string;
    passage_id: string;
    paper_title?: string;
    title?: string;
    score?: number;
    relevance_score?: number;
    text: string;
  }>;
}

export interface HybridSearchResult {
  query: string;
  mode: string;
  cached_by?: string;
  metadata?: {
    total?: number;
    deduplicated_clusters_merged?: number;
    took_ms?: number;
    index_version?: string;
  };
  results: {
    external_papers: any[];
    university_library: any[];
    members: any[];
    posts: any[];
  };
}

class ApiService {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('crc_auth_token');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('crc_auth_token', token);
    } else {
      localStorage.removeItem('crc_auth_token');
    }
  }

  setRefreshToken(token: string | null) {
    if (token) {
      localStorage.setItem('crc_refresh_token', token);
    } else {
      localStorage.removeItem('crc_refresh_token');
    }
  }

  clearTokens() {
    this.token = null;
    localStorage.removeItem('crc_auth_token');
    localStorage.removeItem('crc_refresh_token');
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.error?.message || errorBody.detail || `Request failed: ${response.status}`);
    }

    return response.json();
  }

  // --- F1 Real Authentication & Mail OTP ---
  async login(email: string, password: string, role?: string) {
    const data = await this.request<{ access_token: string; refresh_token?: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, ...(role ? { role } : {}) }),
    });
    this.setToken(data.access_token);
    if (data.refresh_token) this.setRefreshToken(data.refresh_token);
    return data;
  }

  async getOtpStatus() {
    return this.request<{ provider: string; otp_enabled: boolean; supabase_auth?: boolean }>('/auth/otp/status');
  }

  async requestOtp(email: string, purpose: 'login' | 'register' | 'reset_password' = 'login', role?: string) {
    const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined;
    return this.request<{
      status: string;
      provider: string;
      masked_email: string;
      expires_in: number;
      cooldown_seconds: number;
      message: string;
      delivery_note?: string;
    }>('/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({
        email,
        purpose,
        ...(role ? { role } : {}),
        ...(redirectTo ? { redirect_to: redirectTo } : {}),
      }),
    });
  }

  async verifyOtp(email: string, otp: string, purpose: 'login' | 'register' | 'reset_password' = 'login', role?: string) {
    const data = await this.request<any>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ email, otp, purpose, ...(role ? { role } : {}) }),
    });
    if (purpose === 'login' && data.access_token) {
      this.setToken(data.access_token);
      if (data.refresh_token) this.setRefreshToken(data.refresh_token);
    }
    return data;
  }

  async exchangeSupabaseCallback(payload: {
    access_token?: string;
    token_hash?: string;
    token_type?: string;
    purpose?: 'login' | 'register' | 'reset_password';
    role?: string;
  }) {
    const data = await this.request<any>('/auth/supabase/exchange', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.access_token) {
      this.setToken(data.access_token);
      if (data.refresh_token) this.setRefreshToken(data.refresh_token);
    }
    return data;
  }

  async register(payload: {
    name: string;
    email: string;
    password: string;
    role: string;
    department: string;
    designation?: string;
    school?: string;
    identifier?: string;
    research_interests?: string[];
    verification_token: string;
  }) {
    const data = await this.request<{ access_token: string; refresh_token?: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    this.setToken(data.access_token);
    if (data.refresh_token) this.setRefreshToken(data.refresh_token);
    return data;
  }

  async getMe() {
    return this.request<any>('/auth/me');
  }

  async resetPassword(resetToken: string, newPassword: string) {
    return this.request<{ status: string; message: string }>('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify({ reset_token: resetToken, new_password: newPassword }),
    });
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return this.request<{ status: string; message: string }>('/auth/password/change', {
      method: 'POST',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
  }

  async logout() {
    try {
      if (this.token) {
        await this.request('/auth/logout', { method: 'POST' });
      }
    } catch {
      // ignore network error during sign out
    } finally {
      this.clearTokens();
    }
  }

  // --- F3/F4 Papers & Library ---
  async getPapers(params?: { q?: string; source?: string; year?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.q) query.append('q', params.q);
    if (params?.source) query.append('source', params.source);
    if (params?.year) query.append('year', params.year.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    
    return this.request<any[]>(`/papers?${query.toString()}`);
  }

  async importPaper(doiOrArxiv: string, targetCollectionId?: string) {
    return this.request<any>('/papers/import', {
      method: 'POST',
      body: JSON.stringify({ doi_or_arxiv: doiOrArxiv, target_collection_id: targetCollectionId }),
    });
  }

  async ingestBatchPapers(query: string = 'graph neural networks', limitPerSource: number = 5) {
    const qs = new URLSearchParams({
      query,
      limit_per_source: limitPerSource.toString(),
    });
    return this.request<{
      status: string;
      newly_ingested: number;
      silver_count: number;
      merged_duplicates: number;
      quality_score: number;
    }>(`/papers/ingest-batch?${qs.toString()}`, {
      method: 'POST',
    });
  }

  // --- Photo & Image Upload (Cloudflare R2 / Local) ---
  async uploadPostImage(file: File, caption?: string): Promise<{ url: string; id: string; filename: string; size: number; width?: number; height?: number; caption?: string }> {
    const formData = new FormData();
    formData.append('file', file);
    if (caption) formData.append('caption', caption);

    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}/posts/upload-image`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.detail || 'Image upload failed. Ensure the file is under 10MB and in JPG, PNG, or WebP format.');
    }

    return response.json();
  }

  async createPost(data: {
    title: string;
    content: string;
    tags?: string[];
    images?: any[];
    attached_paper_id?: string;
    external_link?: string;
  }) {
    return this.request<any>('/posts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPosts(feed: 'latest' | 'popular' | 'personalized' | 'following' = 'latest') {
    return this.request<any[]>(`/posts?feed=${encodeURIComponent(feed)}`);
  }

  async toggleUpvotePost(postId: string) {
    return this.request<{ post_id: string; upvotes: number; user_upvoted: boolean; hasUpvoted?: boolean }>(
      `/posts/${postId}/upvote`,
      { method: 'POST' }
    );
  }

  async addPostComment(postId: string, content: string, parentCommentId?: string) {
    return this.request<any>(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({
        content,
        parent_comment_id: parentCommentId || null,
      }),
    });
  }

  async deletePostComment(postId: string, commentId: string) {
    return this.request<any>(`/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
    });
  }

  async sharePost(postId: string) {
    return this.request<{ post_id: string; shares: number }>(`/posts/${postId}/share`, {
      method: 'POST',
    });
  }

  async deletePost(postId: string) {
    return this.request<any>(`/posts/${postId}`, {
      method: 'DELETE',
    });
  }

  // --- Profile & Avatar Management ---
  async uploadAvatar(file: File): Promise<{ avatar_url: string; status: string; thumbnail_url?: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}/users/me/avatar`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.detail || 'Avatar upload failed. Ensure image is under 10MB and in JPG, PNG, or WebP format.');
    }

    return response.json();
  }

  async updateProfile(updates: {
    name?: string;
    designation?: string;
    department?: string;
    research_interests?: string[];
    bio?: string;
    avatar?: string;
  }) {
    return this.request<any>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  // --- Administrator User Control & Deletion ---
  async getMembers(limit: number = 300) {
    return this.request<any[]>(`/users?limit=${limit}`);
  }

  async deleteUser(userId: string) {
    return this.request<{ status: string; message: string }>(`/users/${userId}`, {
      method: 'DELETE',
    });
  }

  async updateUserRole(userId: string, role: string) {
    return this.request<any>(`/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  }

  async updateUserStatus(userId: string, status: 'active' | 'suspended' | 'pending') {
    return this.request<any>(`/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async updateUserVerification(userId: string, isVerified: boolean) {
    return this.request<any>(`/users/${userId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ is_verified: isVerified }),
    });
  }

  async resetUserPassword(userId: string) {
    return this.request<{ status: string; message: string; temporary_password: string }>(`/users/${userId}/reset-password`, {
      method: 'POST',
    });
  }

  async adminCreateUser(payload: {
    name: string;
    email: string;
    role: string;
    school: string;
    department: string;
    designation?: string;
    research_interests?: string[];
  }) {
    return this.request<{ status: string; temporary_password: string; member: any }>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async adminBulkUserAction(userIds: string[], action: 'verify' | 'unverify' | 'suspend' | 'activate') {
    return this.request<{ status: string; action: string; updated_count: number; updated_ids: string[] }>(
      '/admin/users/bulk-action',
      {
        method: 'POST',
        body: JSON.stringify({ user_ids: userIds, action }),
      }
    );
  }

  // --- F5 Unified Hybrid Search ---
  async search(query: string, mode: 'hybrid' | 'keyword' | 'semantic' = 'hybrid', department?: string, year?: number) {
    return this.request<HybridSearchResult>('/search', {
      method: 'POST',
      body: JSON.stringify({ query, mode, department, year }),
    });
  }

  async getSearchSuggestions(q: string) {
    return this.request<string[]>(`/search/suggestions?q=${encodeURIComponent(q)}`);
  }

  // --- F6 Personalized Recommendations (Content + CF + Association Rules) ---
  async getPaperRecommendations(limit: number = 10) {
    return this.request<Array<{ paper: any; score: number; reason: string; algorithm: string }>>(
      `/recommendations/papers?limit=${limit}`
    );
  }

  async getMemberRecommendations(limit: number = 5) {
    return this.request<Array<{ member: any; score: number; common_topics: string[]; reason: string }>>(
      `/recommendations/members?limit=${limit}`
    );
  }

  async getAlsoSavedPapers(paperId: string, limit: number = 5) {
    return this.request<
      Array<{
        paper: any;
        co_save_frequency: number;
        support_score: number;
        confidence_score?: number;
        lift_score?: number;
        rule_type?: string;
      }>
    >(`/recommendations/papers/${encodeURIComponent(paperId)}/also-saved?limit=${limit}`);
  }

  async submitRecommendationFeedback(itemId: string, action: 'click' | 'save' | 'dismiss') {
    return this.request<{ message: string; status: string }>('/recommendations/feedback', {
      method: 'POST',
      body: JSON.stringify({ item_id: itemId, action }),
    });
  }

  // --- F7 Live Sliding-Window Trends & Anomalies ---
  async getTrends(limit: number = 10, windowDays: number = 30) {
    return this.request<
      Array<{
        id: string;
        topic: string;
        weekly_activity: number;
        baseline_activity?: number;
        paper_count?: number;
        unique_researchers?: number;
        growth_percentage: number;
        z_score: number;
        is_spike: boolean;
        status: string;
        department_reach?: number;
      }>
    >(`/trends?limit=${limit}&window_days=${windowDays}`);
  }

  async getTrendsAnalytics(windowDays: number = 30, school: string = 'All') {
    const qs = new URLSearchParams({
      window_days: String(windowDays),
      school: school || 'All',
    });
    return this.request<{
      summary: {
        window_days: number;
        school: string;
        warehouse_total_events: number;
        window_events: number;
        prev_window_events: number;
        events_delta_pct: number;
        active_scholars: number;
        total_scholars: number;
        department_count: number;
        papers_count: number;
        total_citations: number;
        avg_citations: number;
        open_access_pct: number;
      };
      timeline: Array<{
        bucket: string;
        label: string;
        saves: number;
        views: number;
        searches: number;
        posts: number;
        total: number;
      }>;
      activity_mix: Array<{
        key: string;
        name: string;
        value: number;
        color: string;
      }>;
      department_rankings: Array<{
        department_id: string;
        department_name: string;
        school: string;
        total_events: number;
        active_members: number;
        saves_count: number;
        views_count: number;
        searches_count: number;
        posts_count: number;
        engagement_index: number;
      }>;
      collaboration_pairs: Array<{
        dept_a: string;
        dept_a_name: string;
        school_a: string;
        dept_b: string;
        dept_b_name: string;
        school_b: string;
        shared_interactions: number;
      }>;
      top_contributors: Array<{
        id: string;
        name: string;
        role: string;
        department: string;
        school: string;
        avatar: string;
        interactions: number;
        saves: number;
        posts: number;
      }>;
      publication_sources: Array<{ source: string; count: number }>;
      publication_years: Array<{ year: number; papers: number; citations: number }>;
    }>(`/trends/analytics?${qs.toString()}`);
  }

  async getAdminModerationFlags() {
    return this.request<any[]>('/trends/admin/flags');
  }

  async reviewModerationFlag(flagId: string, decision: string, notes: string = '') {
    return this.request<any>(`/trends/admin/flags/${encodeURIComponent(flagId)}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, notes }),
    });
  }

  // --- F8 Grounded Research Assistant (Free-Tier Multi-Provider RAG) ---
  async getAssistantStatus() {
    return this.request<{
      provider: string;
      gemini_connected: boolean;
      free_tier_connected?: boolean;
      model: string;
      available_providers?: Array<{
        id: string;
        label: string;
        model: string;
        configured: boolean;
        requires_key: boolean;
      }>;
    }>('/assistant/status');
  }

  async askAssistant(
    question: string,
    conversationId?: string,
    preferredProvider?: string,
    preferredModel?: string
  ): Promise<AssistantResponse> {
    return this.request<AssistantResponse>('/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({
        question,
        conversation_id: conversationId,
        ...(preferredProvider ? { preferred_provider: preferredProvider } : {}),
        ...(preferredModel ? { preferred_model: preferredModel } : {}),
      }),
    });
  }

  // --- F9 DuckDB Analytical Data Warehouse ---
  async getAdminAnalytics() {
    return this.request<any>('/admin/analytics/overview');
  }

  async getAdminDepartments() {
    return this.request<any[]>('/admin/analytics/departments');
  }

  async getAdminTopTopics() {
    return this.request<any[]>('/admin/analytics/topics');
  }

  async getAdminCollaboration() {
    return this.request<any[]>('/admin/analytics/collaboration');
  }

  async getAdminDrilldown(departmentId?: string, topicName?: string) {
    const qs = new URLSearchParams();
    if (departmentId) qs.set('department_id', departmentId);
    if (topicName) qs.set('topic_name', topicName);
    return this.request<{ level: string; department_id?: string; topic_name?: string; items: any[] }>(
      `/admin/analytics/drilldown?${qs.toString()}`
    );
  }

  async exportAdminAnalyticsCsv(): Promise<string> {
    const headers: Record<string, string> = {};
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const res = await fetch(`${API_BASE_URL}/admin/analytics/export`, { headers });
    if (!res.ok) throw new Error(`Export failed: ${res.status}`);
    return res.text();
  }

  async getAdminAuditLogs(limit: number = 100, action: string = 'all') {
    const qs = new URLSearchParams({ limit: String(limit), action });
    return this.request<
      Array<{
        id: string;
        actor_id: string;
        actor_name: string;
        actor_role: string;
        action: string;
        resource: string;
        details: Record<string, any>;
        timestamp: string;
      }>
    >(`/admin/analytics/audit-logs?${qs.toString()}`);
  }

  async getAdminSystemHealth() {
    return this.request<{
      operational_store: Record<string, number>;
      warehouse: { status: string; fact_research_activity: number; dim_paper: number };
      integrations: { cloudflare_r2: boolean; supabase: boolean; redis_cache: boolean };
    }>('/admin/analytics/system-health');
  }

  async refreshAdminWarehouse() {
    return this.request<{ status: string; fact_research_activity: number; papers: number; users: number }>(
      '/admin/analytics/refresh-warehouse',
      { method: 'POST' }
    );
  }

  // --- F3 Library Notes, Collections & Save Actions ---
  async getLibrary() {
    return this.request<{ total_saved: number; papers: any[] }>('/library');
  }

  async savePaper(paperId: string) {
    return this.request<{ message: string; saved: boolean; saved_by_count?: number }>(
      `/papers/${encodeURIComponent(paperId)}/save`,
      { method: 'POST' }
    );
  }

  async unsavePaper(paperId: string) {
    return this.request<{ message: string; saved: boolean }>(
      `/papers/${encodeURIComponent(paperId)}/save`,
      { method: 'DELETE' }
    );
  }

  async addPaperToCollection(collectionId: string, paperId: string) {
    return this.request<any>(`/library/collections/${encodeURIComponent(collectionId)}/papers`, {
      method: 'POST',
      body: JSON.stringify({ paper_id: paperId }),
    });
  }

  async removePaperFromCollection(collectionId: string, paperId: string) {
    return this.request<any>(
      `/library/collections/${encodeURIComponent(collectionId)}/papers/${encodeURIComponent(paperId)}`,
      { method: 'DELETE' }
    );
  }

  async savePaperNotes(paperId: string, notes: string) {
    return this.request<{ status: string; paper_id: string; notes: string }>(
      `/library/papers/${encodeURIComponent(paperId)}/notes`,
      {
        method: 'PATCH',
        body: JSON.stringify({ notes }),
      }
    );
  }

  async followTopic(topic: string) {
    return this.request<{ status: string; followed_topics: string[] }>('/users/me/topics', {
      method: 'POST',
      body: JSON.stringify({ topic }),
    });
  }

  async unfollowTopic(topic: string) {
    return this.request<{ status: string; followed_topics: string[] }>(
      `/users/me/topics/${encodeURIComponent(topic)}`,
      { method: 'DELETE' }
    );
  }

  // --- Official Chanakya University Institutional Directory ---
  async getUniversityInfo() {
    return this.request<any>('/university/info');
  }

  async getSchools() {
    return this.request<any[]>('/university/schools');
  }

  async getDepartments(schoolId?: string) {
    const q = schoolId ? `?school_id=${encodeURIComponent(schoolId)}` : '';
    return this.request<any[]>(`/university/departments${q}`);
  }

  async getProgrammes(schoolId?: string, level?: string) {
    const params = new URLSearchParams();
    if (schoolId) params.append('school_id', schoolId);
    if (level) params.append('level', level);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<any[]>(`/university/programmes${qs}`);
  }

  async getResearchCentres() {
    return this.request<any[]>('/university/centres');
  }

  async getFacultyDirectory(schoolId?: string, search?: string) {
    const params = new URLSearchParams();
    if (schoolId) params.append('school_id', schoolId);
    if (search) params.append('search', search);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<any[]>(`/university/faculty-directory${qs}`);
  }

  async getAnnouncements(category?: string, featuredOnly?: boolean) {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.append('category', category);
    if (featuredOnly) params.append('featured_only', 'true');
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<any[]>(`/university/announcements${qs}`);
  }

  async getAnnouncement(id: string) {
    return this.request<any>(`/university/announcements/${id}`);
  }

  async createAnnouncement(data: any) {
    return this.request<any>('/university/announcements', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAnnouncement(id: string, data: any) {
    return this.request<any>(`/university/announcements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteAnnouncement(id: string) {
    return this.request<{ status: string; deleted_id: string }>(`/university/announcements/${id}`, {
      method: 'DELETE',
    });
  }

  async uploadAnnouncementPhoto(file: File, caption?: string) {
    const formData = new FormData();
    formData.append('file', file);
    if (caption) {
      formData.append('caption', caption);
    }

    const token = this.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/university/announcements/upload-photo`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || err.message || 'Announcement photo upload failed');
    }

    return response.json();
  }

  // Carousel Slides
  async getCarouselSlides() {
    return this.request<any[]>('/university/carousel-slides');
  }

  async createCarouselSlide(data: any) {
    return this.request<any>('/university/carousel-slides', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCarouselSlide(id: string, data: any) {
    return this.request<any>(`/university/carousel-slides/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCarouselSlide(id: string) {
    return this.request<any>(`/university/carousel-slides/${id}`, {
      method: 'DELETE',
    });
  }

  // Scrolling Announcements Ticker
  async getTickerAnnouncements() {
    return this.request<any[]>('/university/ticker');
  }

  async createTickerAnnouncement(data: any) {
    return this.request<any>('/university/ticker', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTickerAnnouncement(id: string, data: any) {
    return this.request<any>(`/university/ticker/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteTickerAnnouncement(id: string) {
    return this.request<any>(`/university/ticker/${id}`, {
      method: 'DELETE',
    });
  }

  // Official News Sync Pipeline (Chanakya University WordPress Portal)
  async syncOfficialNews() {
    return this.request<{
      success: boolean;
      added_count: number;
      updated_count: number;
      total_announcements: number;
      last_synced_at: string;
      status: string;
    }>('/university/sync-official-news', {
      method: 'POST',
    });
  }

  async getSyncStatus() {
    return this.request<{
      last_synced_at: string;
      status: string;
      total_count: number;
      source_endpoint: string;
    }>('/university/sync-status');
  }

  // --- Cloudflare R2 Object Storage & Lakehouse Sync ---
  async getStorageStatus(verifyRemote: boolean = false) {
    return this.request<{
      provider: 'cloudflare_r2' | 'local_fallback';
      configured: boolean;
      bucket_name: string;
      endpoint_configured: boolean;
      public_url_configured: boolean;
      local_fallback_files: number;
      remote_reachable?: boolean;
      remote_error?: string;
    }>(`/storage/status?verify=${verifyRemote ? 'true' : 'false'}`);
  }

  async listStorageObjects(prefix: string = '', limit: number = 100) {
    const qs = new URLSearchParams({ prefix, limit: String(limit) });
    return this.request<{
      provider: string;
      count: number;
      items: Array<{ key: string; size: number; last_modified: string | null; url: string; provider: string }>;
    }>(`/storage/list?${qs.toString()}`);
  }

  async uploadStorageFile(file: File, folder: 'photos' | 'papers' | 'avatars' | 'news' | 'datasets' = 'papers', caption?: string) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    if (caption) formData.append('caption', caption);

    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}/storage/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || err.message || 'Object upload failed');
    }
    return response.json();
  }

  async getPresignedUploadUrl(filename: string, contentType: string = 'application/pdf', folder: string = 'papers') {
    return this.request<{
      supported: boolean;
      provider: string;
      method?: string;
      upload_url?: string;
      object_key: string;
      public_url?: string;
      fallback_upload_endpoint?: string;
      expires_in?: number;
    }>('/storage/presign-upload', {
      method: 'POST',
      body: JSON.stringify({ filename, content_type: contentType, folder }),
    });
  }

  async uploadPaperPdf(paperId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const headers: Record<string, string> = {};
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    const response = await fetch(`${API_BASE_URL}/papers/${encodeURIComponent(paperId)}/upload-pdf`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Paper PDF upload failed');
    }
    return response.json();
  }

  async syncLakehouseToR2() {
    return this.request<{
      status: string;
      provider: string;
      gold_parquet_objects: Array<{ key: string; size: number; url: string }>;
      operational_backup_url: string | null;
    }>('/storage/sync-lakehouse', {
      method: 'POST',
    });
  }
}

export const api = new ApiService();
