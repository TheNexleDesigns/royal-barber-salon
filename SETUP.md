# Royal Barber Salon — Setup Guide (Phase 1)

This covers everything needed to get the **foundation** (database, auth, booking
engine core) running locally and deployed. Later phases add the actual pages
and dashboards on top of this foundation.

## 1. Create the Supabase project

1. Go to https://supabase.com → **New Project**.
2. Name it `royal-barber-salon`, pick a region close to Trinidad (e.g. US East),
   and set a strong database password — save it somewhere safe, you'll need it
   for the connection string.
3. Wait ~2 minutes for provisioning.
4. Go to **Project Settings → API**. Copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (keep secret, server-only)
5. Go to **Project Settings → Database → Connection string**. Copy both the
   **Transaction pooler** (port 6543) URL into `DATABASE_URL` and the
   **Session/Direct** (port 5432) URL into `DIRECT_URL`, swapping in your
   database password.

## 2. Configure Supabase Auth

1. **Authentication → Providers** → ensure Email is enabled.
2. **Authentication → Sign In / Up** → since registration collects a phone
   number and username rather than email-first, enable **Phone** as a sign-in
   identifier too, or keep email as the Supabase identity and store
   phone/username in the `User` table (this is what the schema assumes —
   simpler, no SMS provider needed).
3. **Authentication → URL Configuration** → set Site URL to your future
   production domain, and add `http://localhost:3000` to Redirect URLs for
   local dev.
4. Roles (`CUSTOMER`, `BARBER`, `OWNER`, `SUPER_ADMIN`) are stored both in the
   `User` table (Prisma) and mirrored into each user's `app_metadata.role` in
   Supabase Auth — the RLS policies and middleware both check
   `app_metadata.role`. You'll set this when an account is created (a Supabase
   Edge Function or server action sets it on sign-up; covered in Phase 2).

## 3. Install dependencies and configure environment

```bash
cd royal-barber-salon
npm install
cp .env.example .env
# now fill in .env with the real values from steps 1–2
```

## 4. Run the database migration

```bash
npx prisma migrate dev --name init
```

This creates every table from `prisma/schema.prisma` in your Supabase
Postgres database.

## 5. Apply Row Level Security policies

Open the Supabase **SQL Editor** and run the contents of
`supabase/migrations/0001_rls_policies.sql`. This locks every table down so
customers can only see their own data and staff (`OWNER`/`SUPER_ADMIN`/`BARBER`)
can see everything.

## 6. Run it locally

```bash
npm run dev
```

Visit `http://localhost:3000`.

## 7. Deploy to Vercel

