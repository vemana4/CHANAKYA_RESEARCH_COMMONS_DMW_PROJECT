# Chanakya Research Commons
**Centralized University Research Collaboration Platform**  
*Institution: Chanakya University, Bangalore*  
*Project: Data Mining and Warehousing Mini-Project (2026–27)*  
*Scope: Complete Frontend Architecture, Design System & Interactive Client-Side Implementation*

---

## 🌟 Executive Summary

**Chanakya Research Commons** is a centralized, role-aware academic research discovery and collaboration platform tailored to the academic ecosystem of **Chanakya University, Bangalore**. It provides unified search across external scholarly open archives (arXiv, OpenAlex, Semantic Scholar), local university repositories, student-faculty discussions, intelligent research recommendations, and institutional analytics.

This project covers the complete frontend application across **four user roles**, incorporating all **nine core subsystems (F1–F9)** and **all 84 proposed routes**.

---

## 👥 Four Differentiated User Roles & Demo Credentials

The platform features tailored experiences, permissions, and dashboards for four university tracks. All accounts can be logged into via the role-specific login screens or switched dynamically with a **1-click Quick Role Switcher** in the top navigation bar and sidebar:

| Role | Demo Email | Password | Primary Workspace / Dashboard | Key Role Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **Student Scholar** | `student@demo.edu` | `demo123` | `/student/dashboard` | Discover papers, create collections, save literature, follow faculty mentors, submit thesis queries. |
| **Faculty & Guide** | `faculty@demo.edu` | `demo123` | `/faculty/dashboard` | Deposit university publications, broadcast student research calls, review student applicants, track citation velocity. |
| **Research Fellow** | `researcher@demo.edu` | `demo123` | `/researcher/dashboard` | Manage literature reviews, register preprints & DOIs, explore high-dimensional data mining papers, collaborate across schools. |
| **Administrator** | `admin@demo.edu` | `demo123` | `/admin/dashboard` | Access institutional analytics, monitor research trends, inspect real-time spam & scrapers, audit flagged posts, export CSV reports. |

---

## 🏛️ Subsystem Blueprint (F1 – F9 Implementation)

### 🔹 F1. Accounts and Profiles
- **Role-specific Authentication**: Dedicated login & registration tracks for Student, Faculty, Researcher, and restricted access for Administrator.
- **Academic Profiles**: Scholar photos, designations, department affiliation, bio, personal website/ORCID links, and research interest tag chips.
- **Following System**: Interactive `+ Follow` / `Following` toggle with real-time followers/following counters (`MEMBER-01`, `MEMBER-02`).
- **Profile Customization**: In-place profile editor modal (`PROFILE-01`, `PROFILE-02`).
- **Member Directory**: Filter by Academic School (all 6 Chanakya schools) and role track (`/members/directory`).

### 🔹 F2. Posts and Discussions
- **Community Feed**: Multi-view filtering (`For You / Latest`, `Following Mentors`, `Most Upvoted`, `Saved Posts`).
- **Post Composer**: Add title, research content, tag chips, attached library paper selector, external GitHub/arXiv links, and live preview toggle.
- **Interactions**: Upvoting with dynamic counter, nested comments with replies, copy discussion link, and moderation reporting modal.

### 🔹 F3. Research Library
- **Personal Collections**: Create public/private collections, rename, delete (`LIB-03`, `LIB-05`).
- **Saved Papers**: Save/unsave toggle from any card with automatic count updates.
- **Paper Deposit & Import**: Manual metadata deposition (`/library/add`) or 1-click DOI / arXiv resolution (`/library/import`).
- **Private Scholar Notes**: Add and persist literature review notes directly to individual paper records.
- **Reading History**: Automated tracking of recently accessed abstracts and papers.

### 🔹 F4. External Content Presentation
- **Scholarly Source Badges**: Direct visual tagging for `arXiv`, `OpenAlex`, `Semantic Scholar`, `Curated RSS`, and `University Repository`.
- **Bibliographic Metadata**: DOIs, arXiv IDs, authors, publication years, conference/journal names, and structured abstracts.
- **Citation Generator**: 1-click formatted citations in **APA**, **IEEE**, **BibTeX**, and **MLA** formats.

### 🔹 F5. Unified Search — Centerpiece
- **Four Integrated Result Panels**:
  1. *External Papers*: Scholarly open source publications with merged duplicate labels.
  2. *University Library*: Saved research papers and local repository records.
  3. *Researchers*: Faculty guides, postdocs, and student researchers.
  4. *Discussions*: Community peer-review posts and student queries.
