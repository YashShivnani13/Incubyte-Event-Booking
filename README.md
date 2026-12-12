# Stagepass — Bilingual Event Ticket Booking System

Stagepass is a full-stack, bilingual (**English / हिन्दी**) Event Ticket Booking System built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Express**, and **Firebase Firestore** (connected strictly from the backend using server-side `.env` variables so no Firebase config or keys ever enter the frontend).

---

## Core Features

### User (Attendee) Role
- **Register & Sign In**: Create an account (`role: 'user'`) or sign in from the dedicated login screen.
- **Browse Upcoming Events**: View upcoming events with live seat counts, INR pricing, venue, and schedule.
- **Search & Filter**: Filter by keyword (title, venue, or event code), category (`Concert`, `Conference`, `Sports`, `Theatre`), date range, and price range.
- **Book Multiple Tickets**: Select 1 or more tickets up to `seatsAvailable` with atomic seat deduction.
- **Personal Bookings & Cancellation**: View upcoming, past, and cancelled reservations, and cancel confirmed bookings before an event starts (seats are automatically returned).

### Admin Role
- **Create, Update & Delete Events**: Manage event code, title, venue, category, description, schedule, ticket price, and capacity.
- **Increase & Decrease Seats**: Atomically adjust seat counts (`+` / `-`) on existing events with safety bounds preventing negative seats.
- **Manage Event Information & Bookings**: Monitor live stats (total events, upcoming events, confirmed bookings, tickets sold, revenue) and inspect bookings.

### Bilingual Support (English & हिन्दी)
- Switch between **English** and **हिन्दी** anytime from the Login screen or top navigation bar. Language preference persists across sessions.

---

## Security & GitHub-Ready Architecture

- **Zero Config or Secrets in Frontend**: The React client (`src/client/`) never imports Firebase or reads `VITE_FIREBASE_*` keys. All database and authentication operations go through `/api/*` on `server.ts`.
- **Signed Sessions & Scrypt Password Hashing**: Passwords are hashed server-side using `crypto.scrypt` with random per-user salts, and sessions use signed HMAC/JWT tokens.
- **Free Persistence Modes (Server-Side)**:
  1. **Firebase Cloud Firestore (Spark Free Tier)**: Set `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`, and `FIREBASE_MEASUREMENT_ID` in `.env` (gitignored).
  2. **Built-in Local JSON Database**: When Firebase environment variables are omitted, data persists locally in `.local-db/stagepass.json` (gitignored) with zero external services or costs.

---

## Setup & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Firebase Safely in `.env` (Never Commit `.env`)
```bash
cp .env.example .env
```
Fill in your Firebase project details inside `.env` (already ignored by `.gitignore`):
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

### 3. Run the App
```bash
npm run dev
```
The full-stack server and Vite UI run on `http://localhost:3000`.

### 4. Verify Before Pushing to GitHub
- Confirm `.env`, `.local-db/`, `node_modules/`, `dist/`, and any private credential files are untracked and ignored by `.gitignore`.
- Run tests and checks:
  ```bash
  npm test
  npm run lint
  npm run lint:rules
  npm run build
  ```

---

## My AI Usage

- **AI Tools Used**: Google AI Studio coding assistant.
- **How AI Was Used**:
  - Designed the separated client/server architecture so Firebase configuration stays strictly in server-side `.env` variables and never enters the Vite frontend bundle.
  - Practiced Red-Green-Refactor TDD by writing unit, API (`supertest`), and React Testing Library tests for validation, atomic ticket booking/cancellation, admin seat increment/decrement operations, and bilingual switching before implementing the modules.
  - Built the bilingual English/Hindi translation dictionary (`src/client/i18n/translations.ts`) covering authentication, event discovery, booking flows, error messages, and admin management controls.
- **Reflection on Workflow Impact**: Writing tests first clarified edge cases early—such as preventing seat reductions below `0`, disallowing cancellations after an event starts, and verifying that `role: 'admin'` cannot be self-assigned during public registration—while keeping the codebase clean, modular, and safe for GitHub.
