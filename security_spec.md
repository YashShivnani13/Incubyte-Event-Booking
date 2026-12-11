# Stagepass Security Specification (Phase 0 — Payload-First Security TDD)

## 1. Core Data & Security Invariants

1. **Public Registration Cannot Grant Admin Access**: Creating `users/{uid}` is strictly restricted to `uid == request.auth.uid` with `role == 'user'`. Users cannot self-promote in `users/{uid}` or create/modify `admins/{uid}`.
2. **PII Isolation**: `users/{uid}` and `bookings/{bookingId}` contain personal emails and reservation records. Reads (`get` and `list`) are restricted exclusively to the document owner (`uid == request.auth.uid`) or an authoritative administrator (`exists(/databases/$(database)/documents/admins/$(request.auth.uid))`).
3. **Unique Event Code Enforcement**: Creating or changing an event's `eventCode` requires atomically writing/swapping `eventCodes/{eventCode}` in the same Firestore transaction (`existsAfter` / `!existsAfter`).
4. **Future-Only Bookings & Cancellations**: Neither a booking nor a cancellation may succeed once `event.dateTime <= request.time`.
5. **Exact INR Paise Pricing & Integer Tickets**: `tickets` must be a whole integer `>= 1`, `unitPricePaise` must match `event.ticketPricePaise`, and `totalPricePaise` must equal `event.ticketPricePaise * tickets`.
6. **Coupled Seat Inventory Transitions**: A non-admin user can only update `events/{eventId}.seatsAvailable` when simultaneously creating a valid `bookings/{lastBookingId}` (decrementing by exact `tickets`) or cancelling their own `confirmed` booking (incrementing by exact `tickets`) in the same atomic batch/transaction.
7. **Single Cancellation Lock**: Once a booking reaches `status == 'cancelled'`, it is terminally locked and cannot be cancelled or modified again.
8. **Strict Key Allowlists & Boundary Limits**: Every document write validates `hasAll`, `hasOnly`, string length bounds, ID regex (`^[a-zA-Z0-9_\-]+$`), and server timestamps (`request.time`).

---

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Expected Result |
| :--- | :--- | :--- | :--- |
| 1 | Self-assigned `role: "admin"` on user signup | `users/{uid}` (create) | `PERMISSION_DENIED` |
| 2 | Unprivileged user inserting themselves into `admins/{uid}` | `admins/{uid}` (create) | `PERMISSION_DENIED` |
| 3 | User reading another user's profile PII (`users/{otherUid}`) | `users/{otherUid}` (get) | `PERMISSION_DENIED` |
| 4 | Non-admin attempting to create or delete an event | `events/{eventId}` (create/delete) | `PERMISSION_DENIED` |
| 5 | Admin creating an event without atomic `eventCodes/{code}` lock | `events/{eventId}` (create) | `PERMISSION_DENIED` |
| 6 | Shadow / Ghost field injection (`isVerified: true`) on booking or event | `events/{id}` / `bookings/{id}` | `PERMISSION_DENIED` |
| 7 | Oversized ID poisoning (`> 128` chars or invalid chars in doc ID) | `events/{badId}` / `bookings/{badId}` | `PERMISSION_DENIED` |
| 8 | Booking an event whose `dateTime` has already passed | `bookings/{id}` (create) | `PERMISSION_DENIED` |
| 9 | Tampered `totalPricePaise` (paying `1` paise instead of `unitPricePaise * tickets`) | `bookings/{id}` (create) | `PERMISSION_DENIED` |
| 10 | Fractional or zero/excess `tickets` (`0`, `-1`, `1.5`, or `> seatsAvailable`) | `bookings/{id}` (create) | `PERMISSION_DENIED` |
| 11 | Direct seat tampering on `events/{id}` without an atomic matching booking | `events/{id}` (update) | `PERMISSION_DENIED` |
| 12 | Cancelling another user's booking, double-cancelling, or cancelling after event start | `bookings/{id}` (update) | `PERMISSION_DENIED` |