- **Search Modes**: Semantic vector-style retrieval vs. Keyword exact search.
- **Filters & Sorting**: Filter by school, publication year, source, and sort by relevance, newest, citations, or saves.

### 🔹 F6. Recommendations
- **Three Core Streams**:
  - *A. Recommended Papers*: Based on active interests, recent searches, and saved collections.
  - *B. Recommended Collaborators*: Matching cross-school faculty and researchers.
  - *C. Association Rules*: "Members who saved this paper also saved..."
- **"Why Recommended" Context**: Clear explanation badge on each recommended card with dismiss (`REC-02`) and refresh (`REC-01`) controls.

### 🔹 F7. Trends and Monitoring
- **Trending Topics**: Growth percentage indicators, paper counts, and weekly activity timelines.
- **Spike Detection**: Visual alert tags for sudden bursts in publication or discussion velocity.
- **Time Range Filters**: Toggle trends across 7 Days, 30 Days, 90 Days, or 6 Months (`TREND-01`).
- **Topic Velocity Deep Dive**: Dedicated topic view (`/trends/:topic`) with 6-month historical trajectory charts.

### 🔹 F8. AI Research Assistant
- **Scholarly Chat Interface**: Multi-session inquiry history with "New Research Inquiry" and "Clear Chat".
- **Grounded Citations**: Responses feature citation numbers `[1]`, `[2]` linked to actual papers in the corpus.
- **Expandable Passages**: Interactive accordion revealing the exact source passage retrieved for each citation (`AI-05`).
- **Controls**: Copy response (`AI-03`), regenerate alternate answer (`AI-06`), and suggested starter prompts.

### 🔹 F9. Institutional Analytics (Administrator Only)
- **Executive KPIs**: Total members (1,482), total papers (3,418), saves (14,920), discussions (2,840), and health score.
- **Visualizations (Recharts)**:
  - *Donut Chart*: Member distribution across Students, Faculty, Researchers, and Admins.
  - *Area Chart*: Monthly output and save velocity over time.
  - *Bar Chart*: School-by-school research comparisons.
  - *Growth Velocities*: Cross-school research momentum indexes.
- **Real-Time Watchdog**: Live audit log of flagged content, rate limit anomalies, and scraper warnings.
- **Export Engine**: Client-side CSV report generator (`ADMIN-04`).

---

## 🏫 Academic Schools of Chanakya University

The platform models the six official academic schools of Chanakya University:
1. **School of Engineering**
2. **School of Biosciences**
3. **School of Management Sciences**
4. **School of Mathematics and Natural Sciences**
5. **School of Law, Governance and Public Policy**
6. **School of Arts, Humanities and Social Sciences**

---

## 🎨 Design System & Visual Hierarchy

- **Color Palette**:
  - Deep Institutional Navy: `#172B49`
  - Academic Blue: `#345C87`
  - Muted University Gold: `#B89453`
  - Warm Ivory Surface: `#F7F5F0`
  - Soft Neutral Gray: `#F1F3F6`
  - Dark Midnight Surface: `#101827` / `#172235`
- **Typography**: Clean, academic sans-serif (Inter) paired with serif editorial headings.
- **Theme Modes**: Full, flicker-free light mode and dark mode with persistent user preference.
- **Glassmorphism**: Subtle translucent navigation headers and cards with backdrop blur.

---

## 🚀 Getting Started & Local Development

### Prerequisites
- Node.js (v18+ or v20+)
- npm (v9+ or v10+)

### Installation
```bash
# Clone or navigate to the project directory
cd /Users/vemanahemanthbabu/Documents/datamining

# Install dependencies (React 18, React Router v6, Recharts, Lucide React, Tailwind CSS)
npm install
```

### Running the Application
```bash
# Start Vite development server
npm run dev
```
Open your browser at `http://localhost:3000` to interact with the application.

### Running Automated Test Suite
```bash
# Execute Vitest test suite
npm test
```
All store actions, role transitions, PaperCards, and component tests will execute in jsdom.

### Production Build
```bash
# Verify TypeScript types and generate production bundle
npm run build
```
Build assets will be packaged into the `dist/` directory.

---

## 🗺️ Complete Route Inventory (All 84 Routes)

