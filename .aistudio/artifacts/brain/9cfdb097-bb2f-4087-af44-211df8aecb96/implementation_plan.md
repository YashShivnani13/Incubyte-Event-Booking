# Stagepass — Event Ticket Booking System (Firebase Client SDK Architecture)

A full-stack serverless Event Ticket Booking System built with React, strict TypeScript, Vite, Tailwind CSS, React Router, Firebase Authentication SDK, and Cloud Firestore accessed directly from the client via atomic transactions and hardened Firestore Security Rules—with zero `firebase-admin`, zero service account credentials, and zero backend IAM permissions.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Client-Only Architecture & Security Trade-Offs**
> Removing the Express / Firebase Admin SDK backend eliminates service account IAM complexity, shifting all authorization, data integrity, and atomic transaction enforcement to **Hardened Firestore Security Rules** (`firestore.rules`) paired with **Firestore Client Transactions** (`runTransaction`).

- **Firebase Client SDK Only**: Uses `firebase/app`, `firebase/auth`, and `firebase/firestore` exclusively in the React frontend. No `firebase-admin` package, no service account keys, and no server-side IAM roles are used anywhere.
- **Secure Out-of-Band Admin Provisioning**: Public registration and Google Sign-In can only create `users/{uid}` documents with `role: 'user'` (enforced by `firestore.rules`). The `admins/{uid}` collection is locked against client self-registration (`allow create` forbidden to non-admins); initial admin privileges are provisioned directly in the Firebase Console (or Emulator seed during testing), and existing admins can grant admin access to other users from the Admin Console.
- **INR Integer Paise & Firestore `Timestamp`**: Ticket prices and booking totals are stored strictly as integer paise (`ticketPricePaise`, `unitPricePaise`, `totalPricePaise`), and event dates/booking timestamps use native Firestore `Timestamp` values (`serverTimestamp()` for audit fields).
- **Tamper-Proof Atomic Rules**: `firestore.rules` uses `getAfter()` and `existsAfter()` cross-document validation to enforce unique `eventCode` locks (`eventCodes/{code}`), exact ticket price multiplication (`unitPricePaise * tickets`), future-event checks (`event.dateTime > request.time`), and exact seat-count deltas during booking and cancellation.

---

## 1. Overview & Core Concept

