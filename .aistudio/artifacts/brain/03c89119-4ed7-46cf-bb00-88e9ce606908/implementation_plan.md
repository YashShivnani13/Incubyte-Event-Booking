# Stagepass Authentication Fix, Bug Resolution & Full-Viewport Redesign

This plan resolves the broken admin login and session-routing bugs, replaces the legacy admin account with `yash@admin.com` (using `yash@admin.com` as the password), persists local mock records across refreshes, and upgrades every screen from a narrow centered column into a full-width desktop workspace with a mobile navigation drawer and stacked mobile card views.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> **Confirmed Decisions from Clarification**
> - **Full-Screen Split Auth & Edge-to-Edge Workspace**: The Sign In / Create Account view will occupy the full viewport as a two-column split screen on desktop, and the Events Marketplace, Event Details, My Bookings, and Admin Dashboard will span the full desktop width instead of sitting inside narrow centered columns.
> - **Sole Admin & Mandatory Admin Routing**: The old admin credential (`admin@gmail.com`) will be removed and replaced with `yash@admin.com` (password: `yash@admin.com`). Whenever an admin signs in, opens the root route with a saved session, or is redirected after login, the app will always route them directly to the Admin Dashboard.
> - **Mobile Drawer & Stacked Card Views**: Narrow mobile screens (`< 768px`) will use a dedicated slide-over/slide-down navigation drawer triggered from a compact header and render admin data tables (`Events`, `Bookings`, `Users`, `Analytics`) as stacked touch-friendly cards instead of cramped horizontal tables.

---

### 1. Overview & Core Concept

- **What It Does**: Stagepass is an event discovery, multi-ticket reservation, and event operations platform supporting two distinct user experiences: an attendee storefront (browse, search, filter, view event details, book/cancel tickets in INR) and a protected operations dashboard for the sole platform administrator (`yash@admin.com`) to manage events, seat capacity, bookings, user roles, and category analytics.
- **Target Audience / Persona**:
  - *Event Attendees* browsing upcoming concerts, conferences, sports, and theatre shows on both desktop monitors and smartphones.
  - *Platform Administrator* (`yash@admin.com`) managing event schedules, seat inventory, and platform reservations from a full-viewport control console.
- **Key Value**: Eliminates the broken admin redirect and stale-session trap, fixes state loss on browser refresh, prevents mobile navigation overflow, and delivers a cohesive, full-bleed modern interface across every breakpoint.

---

### 2. User Experience & Visual Design

#### Key User Flows
1. **Authentication Entry (Full-Screen Split View)**:
   - Unauthenticated visitors opening the app land on the full-viewport Auth screen.
   - Left desktop showcase panel highlights live-event photography behind a deep slate/indigo contrast scrim, concise Stagepass value pillars (real-time seat locks, transparent INR pricing, instant cancellations), and clean visual balance.
   - Right full-height interactive panel hosts the **Sign In** / **Create Account** form, password visibility toggle, `Remember me` persistence checkbox, `Forgot password?` inline recovery helper, `Continue with Google`, and one-click demo credential helpers (including `yash@admin.com` for Admin and the demo Attendee).
   - Signing in as `yash@admin.com` routes directly to the Admin Dashboard; signing in or registering as an attendee routes to the Events Marketplace (or the requested protected event/bookings page).
2. **Always-On Admin Routing & Protected Access**:
   - Any signed-in admin opening the root landing route or `/auth` (including after a browser refresh with a remembered session) is immediately routed to `/admin`.
   - Regular users or guests attempting to visit `/admin` are redirected cleanly to `/` or `/auth` with an informative error notification.
3. **Full-Width Attendee Storefront & Contiguous Booking Flow**:
   - Top Navigation adheres strictly to a clean 3-zone desktop layout (`Brand wordmark` — `Events / My Bookings` — `User profile & Sign Out`) and collapses into a compact bar + touch-friendly mobile drawer (`44px+` tap targets) on phones.
   - Marketplace spans edge-to-edge with a balanced full-width hero showcase, unified search/category/date/INR-price filter bar (with validation feedback for inverted min/max bounds), and a responsive 1 / 2 / 3 / 4-column event grid.
   - Event Details upgrades to a desktop two-column Product Detail layout (7-column hero visual + highlights on the left; 5-column contiguous booking module with INR unit price, live seat counter, ticket stepper, live total, and primary `Book Tickets` CTA on the right) plus a compact sticky bottom booking bar on mobile (`<= 15%` viewport height).
   - My Bookings spans full container width with user profile header, WAI-ARIA `Upcoming Bookings` / `Past Bookings` tabs, event thumbnails, booking details modal, and cancellation confirmation flow.
