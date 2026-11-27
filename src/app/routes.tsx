import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAppStore } from '../stores/useAppStore';
import { UserRole } from '../types';

// Layouts
import { PublicLayout } from '../layouts/PublicLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { MainLayout } from '../layouts/MainLayout';

// Public & Auth Pages
import { LandingPage } from '../pages/public/LandingPage';
import { NewsArticlePage } from '../pages/news/NewsArticlePage';
import { 
  AboutPage, 
  ResearchAreasPage, 
  PublicPublicationsPage, 
  HelpCentrePage, 
  ContactPage, 
  PrivacyPage, 
  TermsPage 
} from '../pages/public/PublicInformationPages';
import { AuthPage } from '../pages/auth/AuthPage';
import { 
  ForgotPasswordPage, 
  ResetPasswordPage, 
  UnauthorizedPage, 
  SessionExpiredPage 
} from '../pages/auth/AuthUtilityPages';
import { SupabaseCallbackPage } from '../pages/auth/SupabaseCallbackPage';

// Role Dashboards
import { StudentDashboard } from '../pages/dashboards/StudentDashboard';
import { FacultyDashboard } from '../pages/dashboards/FacultyDashboard';
import { ResearcherDashboard } from '../pages/dashboards/ResearcherDashboard';
import { AdminDashboard } from '../pages/dashboards/AdminDashboard';

// Features F1 - F9 Pages
import { UnifiedSearchPage } from '../pages/search/UnifiedSearchPage';
import { LibraryHomePage } from '../pages/library/LibraryHomePage';
import { PaperDetailsPage } from '../pages/papers/PaperDetailsPage';
import { AddPaperPage, ImportPaperPage, CollectionDetailsPage } from '../pages/library/LibraryActionPages';
import { CommunityPage } from '../pages/community/CommunityPage';
import { CreatePostPage, PostDetailsPage } from '../pages/community/CommunityActionPages';
import { MemberDirectoryPage } from '../pages/members/MemberDirectoryPage';
import { MemberProfilePage } from '../pages/members/MemberProfilePage';
import { RecommendationsPage } from '../pages/recommendations/RecommendationsPage';
import { TrendsPage } from '../pages/trends/TrendsPage';
import { ResearchAssistantPage } from '../pages/assistant/ResearchAssistantPage';
import { NotificationsPage } from '../pages/notifications/NotificationsPage';

// Admin Pages
import { AdminMembersPage, AdminMonitoringPage, AdminReportsPage, AdminNewsPage } from '../pages/admin/AdminManagementPages';

// Settings & System
import { SettingsPage } from '../pages/settings/SettingsPages';
import { NotFoundPage, OfflinePage } from '../pages/system/NotFoundPage';

const RequireRole: React.FC<{ allowedRoles: UserRole[]; children: React.ReactElement }> = ({ allowedRoles, children }) => {
  const { currentUser } = useAppStore();
  if (!currentUser || !allowedRoles.includes(currentUser.role)) {
    return <UnauthorizedPage />;
  }
  return children;
};

