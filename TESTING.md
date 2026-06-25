# Testing Strategy

A pragmatic, layered approach — not "test everything," but test the parts
where a bug actually costs money or trust (double-bookings, wrong charges,
wrong access control).

## 1. Unit tests — pure logic, no database or network

**What:** `src/lib/booking-engine.ts` (slot generation, conflict detection,
business-hours enforcement) and `src/lib/waitlist.ts` (offer/expiry logic).
These are pure functions — no I/O — which makes them cheap and fast to test
exhaustively.

**Included:** `tests/booking-engine.test.ts` using Vitest, covering:
- Full-day slot generation with no conflicts
- Slot exclusion when it overlaps an existing appointment
- Past-time exclusion
- Per-barber conflict isolation (barber A's booking doesn't block barber B)
- Past-booking rejection, outside-hours rejection, conflict rejection,
  and the happy path

**Run it:**
```bash
npm install
npm test
```

**Honest disclosure:** I wrote these tests but could not execute them myself
— my environment has no network access to install `date-fns`/`zod`/`vitest`
(npm registry returns 403). Run `npm test` yourself before trusting them;
if anything fails, the booking engine itself almost certainly has a real
bug worth fixing before this goes live, since that file handles the one
thing that absolutely cannot be wrong: not double-booking the chair.

**Worth adding next:** equivalent unit tests for `src/lib/waitlist.ts`
(offer creation, expiry-and-cascade-to-next-person) and for the loyalty/
badge-threshold logic in `src/app/admin/queue/actions.ts`.

## 2. Integration tests — server actions against a real (test) database

Server actions (`"use server"` files) are where most business rules live:
booking creation, payment recording, role checks. These touch Prisma, so
they need a real Postgres instance to test meaningfully — mocking Prisma
gives false confidence.

**Recommended approach (not yet built):**
- A separate Supabase project (or local Postgres via Docker) used only for
  tests, reset between runs (`prisma migrate reset`)
- Vitest + a thin test harness that creates a fixture customer/service/
  location, calls the server action directly (they're just async functions,
  importable in tests), and asserts on the resulting database state
- Priority order if you build this incrementally:
  1. `createAppointment` — no double-booking, respects business hours,
     respects "one active booking per customer"
  2. `recordPayment` — correct amount, correct receipt number uniqueness
  3. `updateAppointmentStatus` — completing a visit correctly increments
     visits, awards points, awards badges at the right thresholds
  4. `registerCustomer` / `loginCustomer` — role assignment, rate limiting
     kicks in after the configured attempt count

## 3. Manual / exploratory testing (do this first, honestly)

Given the size of this codebase and that none of it has been run yet, the
highest-value next step isn't more automated tests — it's clicking through
the real app once it's deployed:

- [ ] Register a customer account, confirm login works with username and
      with phone number
- [ ] Promote yourself to `OWNER` (see SETUP.md), confirm `/admin` loads
- [ ] Add a service, a location, a barber
- [ ] Book an appointment as the customer, confirm it shows in
      `/admin/appointments` and `/admin/queue`
- [ ] Check in, start service, complete — confirm loyalty points, badge,
      and haircut record all get created
- [ ] Cancel an appointment that has someone on the waitlist for that
      service — confirm the waitlist offer notification arrives
- [ ] Record a cash payment, confirm the receipt shows on
      `/dashboard/receipts`
- [ ] Try booking the same slot twice (two browser tabs) — confirm the
      second one is rejected, not silently double-booked
- [ ] Trigger the emergency closure toggle, confirm booking is blocked and
      the homepage banner appears

## 4. End-to-end tests (future candidate)

Playwright would be the natural choice given this is a Next.js app, but
it's a bigger lift (browser automation, fixtures, CI setup) and lower
priority than getting the manual pass above done first. Worth revisiting
once the app has real usage and you want regression protection before each
deploy.

## What's intentionally not tested

Visual/styling regressions, exact copy/wording, and the charts in
`/admin/analytics` (low risk if wrong — visible immediately, not silently
costing money like a booking conflict would).
