# Stagepass — Event Ticket Booking System

Stagepass is a full-stack serverless Event Ticket Booking System built with **React**, **TypeScript (strict mode)**, **Vite**, **Tailwind CSS**, **React Router**, **Firebase Authentication SDK**, and **Cloud Firestore** in an **npm workspaces** monorepo (`@stagepass/shared` and `@stagepass/frontend`).

---

## Key Capabilities

### Regular Users
- **Register & Sign In**: Email/Password registration & login forms plus Google Sign-In (`signInWithPopup`). Public registration always provisions `role: 'user'`.
- **Browse Upcoming Events**: Paginated catalog (`startAfter` cursor pagination) displaying upcoming events ordered chronologically with live seat availability and INR pricing (`₹` formatted from integer paise).
- **Search & Filter**: Filter by keyword (event name, venue, or event code), category (`Concert`, `Conference`, `Sports`, `Theatre`), date range, and INR price range.
- **Book Multiple Tickets**: Atomic Firestore `runTransaction()` books `1..seatsAvailable` whole tickets, computes exact `unitPricePaise * tickets`, and decrements `seatsAvailable`. Book buttons are disabled for sold-out or already-started events.
- **My Bookings & Cancellation**: View personal booking history (`userId`-isolated) and cancel confirmed bookings before an event starts—atomically marking the booking `cancelled` and returning seats to `seatsAvailable`.

### Administrators
- **Out-of-Band Admin Provisioning**: Public registration cannot assign admin privileges. Initial admin access is granted directly in Cloud Firestore (`admins/{uid}`), and existing admins can grant admin access to other registered users from the Admin Console.
- **Event Management**: Create events with transactional unique `eventCode` locks (`eventCodes/{code}`), update event details, add seats atomically, and delete events.

---

## Architecture & Security Highlights

- **SOLID Layering**: UI Components & Pages $\to$ Domain Services (`AuthService`, `EventService`, `BookingService`, `AdminService`) $\to$ Segregated Repository Interfaces (`IAuthGateway`, `IUserRepository`, `IEventReadRepository`, `IEventWriteRepository`, `IBookingRepository`) $\to$ Concrete `Firestore*` and `Mock*` implementations.
- **Precision & Timestamps**: All prices are stored and calculated as non-negative integer **paise (INR)**; all event dates and audit fields use native **Firestore `Timestamp`**.
- **Hardened `firestore.rules`**:
  - Zero-trust field allowlists (`hasAll` / `hasOnly`), string/integer boundaries, and `request.time` server timestamp enforcement.
  - Cross-document `getAfter()` / `existsAfter()` checks guaranteeing unique `eventCode` locks, exact INR paise calculations, future-event guards, single cancellation locking, and coupled seat-delta verification.
  - Audited with `@firebase/eslint-plugin-security-rules` and verified against the Dirty Dozen payloads in `firestore.rules.test.ts`.

---

## Local Setup & Running

### 1. Prerequisites
- Node.js 20+ and npm 10+
- Firebase CLI (`npm install -g firebase-tools`) if running local Emulators or deploying rules/indexes

### 2. Configure Environment & Install
Copy `.env.example` to `.env.local` (ignored by Git) and fill in your Firebase Web SDK values (`VITE_FIREBASE_*`), then install and run:
```bash
cp .env.example .env.local
npm install
npm run dev
```
The Vite dev server runs at `http://localhost:3000`.

### 3. Firebase Console Configuration (`incubyte-ebp`)
1. In **Firebase Console → Authentication → Sign-in method**, enable **Email/Password** and **Google**.
2. Deploy Firestore Security Rules and Composite Indexes to your project:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes --project incubyte-ebp
   ```
3. To provision your first Admin user securely:
   - Register or sign in via the app UI.
   - In **Firebase Console → Firestore Database**, create a document at `admins/<YOUR_AUTH_UID>` with fields:
     - `uid`: `<YOUR_AUTH_UID>` (string)
     - `email`: `<YOUR_EMAIL>` (string)
     - `grantedBy`: `"firebase-console"` (string)
     - `grantedAt`: current timestamp

---

## Running Tests & Verification

```bash
# Run shared domain + frontend unit & React Testing Library component tests
npm test

# TypeScript strict check
npm run lint

# Lint Firestore security rules
npm run lint:rules

# Run Firebase Emulator tests (requires Firebase Emulator Suite running)
firebase emulators:exec --only auth,firestore "npm run test:rules"

# Run Playwright E2E smoke tests
npm run test:e2e
```

---

## My AI Usage

- **AI Tools Used**: AI coding assistant inside Google AI Studio Build.
- **How AI Was Used**:
  - Collaborated on designing the Firebase Client SDK-only architecture, SOLID repository interfaces, and documenting the security trade-offs of a client-only deployment.
  - Generated `firebase-blueprint.json`, `security_spec.md`, hardened `firestore.rules`, `firestore.indexes.json`, and `firestore.rules.test.ts` covering the Dirty Dozen adversarial payloads.
  - Practiced Red-Green-Refactor TDD by writing failing Vitest unit and React Testing Library UI tests first (`validators.test.ts`, `services.test.ts`, `StagepassApp.test.tsx`) before implementing `@stagepass/shared` utilities, repositories, services, and React components.
- **Reflection on Workflow Impact**: Using AI to scaffold strict repository interfaces, Firestore security rule invariants, and test cases accelerated development while keeping business rules (`integer paise`, `Firestore Timestamp`, transactional seat locking) cleanly separated and independently testable.
