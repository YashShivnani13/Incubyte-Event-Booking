# Stagepass — Bilingual Event Ticket Booking System

Stagepass is a full-stack, bilingual (**English / हिन्दी**) Event Ticket Booking System built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Express**, and **Firebase Firestore / Auth** (kept strictly behind server-side APIs so no Firebase configuration or keys ever enter the frontend bundle).

---

## Core Features

### Attendee (User) Experience
- **Authentication & Role Routing**: Dedicated split-screen Sign In / Create Account flow with strong password validation; public registration always provisions standard attendee accounts (`role: 'user'`).
- **Upcoming Events Discovery**: Browse upcoming events across Indian cities (`Concert`, `Conference`, `Sports`, `Theatre`) with live seat badges, INR pricing, event guides (lineup, venue notes, Terms & Conditions, FAQs, Google Maps links), and client-side search/category/date/price filtering.
- **Tiered Ticket Booking & Digital Passes**: Choose **Silver**, **Gold**, or **VIP** (or custom admin-configured ticket tiers), select ticket quantities with an itemized INR bill breakdown, complete atomic bookings with live seat deduction, and view a confirmation pass with tearable gate stub and scannable **Entry QR**.
- **My Bookings & Pre-Show Cancellation**: Filter personal passes by `Upcoming`, `Past`, `Cancelled`, or `All`, inspect scannable Entry QR codes (`STAGEPASS|...` & `PASS-...`), and cancel confirmed tickets before the event starts to restore seat availability automatically.
- **Account Settings & Bilingual UI**: Update display name and switch seamlessly between **English** and **हिन्दी** from the header, auth screen, or Settings modal with persisted language preference.

### Administrator Experience
- **Admin Dashboard**: View real-time platform KPIs (`Total Events`, `Upcoming Events`, `Tickets Sold`, `Confirmed Revenue`), search events, filter bookings by event, and browse large datasets smoothly with cursor-based pagination (`Load More Events` / `Load More Bookings`).
- **Event Lifecycle & Capacity Controls**: Create, update, and delete events (preventing deletion when confirmed bookings exist), configure custom ticket tiers and Google Maps links, and atomically increase or decrease seat capacity (`+` / `-`) without dropping below already booked seats.
- **Attendee Roster & Gate QR Scanner**: Inspect per-event attendee bookings and verify passes on-site via **live webcam scanning**, **QR image upload**, or **manual QR payload / `PASS-` code lookup**, with single-action or auto check-in and duplicate scan protection.

---

## Architecture, Performance & Security

- **Zero Config or Secrets in Frontend**: The React SPA (`src/client/`) communicates exclusively via `/api/*` endpoints and never bundles Firebase SDKs or `VITE_FIREBASE_*` keys.
- **Repository Abstraction (`IAppStore`)**: Business services (`AuthService`, `EventService`, `BookingService`) depend on clean repository interfaces backed by either:
  1. **Firebase Cloud Firestore & Auth**: Activated automatically when `FIREBASE_*` variables are configured in server-side `.env`.
  2. **Built-in Local JSON Store**: Persists to `.local-db/stagepass.json` (gitignored) when no external credentials are supplied.
- **Read/Write & Caching Optimizations**:
  - **Multi-Layer Caching**: Client-side `ApiCache` (TTL + in-flight request deduplication + mutation prefix invalidation), HTTP `Cache-Control` headers, and server-side `CachedAppStore` (`user:id`, `events:upcoming`, `events:list`, `events:item`, `bookings:user`, `admin:stats`).
  - **Zero Redundant Auth Reads**: Authenticated request context (`req.authUser.user`) is forwarded into downstream service calls instead of re-fetching `users/{uid}` in route handlers.
  - **Query & Write Efficiency**: Upcoming events (`dateTimeIso > nowIso`) are queried and cached separately from past events; admin analytics read pre-aggregated counters (`analytics/overview`) with `startAfter` cursor pagination; mutations use partial `updateDoc` / `tx.update` writes and single-read atomic QR check-ins (`checkInBookingAtomic`).
- **Auth & Validation**: Server-side `crypto.scrypt` per-user salted password hashing, HMAC-signed JWT session tokens, shared strict TypeScript validators (`src/shared/validators.ts`), and hardened `firestore.rules`.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, React Router, Vite, Tailwind CSS v4, Lucide Icons, Motion, `qrcode`, `jsqr`
- **Backend**: Node.js, Express, TypeScript (`tsx`), `jsonwebtoken`, Firebase JS SDK (server-side)
- **Testing & Tooling**: Vitest, Supertest, React Testing Library, User Event, ESLint (`@firebase/eslint-plugin-security-rules`)

---

## Setup & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (`.env`)
Copy `.env.example` to `.env` (already ignored by `.gitignore`):
```bash
cp .env.example .env
```
Optionally add your Firebase project credentials inside `.env` (leave blank to run immediately with the local JSON database):
```env
PORT=3000
FIREBASE_API_KEY=your-api-key
FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
FIREBASE_MESSAGING_SENDER_ID=your-sender-id
FIREBASE_APP_ID=your-app-id
FIREBASE_MEASUREMENT_ID=your-measurement-id
```

### 3. Start the Development Server
```bash
npm run dev
```
The Express backend and Vite frontend run together on `http://localhost:3000`.

### 4. Run Tests, Type Checking, Rules Lint & Build
```bash
npm test          # Run backend & frontend Vitest suites
npm run lint      # Run TypeScript compiler checks (tsc --noEmit)
npm run lint:rules # Validate firestore.rules
npm run build     # Build production Vite bundle
```

### 5. Pre-Push Git Checklist
- Confirm `.env`, `.local-db/`, `node_modules/`, `dist/`, and any Firebase service account files are ignored by `.gitignore`.
- Ensure all prompt logs in `prompts/` contain no secrets or personal credentials.

---

## My AI Usage

### AI Tools Used
- **Google AI Studio / Gemini:** Used for architecture discussions, implementation assistance, test generation, debugging, and code improvements.
- **ChatGPT:** Used for reviewing technical decisions, understanding implementation trade-offs, refining prompts, and evaluating AI-generated code.

### How AI Was Used

- **Architecture and Technical Planning:** Used AI to explore the application architecture, define frontend and backend responsibilities, plan REST API endpoints, and evaluate authentication, database, and security approaches.

- **Test-Driven Development (Red-Green-Refactor):** Used AI assistance to write tests before implementation, identify edge cases, and improve test coverage. This included frontend component tests, authentication flows, event management, ticket booking, and booking cancellation.

- **Frontend Development:** Used AI to assist with React and TypeScript components, responsive layouts, form validation, navigation, authentication states, event details, booking flows, and the admin dashboard.

- **Backend Foundation:** Used AI to assist with setting up the Express application, environment configuration, middleware, health-check endpoint, and backend tests.

- **Debugging and Code Quality:** Used AI to investigate errors, review implementation approaches, improve naming and code structure, and identify potential security and validation issues.

### Reflection on AI's Impact on My Workflow

AI helped accelerate development and made it easier to explore implementation approaches, understand unfamiliar concepts, and identify edge cases. However, generated code was not accepted blindly. I reviewed the changes, evaluated architectural decisions, and used automated tests, TypeScript checks, and production builds to verify the implementation.

Following the Red-Green-Refactor approach helped keep development focused on defined requirements and expected behaviour. The experience also taught me the importance of understanding AI-generated code, particularly around authentication, authorization, data consistency, and application security.

**AI was used as a development assistant, while the final technical decisions, code review, testing, and responsibility for the implementation remained mine.**