export const AppRoutes: React.FC = () => {
  const location = useLocation();
  const hasSupabaseCallbackParams =
    location.pathname !== '/auth/callback' &&
    (location.hash.includes('access_token=') ||
      location.search.includes('token_hash=') ||
      location.hash.includes('error_description='));

  if (hasSupabaseCallbackParams) {
    return (
      <Navigate
        to={`/auth/callback${location.search}${location.hash}`}
        replace
      />
    );
  }

  return (
    <Routes>
      {/* 1. Public Pages (Accessible by everyone) */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/news/:id" element={<NewsArticlePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/research-areas" element={<ResearchAreasPage />} />
        <Route path="/members" element={<MemberDirectoryPage />} />
        <Route path="/publications" element={<PublicPublicationsPage />} />
        <Route path="/help" element={<HelpCentrePage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
      </Route>

      {/* 2. Single Unified Authentication Portal */}
      <Route element={<AuthLayout />}>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/auth/login" element={<Navigate to="/auth" replace />} />
        <Route path="/auth/student/login" element={<Navigate to="/auth" replace />} />
        <Route path="/auth/faculty/login" element={<Navigate to="/auth" replace />} />
        <Route path="/auth/researcher/login" element={<Navigate to="/auth" replace />} />
        <Route path="/auth/admin/login" element={<Navigate to="/auth" replace />} />

        <Route path="/auth/register" element={<Navigate to="/auth?mode=register" replace />} />
        <Route path="/auth/student/register" element={<Navigate to="/auth?mode=register" replace />} />
        <Route path="/auth/faculty/register" element={<Navigate to="/auth?mode=register" replace />} />
        <Route path="/auth/researcher/register" element={<Navigate to="/auth?mode=register" replace />} />

        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth/callback" element={<SupabaseCallbackPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/session-expired" element={<SessionExpiredPage />} />
        <Route path="/offline" element={<OfflinePage />} />
      </Route>

      {/* 3. Authenticated App Pages (Sidebar & Topbar Layout) */}
      <Route element={<MainLayout />}>
        {/* Student Workspace Routes */}
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/profile" element={<MemberProfilePage isCurrentProfile={true} />} />
        <Route path="/student/profile/edit" element={<MemberProfilePage isCurrentProfile={true} />} />
        <Route path="/student/feed" element={<CommunityPage />} />
        <Route path="/student/library" element={<LibraryHomePage />} />
        <Route path="/student/collections" element={<LibraryHomePage />} />
        <Route path="/student/recommendations" element={<RecommendationsPage />} />

        {/* Faculty Workspace Routes */}
        <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
        <Route path="/faculty/profile" element={<MemberProfilePage isCurrentProfile={true} />} />
        <Route path="/faculty/profile/edit" element={<MemberProfilePage isCurrentProfile={true} />} />
        <Route path="/faculty/publications" element={<LibraryHomePage />} />
        <Route path="/faculty/activity" element={<TrendsPage />} />
        <Route path="/faculty/recommendations" element={<RecommendationsPage />} />

        {/* Researcher Workspace Routes */}
        <Route path="/researcher/dashboard" element={<ResearcherDashboard />} />
        <Route path="/researcher/profile" element={<MemberProfilePage isCurrentProfile={true} />} />
        <Route path="/researcher/profile/edit" element={<MemberProfilePage isCurrentProfile={true} />} />
        <Route path="/researcher/workspace" element={<ResearcherDashboard />} />
        <Route path="/researcher/publications" element={<LibraryHomePage />} />
        <Route path="/researcher/collections" element={<LibraryHomePage />} />

        {/* Shared Research Platform Routes (F1 to F8) */}
        <Route path="/search" element={<UnifiedSearchPage />} />
        <Route path="/search/results" element={<UnifiedSearchPage />} />
        <Route path="/papers/:id" element={<PaperDetailsPage />} />
        
        <Route path="/library" element={<LibraryHomePage />} />
        <Route path="/library/:id" element={<PaperDetailsPage />} />
        <Route path="/library/add" element={<AddPaperPage />} />
        <Route path="/library/import" element={<ImportPaperPage />} />
        <Route path="/library/collections" element={<LibraryHomePage />} />
        <Route path="/library/collections/:id" element={<CollectionDetailsPage />} />

        <Route path="/community" element={<CommunityPage />} />
        <Route path="/community/create" element={<CreatePostPage />} />
        <Route path="/community/edit/:id" element={<CreatePostPage />} />
        <Route path="/community/:id" element={<PostDetailsPage />} />
        <Route path="/community/saved" element={<CommunityPage />} />

        <Route path="/members/directory" element={<MemberDirectoryPage />} />
        <Route path="/members/faculty" element={<MemberDirectoryPage defaultTab="faculty" />} />
        <Route path="/members/:id" element={<MemberProfilePage />} />
        <Route path="/members/:id/followers" element={<MemberProfilePage />} />
        <Route path="/members/:id/following" element={<MemberProfilePage />} />

        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/trends" element={<TrendsPage />} />
        <Route path="/trends/:topic" element={<TrendsPage />} />

        <Route path="/assistant" element={<ResearchAssistantPage />} />
        <Route path="/assistant/:id" element={<ResearchAssistantPage />} />
        
        <Route path="/notifications" element={<NotificationsPage />} />

        {/* Administrator Workspace Routes (F9) */}
        <Route path="/admin" element={<RequireRole allowedRoles={['admin']}><AdminDashboard /></RequireRole>} />
        <Route path="/admin/dashboard" element={<RequireRole allowedRoles={['admin']}><AdminDashboard /></RequireRole>} />
        <Route path="/admin/profile" element={<RequireRole allowedRoles={['admin']}><MemberProfilePage isCurrentProfile={true} /></RequireRole>} />
        <Route path="/admin/profile/edit" element={<RequireRole allowedRoles={['admin']}><MemberProfilePage isCurrentProfile={true} /></RequireRole>} />
        <Route path="/admin/analytics" element={<RequireRole allowedRoles={['admin']}><AdminDashboard /></RequireRole>} />
        <Route path="/admin/analytics/departments" element={<RequireRole allowedRoles={['admin']}><AdminDashboard /></RequireRole>} />
        <Route path="/admin/analytics/topics" element={<RequireRole allowedRoles={['admin']}><TrendsPage /></RequireRole>} />
        <Route path="/admin/analytics/collaboration" element={<RequireRole allowedRoles={['admin']}><AdminDashboard /></RequireRole>} />
        <Route path="/admin/members" element={<RequireRole allowedRoles={['admin']}><AdminMembersPage /></RequireRole>} />
        <Route path="/admin/members/:id" element={<RequireRole allowedRoles={['admin']}><MemberProfilePage /></RequireRole>} />
        <Route path="/admin/content" element={<RequireRole allowedRoles={['admin']}><AdminMonitoringPage /></RequireRole>} />
        <Route path="/admin/monitoring" element={<RequireRole allowedRoles={['admin']}><AdminMonitoringPage /></RequireRole>} />
        <Route path="/admin/spam" element={<RequireRole allowedRoles={['admin']}><AdminMonitoringPage /></RequireRole>} />
        <Route path="/admin/trends" element={<RequireRole allowedRoles={['admin']}><TrendsPage /></RequireRole>} />
        <Route path="/admin/reports" element={<RequireRole allowedRoles={['admin']}><AdminReportsPage /></RequireRole>} />
        <Route path="/admin/news" element={<RequireRole allowedRoles={['admin']}><AdminNewsPage /></RequireRole>} />

        {/* Settings & System */}
        <Route path="/settings/account" element={<SettingsPage />} />
        <Route path="/settings/profile" element={<SettingsPage />} />
        <Route path="/settings/appearance" element={<SettingsPage />} />
        <Route path="/settings/notifications" element={<SettingsPage />} />
        <Route path="/settings/security" element={<SettingsPage />} />
        <Route path="/settings/help" element={<HelpCentrePage />} />
      </Route>

      {/* 404 Catch-All */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
