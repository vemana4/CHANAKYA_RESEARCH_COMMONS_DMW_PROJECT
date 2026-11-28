import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { RoleBadge } from '../src/components/common/RoleBadge';
import { PaperCard } from '../src/components/papers/PaperCard';
import { PostCard, PostCardSkeleton } from '../src/components/posts/PostCard';
import { PostImageGallery } from '../src/components/posts/PostImageGallery';
import { ProfilePhotoEditModal } from '../src/components/profile/ProfilePhotoEditModal';
import { ProfileInsightsCard } from '../src/components/profile/ProfileInsightsCard';
import { TrendsPage } from '../src/pages/trends/TrendsPage';
import { AdminMembersPage, AdminMonitoringPage, AdminReportsPage } from '../src/pages/admin/AdminManagementPages';
import { ResearchAssistantPage } from '../src/pages/assistant/ResearchAssistantPage';
import { UniversityNewsSection } from '../src/components/news/UniversityNewsSection';
import { ChanakyaSocialFollow, CHANAKYA_OFFICIAL_SOCIAL_LINKS } from '../src/components/common/ChanakyaSocialFollow';
import { MOCK_MEMBERS, MOCK_PAPERS, MOCK_POSTS } from '../src/mock-data';
import { PostImage } from '../src/types';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