1. Push this project to a GitHub repository.
2. Go to https://vercel.com → **Add New → Project** → import the repo.
3. In **Environment Variables**, add everything from your `.env` (all of
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`,
   `NEXT_PUBLIC_SITE_URL` — set this to your real Vercel domain once you have
   one).
4. Build command: `npm run build` (default). Output: Next.js preset (default).
5. Deploy. On first deploy, run the Prisma migration against production once
   from your machine (pointed at the production `DATABASE_URL`/`DIRECT_URL`):
   ```bash
   npx prisma migrate deploy
   ```
6. Re-run the RLS SQL (step 5) against the production database too — Prisma
   migrations don't carry RLS policies.

## What's included in this phase

- `prisma/schema.prisma` — every table in the spec (users, customers, barbers,
  locations, services, appointments, payments, loyalty, badges, referrals,
  inventory, reviews, gallery, audit logs, settings, multi-location support)
- `supabase/migrations/0001_rls_policies.sql` — row-level security
- `src/lib/supabase/client.ts` / `server.ts` — typed Supabase clients
- `src/middleware.ts` — session refresh + role-based route protection for
  `/dashboard` (customer) and `/admin` (owner/staff)
- `src/lib/booking-engine.ts` — slot generation + booking validation (no
  double-booking, no past bookings, business-hours enforcement)
- `tailwind.config.ts` — Royal Barber Salon brand theme (black + light sea
  green)

## Phase 2 additions

Phase 2 adds the public website, customer auth, and customer dashboard on top
of the Phase 1 foundation.

- **Seed sample services** so the site isn't empty on first run:
  ```bash
  npx prisma db seed
  ```
- **Auth note:** Supabase Auth requires an email identity. Since registration
  collects only full name, username, phone, and password, the app generates a
  synthetic email (`username@customers.royalbarbersalon.app`) behind the
  scenes — customers never see or use it; they log in with their username or
  phone number.
- **Pages added:** `/`, `/about`, `/services`, `/gallery`, `/reviews`,
  `/contact`, `/login`, `/register`, and the customer portal at `/dashboard`
  (overview, booking flow, appointments, profile).
- **Owner/admin portal** (`/admin`) is Phase 3 — not yet built. The middleware
  already redirects non-staff away from `/admin`, so it's safe to build into.

## What's next (Phase 3)

- Owner command center (today's appointments, live queue, revenue snapshot)
- Appointment management, calendar views, customer management
- Walk-in entry, check-in queue, payments/receipts (cash-based, per your setup)

Say "start phase 3" when you're ready.

## Phase 3 additions

The owner/admin portal is now live at `/admin` (protected — only `OWNER`,
`SUPER_ADMIN`, or `BARBER` roles can access it; everyone else is redirected
to `/dashboard`).

- **`/admin`** — Command Center: today's appointments, live queue, daily/
  weekly/monthly revenue, new customers this month, low-stock inventory
  alerts, unread notification count
- **`/admin/queue`** — Live queue with check-in → in-service → completed
  flow, walk-in entry form, waiting list view. Completing a visit
  automatically increments the customer's visit count, awards 10 loyalty
  points, and creates a haircut record
- **`/admin/appointments`** — Day-by-day appointment list with prev/next date
  navigation, staff-created bookings (by customer phone number), and cancel
  **`/admin/customers`** — Live search by name/phone/username, owner notes,
  membership level changes, restrict/ban toggle
- **`/admin/payments`** — Cash collection against completed appointments
  (generates a receipt number), recent receipts list, refund toggle
- **Customer side:** added the "I'm Here" check-in button on
  `/dashboard/appointments` so customers can check themselves into the queue

### Setting yourself up as Owner

New accounts default to the `CUSTOMER` role. To make your own account an
`OWNER`, run this once after registering (Supabase SQL Editor):

```sql
update "User" set role = 'OWNER' where phone = '+1XXXXXXXXXX';
```

Then go to **Authentication → Users** in the Supabase dashboard, find that
user, and set `app_metadata` to `{"role": "OWNER"}` so the middleware route
guard recognizes it too.

You'll also need at least one `Barber` row and one `Location` row for the
booking engine and queue to have something to attach appointments to — the
seed script creates the location; add a barber via Prisma Studio
(`npx prisma studio`) for now until Phase 4 adds a barber-management screen.

## What's next (Phase 4)

- Loyalty program rules engine, badges/achievements automation, referral
  tracking UI, 21/28-day haircut reminders
- Analytics center (charts), inventory management screens, reviews
  moderation, gallery management, announcements
- Multi-barber scheduling UI, business hours/holiday management

Say "start phase 4" when you're ready.

## Phase 4 additions

- **Badges & achievements** — completing a visit now auto-awards First
  Visit / 10 / 25 / 50 / 100-visit badges and notifies the customer
- **Referrals** — registration accepts an optional referral code;
  completing the referred customer's first visit awards the referrer 25
  loyalty points automatically
- **`/dashboard/rewards`** — customer-facing loyalty points, referral code,
  available rewards, referral status, and points history
- **21/28-day reminders** — `src/app/api/cron/reminders/route.ts`, triggered
  daily by `vercel.json`'s cron config. Set a `CRON_SECRET` env var (any long
  random string) — the endpoint rejects requests without the matching
  bearer token
- **`/admin/analytics`** — revenue trend (30 days), popular services, peak
  hours, customer retention, charted with Recharts
- **`/admin/inventory`** — add/remove items, quantity adjust, low-stock
  highlighting
- **`/admin/reviews`** — approve / hide / delete customer reviews (customers
  submit from `/dashboard/appointments`)
- **`/admin/gallery`** — add photos by URL, reorder, delete
- **`/admin/announcements`** — post promotions / holiday hours / closures /
  general announcements; active ones now show as a banner on the homepage
- **`/admin/settings`** — default business hours, holiday/blocked dates, and
  an **Emergency Closure** toggle that immediately blocks new bookings
  shop-wide and shows a closure banner on the homepage

### Gallery photo URLs

There's no file upload pipeline yet — paste a direct image URL (e.g. upload
to Supabase Storage's public bucket first, or use any image host). A proper
upload form using Supabase Storage is a good Phase 5 candidate if you want
it.

## What's next (Phase 5 — candidates)

- Supabase Storage-backed photo uploads (gallery + haircut before/after
  photos) instead of pasting URLs
- Smart rebooking recommendation logic (currently `nextRecommendedVisit` is
  a field with no automation behind it yet)
- Barber management screen (currently barbers must be added via Prisma
  Studio) and barber-specific schedules/performance tracking
- Global search across customers/appointments/payments/services
- Multi-location switching in the UI (the schema already supports it)
- Audit log viewer
- Polish: loading skeletons, toast notifications instead of inline messages,
  mobile nav collapse for the admin sidebar

Say "start phase 5" if you'd like me to keep building, or let me know which
of the above matters most for getting this live first.

## Phase 5 additions

- **Smart rebooking** — completing a visit now computes
  `nextRecommendedVisit` from the customer's average gap between past
  visits (defaults to 21 days until there's history), and sets their
  favorite service / preferred barber from haircut history
- **`/admin/barbers`** — add an existing customer as a barber by phone
  number, toggle active/inactive, set a weekly schedule per day, and see
  this month's completed cuts + revenue per barber
- **`/admin/locations`** — add locations, mark one primary (new bookings go
  to whichever location is primary), toggle active/inactive
- **`/admin/search`** — one search box across customers, appointments,
  payments (by receipt number), services, reviews, and inventory
- **`/admin/audit-log`** — the most recent 100 audit log entries with actor
  and timestamp
- **Real gallery uploads** — `/admin/gallery` now has an actual file picker
  that uploads to Supabase Storage, alongside the old paste-a-URL option

### Set up the Supabase Storage bucket (required for gallery uploads)

1. Supabase dashboard → **Storage** → **New bucket** → name it `gallery` →
   toggle **Public bucket** on → Create.
2. That's it for read access. For uploads to work from the admin UI, add a
   storage policy allowing staff to write:
   ```sql
   create policy "Staff can upload gallery photos"
     on storage.objects for insert
     with check (bucket_id = 'gallery' and auth.is_staff());
   ```
   (Run this in the SQL Editor — it reuses the `auth.is_staff()` helper from
   `0001_rls_policies.sql`.)

### Known gaps / honest limitations

- **Multi-location booking isn't location-aware yet.** Adding a second
  location works in `/admin/locations`, but the customer booking flow
  always books against whichever location is primary — there's no
  location picker in `/dashboard/book` yet. Fine for one shop, incomplete
  for two operating simultaneously.
- **Barber accounts still need to register as a customer first** before
  being promoted — there's no direct "invite a barber" auth flow.
- **None of this has been run against a real Supabase project by me.**
  I don't have a way to execute Next.js/Prisma/Supabase in this
  environment, so treat this as a strong starting point that needs a real
  test pass, not a guarantee it's bug-free. Likely first issues: TypeScript
  strictness errors on `prisma generate` output types, and RLS policies
  needing tweaks once you see real auth tokens flowing through.

## Phase 8 additions

- **Waitlist automation** — this was fully unimplemented before now. When
  any appointment is cancelled (customer or staff), the longest-waiting
  matching waitlist entry gets offered that freed slot automatically, with
  a 15-minute acceptance window (`src/lib/waitlist.ts`). A second cron job
  (`/api/cron/waitlist-expiry`) expires unanswered offers and cascades to
  the next person. Customers can now actually join a waitlist from
  `/dashboard/book` when a date is fully booked, and accept/leave offers
  from the same page.
- **`/dashboard/receipts`** — customers can view payment history; "download"
  is the browser's native print-to-PDF for now (no PDF generation library
  wired up yet — flagging that as a real simplification, not a full
  invoice-PDF system).
- **`/admin/goals`** — revenue/customer/appointment goals with progress
  bars computed from real data for the date range you set.
- **`TESTING.md`** — a testing strategy doc, plus actual unit tests for the
  booking engine (`tests/booking-engine.test.ts`, Vitest). **I could not run
  these myself** — no network access to install `vitest`/`date-fns`/`zod` in
  my environment. Run `npm install && npm test` yourself; if anything
  fails, that's a real bug in the one piece of logic that most needs to be
  correct.

### Cron frequency note

`/api/cron/waitlist-expiry` is configured for every 5 minutes in
`vercel.json`. **Vercel's Hobby (free) plan only allows daily cron
schedules** — anything more frequent needs a Pro plan. If you're on Hobby,
either upgrade or change that schedule to something daily and accept that
expired offers won't cascade as promptly.

## Phase 9 additions

- **Supabase Realtime** — this was explicitly in your original brief
  ("Real-Time Features... Use Supabase Realtime for: Bookings, Queue
  Updates, Check-ins, Notifications...") and was still polling-based until
  now. The notification bell and `/admin/queue` now subscribe to live
  Postgres changes via Supabase Realtime — a customer checking in on their
  phone shows up on the shop's queue screen instantly, not after the next
  30-second poll. Polling is kept as a 60-second fallback in both places in
  case Realtime isn't enabled yet, so nothing breaks if you skip the next
  step.
- **Run `supabase/migrations/0002_enable_realtime.sql`** in the Supabase SQL
  Editor (after `0001_rls_policies.sql`) — this turns on Realtime
  publication for the `Appointment`, `WaitlistEntry`, and `Notification`
  tables. Without it, both screens still work, just via the 60-second
  fallback poll instead of instantly.
- **`.github/workflows/ci.yml`** — runs lint and the booking-engine unit
  tests automatically on every push/PR to `main`, via GitHub Actions. Free
  on public repos and private repos under GitHub's free-tier minutes.

### Honest gaps still remaining

At this point I believe every item from your original brief has been
addressed in some form. What's left is genuinely "nice to have," not "in
the brief and missing":
- Real PDF invoice generation (receipts are print-to-PDF today)
- A proper staff-invite email flow (new barbers can't log in until they
  have a real Supabase Auth identity — see Phase 6 notes)
- Integration/e2e tests beyond the booking-engine unit tests
- General polish: loading skeletons, animation refinement, accessibility
  pass

I won't keep inventing phases past this point without a specific ask — the
honest next step is deployment and a real test pass.

## Phase 7 additions

- **Notification Center** — a bell icon (top-right of both `/dashboard` and
  `/admin`) showing unread count, a dropdown list, mark-one-read and
  mark-all-read. Polls every 30 seconds; swapping this for Supabase
  Realtime subscriptions instead of polling is a good Phase 8 item.
- **SEO basics** — `src/app/sitemap.ts` and `src/app/robots.ts` (generates
  `/sitemap.xml` and `/robots.txt` automatically; `/dashboard`, `/admin`,
  and `/api` are excluded from indexing), plus `HairSalon` JSON-LD
  structured data on the homepage (pulls in your aggregate rating once you
  have reviews).
- **Basic rate limiting** on login and registration — 10 login attempts per
  5 minutes, 5 registrations per 15 minutes, keyed by IP
  (`src/lib/rate-limit.ts`). **Read the comment at the top of that file** —
  it's in-memory, so it only works within a single server instance. Vercel
  can run multiple instances under load, so this is a real but partial
  protection, not a guarantee. For production-grade protection, swap it for
  `@upstash/ratelimit` (a few lines of change, same call sites) or use
  Vercel's Firewall rate-limiting rules at the edge.

## Phase 6 additions

- **Toast notifications** — a global toast system (`src/components/ui/Toast.tsx`,
  mounted in the root layout) now backs the booking flow and the live
  queue's walk-in form, as a reference pattern. The other admin pages still
  use their original inline messages — adopting the same `useToast()` hook
  there is mechanical if you want it everywhere.
- **Mobile-friendly nav** — both the customer dashboard and the admin
  portal (now 15 links) use a collapsible `SidebarNav` component on mobile
  instead of a horizontal-scrolling strip.
- **Location-aware booking** — `/dashboard/book` now shows a location picker
  whenever more than one active location exists, and every slot/booking
  action threads `locationId` through properly. With a single location it's
  invisible, exactly as before.
- **Bug fix:** the middleware's role check was reading
  `user.user_metadata.role` instead of `user.app_metadata.role`.
  `user_metadata` is client-settable, so a malicious sign-up payload could
  have set their own role — `app_metadata` (set only via the service-role
  client in `registerCustomer`) is the trustworthy one. Also added `BARBER`
  to the allowed roles for `/admin`, matching `requireStaff()` server-side
  (it allowed barbers in but middleware was blocking them — now consistent).
- **`/admin/barbers`** can now create a brand-new barber record (not just
  promote an existing customer) by adding a full name alongside the phone
  number.

### Known gap: staff-created barbers can't log in yet

Creating a barber this way makes a `User`/`Barber` row in the database, but
**not** a Supabase Auth identity — there's no email/password set up for
them, so they can't actually sign in to `/admin` themselves yet. This is
fine if the owner is the only one operating the admin portal day-to-day
(which matches the "one barber today" reality in your brief), but a real
staff-invite flow (e.g. an email/SMS invite link that lets them set their
own password via `supabase.auth.admin.inviteUserByEmail` or similar) is
still open if/when you bring on barbers who need their own login.