4. **Edge-to-Edge Admin Operations Console**:
   - Full-viewport split workspace: persistent `260px` dark left sidebar (`Events`, `Bookings`, `Users`, `Analytics`, `Settings`, `Logout`) on desktop (and accessible section switcher + mobile drawer on mobile), paired with a full-width top KPI header (`Total Events`, `Upcoming Events`, `Total Bookings`, `Tickets Sold`) and fluid management canvas.
   - On desktop (`>= 768px`), management views render high-density tabular grids with `tabular-nums` alignment; on mobile (`< 768px`), those same datasets automatically render as clean stacked summary cards with `44px+` action buttons (`+ Seats`, `Edit`, `Delete`, `Grant Admin`).

#### Visual Identity & Theme
- **Aesthetic Direction**: Refined high-contrast dark midnight structural chrome (`#0E0D20` / `#121127`) paired with crisp neutral light workspaces (`#FAFAFB` canvas, `#FFFFFF` elevated surfaces) — blending editorial ticketing polish with disciplined SaaS console clarity.
- **Color Palette & 60-30-10 Discipline**:
  - *60% Dominant Canvas*: Cool off-white `#FAFAFB` for attendee and admin workspaces; deep midnight `#0E0D20` for the Auth showcase and Admin navigation rail.
  - *30% Structural Surfaces*: Pure white `#FFFFFF` cards and tables with `1px` `#E2E8F0` hairline borders, subtle `#F1F5F9` segmented controls, and soft pastel icon wells inside the 4 Admin KPI cards.
  - *10% Focused Accent*: Indigo `#4F46E5` for primary CTAs, active tabs, and focus rings; warm amber `#F59E0B` reserved strictly for high-emphasis hero/brand highlights; semantic emerald `#16A34A`, amber `#D97706`, and crimson `#DC2626` paired always with explicit text labels (never color alone).
- **Typography & Hierarchy**:
  - *Display*: `Plus Jakarta Sans` (`clamp(2.25rem, 4vw, 3.5rem)` with `text-wrap: balance` on hero headlines; `20px–30px` on section headings).
  - *Body*: `DM Sans` (`15px–16px` readable prose, `12px–14px` compact labels and table cells).
  - *Data & Currency*: `JetBrains Mono` with `tabular-nums` across all INR prices (`₹`), seat counts, timestamps, event codes, and dashboard metrics.
- **Component & Anti-Slop Discipline**:
  - Replace static colored pill badges on cards with clean unboxed typographic metadata (`Category · EVENT-CODE`) separated by `·` dividers.
  - Single-level card elevation (`shadow-xs` or `1px` border — never cards inside cards or thick left accent borders).
  - Single-line controls (`whitespace-nowrap shrink-0`), `>= 44x44px` touch targets on mobile, `<= 200ms` compositor-only transitions (`transform`, `opacity`), and `prefers-reduced-motion` support.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Removing Legacy Admin & Sanitizing Stale Browser Sessions**
  - *Chosen Approach*: Remove `admin@gmail.com` completely from seeded accounts, seed `yash@admin.com` (`password: yash@admin.com`, `uid: mock-admin-1`) as the sole predefined admin, and purge any legacy `admin@gmail.com` credential or active session persisted in `localStorage` during gateway initialization.
  - *Why*: Previous testing left stale `admin@gmail.com` credentials/sessions in browser storage, causing login mismatches and stale roles. Cleaning legacy entries guarantees `yash@admin.com` works immediately even without manually clearing browser data.
  - *Alternatives Considered*: Keeping both `admin@gmail.com` and `yash@admin.com` — rejected because the user explicitly requested removing the old admin.

- **Decision 2: Routing Admins Exclusively to `/admin` Across All Entry Points**
  - *Chosen Approach*: Update root entry routing so any authenticated admin landing on `/` (including after a browser refresh), `/auth`, or logging in via email/password is always redirected to `/admin`.
  - *Why*: Matches the confirmed user preference and solves the exact symptom where persisted sessions kept returning admins to the normal user Marketplace on `/`.
  - *Alternatives Considered*: Letting `/` render the Marketplace for admins with only a header link to `/admin` — rejected because it confuses admin login verification and contradicts the user's choice.

- **Decision 3: Persisting Mock Events, Bookings & User Profiles in Browser Storage**
  - *Chosen Approach*: Extend the local mock repositories to persist user profiles, event mutations, and ticket bookings alongside auth sessions when browser `localStorage` is available (while keeping an isolated in-memory storage option for deterministic unit tests).
  - *Why*: Previously, refreshing the page preserved the logged-in user session while wiping newly registered user profiles, newly created events, and confirmed bookings—a major functional bug.
  - *Alternatives Considered*: Keeping events and bookings memory-only — rejected because refreshing the app after creating an event or booking a ticket silently lost user data.