describe('Chanakya UI Components', () => {
  it('renders role badges correctly for all 4 personas', () => {
    const { rerender } = render(<RoleBadge role="student" />);
    expect(screen.getByText('Student Scholar')).toBeInTheDocument();

    rerender(<RoleBadge role="faculty" />);
    expect(screen.getByText('Faculty & Guide')).toBeInTheDocument();

    rerender(<RoleBadge role="researcher" />);
    expect(screen.getByText('Research Fellow')).toBeInTheDocument();

    rerender(<RoleBadge role="admin" />);
    expect(screen.getByText('Administrator')).toBeInTheDocument();
  });

  it('renders PaperCard with title, abstract, sources, and citation metadata', () => {
    const samplePaper = MOCK_PAPERS[0];
    render(
      <BrowserRouter>
        <PaperCard paper={samplePaper} />
      </BrowserRouter>
    );

    // Title exists
    expect(screen.getByText(samplePaper.title)).toBeInTheDocument();

    // Source badges exist
    samplePaper.sources?.forEach((s) => {
      expect(screen.getAllByText(s)[0]).toBeInTheDocument();
    });

    // Publication year exists
    expect(screen.getByText(samplePaper.publicationYear.toString())).toBeInTheDocument();

    // Citations count exists
    expect(screen.getByText(samplePaper.citationCount.toString())).toBeInTheDocument();
  });

  it('renders redesigned PostCard with author metadata, content type badge, and interactions', () => {
    const samplePost = MOCK_POSTS[0];
    render(
      <BrowserRouter>
        <PostCard post={samplePost} />
      </BrowserRouter>
    );

    // Author and Title exist
    expect(screen.getByText(samplePost.authorName)).toBeInTheDocument();
    expect(screen.getByText(samplePost.title)).toBeInTheDocument();

    // Department exists
    expect(screen.getByText(samplePost.authorDept)).toBeInTheDocument();

    // Attached paper preview exists
    if (samplePost.attachedPaper) {
      expect(screen.getByText(samplePost.attachedPaper.title)).toBeInTheDocument();
      expect(screen.getByText(/Attached Scholarly Paper/i)).toBeInTheDocument();
    }

    // Upvote & Share count buttons exist
    expect(screen.getByRole('button', { name: /Upvote post|Remove upvote/i })).toHaveTextContent(samplePost.upvotes.toString());
    expect(screen.getByRole('button', { name: /Share post/i })).toHaveTextContent((samplePost.shares || 0).toString());

    // Comments toggle exists
    expect(screen.getByText(/comment/i)).toBeInTheDocument();
  });

  it('renders PostCardSkeleton loading placeholder', () => {
    const { container } = render(<PostCardSkeleton />);
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('renders PostImageGallery with single image and opens fullscreen lightbox', () => {
    const sampleImages: PostImage[] = [
      {
        id: 'img-1',
        url: 'https://images.unsplash.com/photo-1507668077129-56e32842fceb?auto=format&fit=crop&q=80&w=600',
        caption: 'Figure 1. Single-cell graph embedding results',
        altText: 'Microscopy cell analysis',
        width: 1280,
        height: 720,
      }
    ];

    render(<PostImageGallery images={sampleImages} title="Test Research Post" />);

    // Caption exists
    expect(screen.getByText('Figure 1. Single-cell graph embedding results')).toBeInTheDocument();

    // Click to open lightbox
    const imgEl = screen.getByAltText('Microscopy cell analysis');
    expect(imgEl).toBeInTheDocument();
    fireEvent.click(imgEl);

    // Lightbox modal elements
    expect(screen.getByText('1 / 1')).toBeInTheDocument();
    expect(screen.getByTitle('Close viewer (Esc)')).toBeInTheDocument();

    // Close lightbox
    fireEvent.click(screen.getByTitle('Close viewer (Esc)'));
    expect(screen.queryByTitle('Close viewer (Esc)')).not.toBeInTheDocument();
  });

  it('renders PostImageGallery with multiple images and adaptive layout', () => {
    const multiImages: PostImage[] = [
      { id: '1', url: 'https://example.com/1.jpg', caption: 'Fig 1' },
      { id: '2', url: 'https://example.com/2.jpg', caption: 'Fig 2' },
      { id: '3', url: 'https://example.com/3.jpg', caption: 'Fig 3' },
      { id: '4', url: 'https://example.com/4.jpg', caption: 'Fig 4' },
      { id: '5', url: 'https://example.com/5.jpg', caption: 'Fig 5' },
    ];

    render(<PostImageGallery images={multiImages} title="Multi Photo Test" />);

    // More overlay badge "+2" and "View Gallery" exists for 5 images (3 shown + 2 hidden)
    expect(screen.getByText('+2')).toBeInTheDocument();
    expect(screen.getByText('View Gallery')).toBeInTheDocument();
  });

  it('renders PostCard with embedded image gallery and tags navigation', () => {
    const postWithImages = {
      ...MOCK_POSTS[0],
      images: [
        {
          id: 'img-post-1',
          url: 'https://example.com/research-figure.png',
          caption: 'Figure 1: Latent representation heat map',
          altText: 'Heat map representation'
        }
      ]
    };

    render(
      <BrowserRouter>
        <PostCard post={postWithImages} />
      </BrowserRouter>
    );

    expect(screen.getByText('Figure 1: Latent representation heat map')).toBeInTheDocument();
    expect(screen.getByAltText('Heat map representation')).toBeInTheDocument();
  });

  it('renders ProfilePhotoEditModal with upload, academic presets, and initials tabs', () => {
    let closed = false;
    render(
      <ProfilePhotoEditModal
        isOpen={true}
        onClose={() => { closed = true; }}
      />
    );

    // Header exists
    expect(screen.getByText('Edit Scholar Profile Photo')).toBeInTheDocument();

    // Tabs exist
    expect(screen.getByText('Upload Photo')).toBeInTheDocument();
    expect(screen.getByText('Academic Presets')).toBeInTheDocument();
    expect(screen.getByText('Initials Avatar')).toBeInTheDocument();

    // Switch to Presets tab
    fireEvent.click(screen.getByText('Academic Presets'));
    expect(screen.getByText('Select a professional verified headshot portrait:')).toBeInTheDocument();

    // Switch to Initials tab
    fireEvent.click(screen.getByText('Initials Avatar'));
    expect(screen.getByText('Chanakya Navy')).toBeInTheDocument();
    expect(screen.getByText('Royal Gold')).toBeInTheDocument();

    // Cancel closes modal
    fireEvent.click(screen.getByText('Cancel'));
    expect(closed).toBe(true);
  });

  it('renders UniversityNewsSection with verified happenings, categories, and cover photos', () => {
    render(
      <BrowserRouter>
        <UniversityNewsSection showAdminControls={false} />
      </BrowserRouter>
    );

    // Section title
    expect(screen.getByText('Happenings at Chanakya University')).toBeInTheDocument();
    expect(screen.getByText('University News, Milestones & Research Updates')).toBeInTheDocument();

    // Categories exist
    expect(screen.getByText('All Happenings')).toBeInTheDocument();
    expect(screen.getAllByText('Campus Milestone')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Academic Conference')[0]).toBeInTheDocument();

    // Featured news story headline exists
    expect(screen.getByText('Inauguration of New Multidisciplinary Academic Complex at Global Campus')).toBeInTheDocument();

    // Official portal link
    expect(screen.getByText('Official Happenings Portal')).toBeInTheDocument();
  });

  it('renders ChanakyaSocialFollow with exact official social icons and verified URLs', () => {
    render(<ChanakyaSocialFollow size="md" />);

    // Must have 6 social channel items defined
    expect(CHANAKYA_OFFICIAL_SOCIAL_LINKS).toHaveLength(6);

    // Verify Facebook
    const fbLink = screen.getByLabelText('Facebook');
    expect(fbLink).toHaveAttribute('href', 'https://www.facebook.com/ChanakyaUniversity/');
    expect(fbLink).toHaveAttribute('target', '_blank');

    // Verify Twitter / X
    const twLink = screen.getByLabelText('Twitter / X');
    expect(twLink).toHaveAttribute('href', 'https://twitter.com/ChanakyaUni');
    expect(twLink).toHaveAttribute('target', '_blank');

    // Verify Instagram
    const igLink = screen.getByLabelText('Instagram');
    expect(igLink).toHaveAttribute('href', 'https://www.instagram.com/chanakyauniversity/');
    expect(igLink).toHaveAttribute('target', '_blank');

    // Verify YouTube
    const ytLink = screen.getByLabelText('YouTube');
    expect(ytLink).toHaveAttribute('href', 'https://www.youtube.com/channel/UCxilAW-KmCq3cPMucX6iwAw');
    expect(ytLink).toHaveAttribute('target', '_blank');

    // Verify WhatsApp
    const waLink = screen.getByLabelText('WhatsApp');
    expect(waLink).toHaveAttribute('href', 'https://wa.me/919513227741');
    expect(waLink).toHaveAttribute('target', '_blank');

    // Verify Phone Helpline / Contact
    const phoneLink = screen.getByLabelText('Contact');
    expect(phoneLink).toHaveAttribute('href', 'https://chanakyauniversity.edu.in/contact/');
  });

  it('renders ProfileInsightsCard with Instagram-style metric filters and timeframe controls', () => {
    const sampleMember = MOCK_MEMBERS[1];
    const samplePosts = [
      {
        ...MOCK_POSTS[0],
        authorId: sampleMember.id,
        authorName: sampleMember.name,
        upvotes: 18,
        shares: 4,
      },
    ];

    render(
      <BrowserRouter>
        <ProfileInsightsCard
          member={sampleMember}
          memberPosts={samplePosts}
          allPosts={samplePosts}
          onViewPostsTab={() => {}}
        />
      </BrowserRouter>
    );

    expect(screen.getByText(/Engagement & Community Performance/i)).toBeInTheDocument();
    expect(screen.getByText('Last 7 Days')).toBeInTheDocument();
    expect(screen.getByText('Last 30 Days')).toBeInTheDocument();
    expect(screen.getByText('Likes Received')).toBeInTheDocument();
    expect(screen.getByText('Comments Got')).toBeInTheDocument();
    expect(screen.getByText('Shares Got')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Likes Received'));
    expect(screen.getByText('Show All Metrics')).toBeInTheDocument();
    fireEvent.click(screen.getByText('By Post'));
    expect(screen.getByText(/Post-by-Post Engagement Comparison/i)).toBeInTheDocument();
  });

  it('renders TrendsPage executive analytics dashboard with filters and charts', () => {
    render(
      <BrowserRouter>
        <TrendsPage />
      </BrowserRouter>
    );

    expect(screen.getByText('University Research Trends & Activity')).toBeInTheDocument();
    expect(screen.getByText('Window Research Events')).toBeInTheDocument();
    expect(screen.getByText('Temporal Research Activity Trajectory')).toBeInTheDocument();
    expect(screen.getByText('Engagement Signal Mix')).toBeInTheDocument();
    expect(screen.getByText('Departmental Output & Activity Benchmark')).toBeInTheDocument();
    expect(screen.getByText('Topic Velocity & Poisson Z-Score Leaderboard')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter by School')).toBeInTheDocument();
  });

  it('renders enhanced AdminMembersPage, AdminMonitoringPage, and AdminReportsPage controls', () => {
    render(
      <BrowserRouter>
        <AdminMembersPage />
        <AdminMonitoringPage />
        <AdminReportsPage />
      </BrowserRouter>
    );

    expect(screen.getByText('+ Provision Scholar')).toBeInTheDocument();
    expect(screen.getByText('Export Roster CSV')).toBeInTheDocument();
    expect(screen.getByText(/Community Posts Inspector/i)).toBeInTheDocument();
    expect(screen.getByText('Security Audit Trail')).toBeInTheDocument();
    expect(screen.getByText(/Complete Institutional Member & Verified Faculty Roster/i)).toBeInTheDocument();
  });

  it('renders ResearchAssistantPage with Free-Tier AI model selector and grounded citations', () => {
    window.HTMLElement.prototype.scrollIntoView = () => {};
    render(
      <BrowserRouter>
        <ResearchAssistantPage />
      </BrowserRouter>
    );

    expect(screen.getByLabelText('Free-Tier AI Model')).toBeInTheDocument();
    expect(screen.getByText(/New Research Inquiry/i)).toBeInTheDocument();
  });
});