- **What It Does**: Enables attendees to register/sign in (Email/Password + Google), browse paginated upcoming events, search and filter by name, venue, category, date range, and INR price range, book multiple tickets atomically, view personal bookings, and cancel confirmed bookings before an event begins. Enables administrators to create, update, and delete events, enforce unique event codes, add seat blocks, and manage event records.
- **Target Audience**:
  - **Attendees (Regular Users)**: Event-goers booking concerts, conferences, sports, and theatre tickets in INR (`₹`) with instant inventory updates and self-service cancellations.
  - **Event Organizers (Admins)**: Verified administrators managing event listings, unique event codes, and seat availability.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Authentication Flow (Email/Password + Google Sign-In)**:
   - Dedicated Login and Registration views using Firebase Client Auth SDK (`createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `signInWithPopup` with `GoogleAuthProvider`), creating/syncing `users/{uid}` safely with `role: 'user'`.
2. **Paginated Event Discovery & Multi-Criteria Filtering**:
   - Crisp light-mode marketplace showing upcoming events (`dateTime > now`) with cursor pagination (`startAfter` + `limit`), keyword search (name/venue), category tabs (`All`, `Concert`, `Conference`, `Sports`, `Theatre`), date range, and INR price range filters.
3. **Atomic Ticket Booking & My Bookings**:
   - **Book** button disables cleanly when `seatsAvailable === 0` or `dateTime <= now`. Selecting `1..seatsAvailable` tickets triggers a Firestore `runTransaction()` that creates `bookings/{bookingId}` and decrements `events/{eventId}.seatsAvailable` atomically.
   - **My Bookings** queries `bookings` scoped by `where('userId', '==', uid)` ordered newest first, showing INR totals (`₹` formatted from integer paise) and a **Cancel** action for confirmed future bookings (`runTransaction()` marking `cancelled` and returning seats).
4. **Admin Event & Seat Management Console**:
   - Admin-gated route (verified against `admins/{uid}`) for creating events with unique `eventCode` locks, updating event details, deleting events, and adding seats atomically.

### Visual Identity & Theme

- **60-30-10 Light-Mode Palette**: Alabaster canvas (`#FAFAFB`) and white cards (`#FFFFFF`); cool slate surfaces (`#F1F5F9`), hairline `1px` borders (`#E2E8F0`), slate ink (`#0F172A` / `#475569`); deep cobalt indigo (`#4F46E5`) primary CTAs paired with semantic text labels (`#16A34A`, `#D97706`, `#DC2626`).
- **Typography (2+1 Rule)**: `Plus Jakarta Sans` display headings (`text-wrap: balance`), `DM Sans` body prose, `JetBrains Mono` (`tabular-nums`) for event codes, timestamps, seat inventory, and INR currency.
- **Top Bar & Zero-Pill Discipline**: Single-row 3-zone header (`Stagepass` wordmark, concise single-line nav links, single auth CTA) and unboxed `·`-separated card metadata.

---

## 3. Key Product Decisions & Trade-Offs (Client-Only Limitations)

- **Limitation 1: No Backend REST API (`POST /api/*`) or Server-Side Secrets**
  - *Constraint*: Without `firebase-admin` or backend IAM, a Node/Express server cannot act as a privileged database authority, and client apps cannot keep an `ADMIN_BOOTSTRAP_SECRET` confidential.
  - *Safest Alternative*: Replace server controllers/routes with SOLID TypeScript repository & service modules in the frontend calling Cloud Firestore directly via `runTransaction()`, enforce all invariants mathematically inside `firestore.rules`, and provision the initial `admins/{uid}` record out-of-band in the Firebase Console (or Emulator seed during tests).

- **Limitation 2: Cross-Document Integrity Without a Trusted Server**
  - *Constraint*: Direct client writes mean a malicious user could bypass the React UI and call Firestore REST endpoints directly.
  - *Safest Alternative*: Enforce strict `firestore.rules` using `get()`, `getAfter()`, and `existsAfter()` so Firestore rejects any booking with tampered pricing, past event dates, invalid ticket counts, uncoupled seat decrements, duplicate `eventCode`s, or double cancellations.

- **Limitation 3: Full-Text Substring Search & Combined Range Queries**
  - *Constraint*: Firestore queries support one inequality/range field per query without third-party search engines and lack native case-insensitive substring matching.
  - *Safest Alternative*: Store normalized `nameLower` and `venueLower` fields, index `(dateTime)`, `(category, dateTime)`, and `(ticketPricePaise, dateTime)` in `firestore.indexes.json`, query the primary indexed range (`dateTime > now` + optional `category`) with cursor pagination, and apply secondary text/price filters deterministically on the client.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture Diagram

```
┌───────────────────────────────────────────────────────────────────────────┐
│                React + TypeScript + Vite SPA (Browser)                    │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ UI Views & Components (Marketplace, Auth, My Bookings, Admin Console)│  │
│  └──────────────────────────────────┬──────────────────────────────────┘  │
│                                     ▼                                     │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ Domain Services (SOLID Business Rules, Paise & Timestamp Validators)│  │
│  └──────────────────────────────────┬──────────────────────────────────┘  │
│                                     ▼                                     │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ Segregated Repository Interfaces (IEventRepo, IBookingRepo, IUserRepo)│ │
│  └───────────────────────┬──────────────────────────┬──────────────────┘  │
│                          ▼                          ▼                     │
│  ┌──────────────────────────────────┐  ┌───────────────────────────────┐  │
│  │ Firestore Repositories           │  │ Mock Repositories             │  │
│  │ • firebase/auth + firestore      │  │ • Fast Red-Green-Refactor TDD │  │
│  │ • Client runTransaction()        │  │ • Vitest + RTL Component Tests│  │
│  │ • Cursor pagination (startAfter) │  └───────────────────────────────┘  │
│  └───────────────────────┬──────────┘                                     │
└──────────────────────────┼────────────────────────────────────────────────┘
                           │ HTTPS (User Firebase ID Token)
                           ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                 Google Firebase Platform (Client SDK Only)                │
│                                                                           │
│  • Firebase Auth (Email/Password + Google Sign-In)                        │
│  • Hardened firestore.rules (Zero-Trust Validation, getAfter/existsAfter) │
│  • Cloud Firestore + Composite Indexes (users, admins, events,            │
│    eventCodes, bookings)                                                  │
└───────────────────────────────────────────────────────────────────────────┘
```

### Data Model & Transactional Rules

- **`users/{uid}`**: `uid`, `email`, `displayName`, `role` (`'user'` on creation; readable only by owner or admin), `createdAt` (`Timestamp`), `updatedAt` (`Timestamp`).
- **`admins/{uid}`**: `uid`, `email`, `grantedBy`, `grantedAt` (`Timestamp`). Read-only to owner/admins; writes strictly restricted to existing admins (initial admin added via Firebase Console / Emulator seed).
- **`events/{eventId}`**: `id`, `eventCode`, `name`, `nameLower`, `venue`, `venueLower`, `category`, `description`, `dateTime` (`Timestamp`), `ticketPricePaise` (`int >= 0`), `seatsAvailable` (`int >= 0`), `totalSeats` (`int >= 0`), `lastBookingId` (`string | null`, enforces atomic seat-delta verification in `firestore.rules`), `imageUrl`, `createdAt`, `updatedAt`.
- **`eventCodes/{normalizedCode}`**: `eventId`, `eventCode`, `updatedAt` (`Timestamp`). Locked via `existsAfter`/`getAfter` inside `events` transactions.
- **`bookings/{bookingId}`**: `id`, `userId`, `userEmail`, `eventId`, `eventCode`, `eventName`, `venue`, `eventDateTime` (`Timestamp`), `tickets` (`int >= 1`), `unitPricePaise` (`int >= 0`), `totalPricePaise` (`int >= 0`), `status` (`'confirmed' | 'cancelled'`), `bookedAt` (`Timestamp`), `cancelledAt` (`Timestamp | null`).