- **Decision 4: Responsive Dual Rendering (Desktop Tables + Mobile Stacked Cards & Drawer)**
  - *Chosen Approach*: Render structured data tables on `md+` screens and purpose-built stacked summary cards on `< md` viewports, paired with an accessible slide-over/slide-down mobile navigation drawer inside the top bar.
  - *Why*: Horizontal table scrolling and multi-link desktop headers break usability on 375px–430px phone screens. Dual responsive markup keeps desktop density high while giving mobile users comfortable `44px+` touch targets.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

#### System Architecture & Routing Flow
```
┌──────────────────────────────────────────────────────────────────────┐
│                        Browser Storage Layer                         │
│  (Auth Session & Credentials │ Users │ Events │ Bookings │ Bookmarks)│
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   Domain Services & Auth Context                     │
│  AuthService ──► EventService ──► BookingService ──► AdminService    │
│  (Resolves isAdmin, enforces validation, guards bookings & deletes)  │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
        ┌──────────────────────────┼──────────────────────────┐
        ▼                          ▼                          ▼
┌───────────────┐        ┌───────────────────┐      ┌──────────────────┐
│  /auth Route  │        │  Attendee Routes  │      │   /admin Route   │
│ Full-Screen   │        │  /  /events/:id   │      │  Sidebar Shell   │
│ Split Login & │───────▶│  /bookings        │      │  KPI Strip       │
│ Register View │        │  (Non-Admin Only) │      │  Desktop Tables  │
└───────┬───────┘        └─────────┬─────────┘      │  Mobile Cards    │
        │                          │                └────────▲─────────┘
        └──── (yash@admin.com / isAdmin === true) ───────────┘
```

#### Data Model & State
- **Auth & User Profile**: Stores `uid`, normalized `email`, `displayName`, and authoritative `role` (`'admin' | 'user'`). Sole seeded admin: `yash@admin.com` (`password: yash@admin.com`). Public registration always creates `'user'` and ignores or omits any role assignment.
- **Event Catalog**: Stores `id`, unique uppercase `eventCode`, `name`, `venue`, `category`, `description`, `dateTime`, `ticketPricePaise` (integer INR paise), `seatsAvailable`, `totalSeats`, and `imageUrl` (validated against local assets or HTTPS URLs with automatic fallback artwork).
- **Bookings**: Stores `id`, `userId`, `userEmail`, event snapshot fields, `tickets`, `totalPricePaise`, `status` (`'confirmed' | 'cancelled'`), `bookedAt`, and `cancelledAt`.

#### Interactive Component & State Mapping
- **Top Navigation & Mobile Drawer**:
  - Desktop shows 3 clean zones (`Brand` — `Nav Links` — `User & Sign Out`).
  - Mobile (`< md`) toggles an accessible drawer (`aria-expanded`, Escape/backdrop/route-change close) containing primary links, active user badge, and Sign Out.
- **Full-Screen Split Auth Screen**:
  - Validates required fields, email format, duplicate email conflicts, password strength (`>= 6` chars with letters & numbers), and invalid credentials with inline `role="alert"` banners.
  - Supports `Sign In` / `Create Account` mode toggle, password show/hide toggle, `Remember me` session persistence toggle, `Forgot password?` inline guide, Google sign-in, and quick-fill preset buttons (`Attendee` and `yash@admin.com` Admin).
- **Marketplace & Search Filter Bar**:
  - Full-width layout with live keyword search, category segmented buttons, collapsible `Date & Price` drawer, invalid price-range guard (shows non-blocking validation guidance if `Min Price > Max Price` or negative), `Load More Events` cursor pagination, loading skeletons, empty state with `Reset Filters`, and quick `Book Tickets` modal.
- **Event Details & Contiguous Purchase Module**:
  - 2-column desktop split (`7/5` columns) with `Back to Events`, persisted `Save event` bookmark toggle, live seat indicator, `TicketQuantitySelector` stepper (`-`, numeric input, `+`) synced with live INR total, confirmation modal, post-booking receipt banner, and mobile sticky bottom CTA bar.
- **My Bookings**:
  - Owner-isolated booking list split into WAI-ARIA `Upcoming Bookings` and `Past Bookings` tabs, event thumbnails, `View Details` modal, and `Cancel Booking` confirmation modal that atomically restores seats.
- **Admin Console**:
  - Protected route redirecting unauthenticated users to `/auth` and non-admins to `/`.
  - Edge-to-edge sidebar switching between `Events`, `Bookings`, `Users` (with `Grant Admin`), `Analytics` (by category), and `Settings`, plus `Create Event`, `Edit Event`, `+ Seats`, and `Delete Event` (blocked if confirmed bookings exist).
  - Responsive breakpoint switching: full-width tables on desktop (`md+`) and stacked touch cards on mobile (`< md`), with loading skeletons, retryable error alerts, and filter/empty states.