### Public & Authentication
- `/` — University Commons Landing Page
- `/about` — About Chanakya Research Commons
- `/research-areas` — 6 Academic Schools & Research Areas
- `/members` — Public Member Directory
- `/publications` — Public Publications Archive
- `/help` — Help Centre & Frequently Asked Questions
- `/contact` — Bangalore Campus & Deanery Contacts
- `/privacy` — Privacy & DPDP Act Data Governance
- `/terms` — Terms of Academic Use
- `/auth` — Role Selection Hub (Student, Faculty, Researcher, Administrator)
- `/auth/student/login` — Student Scholar Login
- `/auth/faculty/login` — Faculty & Advisor Login
- `/auth/researcher/login` — Research Fellow Login
- `/auth/admin/login` — Administrator Restricted Access Console
- `/auth/student/register` — Student Registration
- `/auth/faculty/register` — Faculty Onboarding Form
- `/auth/researcher/register` — Researcher Affiliation Form
- `/auth/forgot-password` — Password Recovery
- `/auth/reset-password` — Credential Reset
- `/unauthorized` — 403 Access Denied
- `/session-expired` — Session Expiration Notification
- `/offline` — Cached Offline Library State

### Role-Specific Workspaces
- `/student/dashboard` — Student Personalized Workspace
- `/student/profile` — Student Research Profile
- `/student/profile/edit` — Student Profile Editor
- `/student/feed` — Student Discussion Feed
- `/student/library` — Student Saved Literature
- `/student/collections` — Student Curated Collections
- `/student/recommendations` — Student Research Matchmaking
- `/faculty/dashboard` — Faculty Advisor Workspace
- `/faculty/profile` — Faculty Profile & Lab Summary
- `/faculty/profile/edit` — Faculty Profile Editor
- `/faculty/publications` — Faculty Authored Works
- `/faculty/activity` — Faculty Research Velocity
- `/faculty/recommendations` — Cross-School Co-Investigators
- `/researcher/dashboard` — Postdoctoral Fellowship Workspace
- `/researcher/profile` — Researcher Profile
- `/researcher/profile/edit` — Researcher Profile Editor
- `/researcher/workspace` — Literature Synthesis Workspace
- `/researcher/publications` — Registered Preprints & DOIs
- `/researcher/collections` — Themed Research Collections

### Shared Research Platform
- `/search` — Unified Research Search Centerpiece
- `/search/results` — Search Results with 4 Result Panels
- `/papers/:id` — Paper Details, Citations & Notes
- `/library` — Research Library Home
- `/library/:id` — Library Paper Record
- `/library/add` — Manual Paper Deposition Form
- `/library/import` — DOI / arXiv Metadata Importer
- `/library/collections` — All Literature Collections
- `/library/collections/:id` — Collection Details & Manage
- `/community` — Academic Community Feed
- `/community/create` — Publish Discussion Composer
- `/community/edit/:id` — Edit Discussion
- `/community/:id` — Discussion Details & Nested Replies
- `/community/saved` — Bookmarked Discussions
- `/members/directory` — Scholar Directory & School Filters
- `/members/:id` — Scholar Public Profile
- `/members/:id/followers` — Scholar Followers List
- `/members/:id/following` — Scholar Following List
- `/recommendations` — Intelligent Recommendations Hub
- `/trends` — Trending Topics & Growth Velocities
- `/trends/:topic` — Topic Deep Dive & 6-Month Curves
- `/assistant` — AI Research Assistant & Citations
- `/assistant/:id` — Saved Assistant Inquiry Session
- `/notifications` — Platform Notification Center

### Administrator Workspace
- `/admin/dashboard` — Executive Analytics Overview
- `/admin/analytics` — Institutional Bibliometrics
- `/admin/analytics/departments` — Department Comparison
- `/admin/analytics/topics` — Active Topics Monitor
- `/admin/analytics/collaboration` — Cross-School Matrix
- `/admin/members` — Member Directory & Permission Oversight
- `/admin/members/:id` — Admin Member Inspection
- `/admin/content` — Content Moderation Log
- `/admin/monitoring` — Real-Time Activity & Flags
- `/admin/spam` — Anomaly & Crawler Watchdog
- `/admin/trends` — University Trend Configurations
- `/admin/reports` — Senate & Accreditation CSV Export

### Settings & System
- `/settings/account` — Profile & Department Preferences
- `/settings/profile` — Scholar Profile Configuration
- `/settings/appearance` — Light / Dark Theme Switch
- `/settings/notifications` — Alert Frequency Toggles
- `/settings/security` — Credential & Password Management
- `/settings/help` — Support Documentation
- `*` — 404 Not Found Page

---

## 🛡️ Scope Boundary Note

As specified in Phase 23 of the project blueprint, this codebase is an end-to-end **frontend implementation**. All backend APIs, vector embeddings, external crawler daemons, and database migrations are simulated via realistic client-side state, `localStorage` persistence, and rich academic datasets, ensuring a completely demonstrable application ready for evaluation.
