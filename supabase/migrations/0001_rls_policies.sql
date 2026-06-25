-- Royal Barber Salon — Row Level Security
-- Run this in the Supabase SQL Editor AFTER running `prisma migrate deploy`.
-- Prisma creates the tables; this file locks them down.

-- Helper: read the caller's role out of their JWT app_metadata
create or replace function auth.user_role()
returns text
language sql stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'CUSTOMER');
$$;

create or replace function auth.is_staff()
returns boolean
language sql stable
as $$
  select auth.user_role() in ('OWNER', 'SUPER_ADMIN', 'BARBER');
$$;

-- ── USERS ─────────────────────────────────────────────
alter table "User" enable row level security;

create policy "Users can view their own row"
  on "User" for select
  using (id = auth.uid()::text or auth.is_staff());

create policy "Users can update their own row"
  on "User" for update
  using (id = auth.uid()::text);

create policy "Staff can manage all users"
  on "User" for all
  using (auth.user_role() in ('OWNER', 'SUPER_ADMIN'));

-- ── CUSTOMER ──────────────────────────────────────────
alter table "Customer" enable row level security;

create policy "Customers view own profile"
  on "Customer" for select
  using (
    "userId" = auth.uid()::text or auth.is_staff()
  );

create policy "Customers update own profile"
  on "Customer" for update
  using ("userId" = auth.uid()::text);

create policy "Staff manage customers"
  on "Customer" for all
  using (auth.is_staff());

-- ── APPOINTMENT ───────────────────────────────────────
alter table "Appointment" enable row level security;

create policy "Customers view own appointments"
  on "Appointment" for select
  using (
    "customerId" in (select id from "Customer" where "userId" = auth.uid()::text)
    or auth.is_staff()
  );

create policy "Customers create own appointments"
  on "Appointment" for insert
  with check (
    "customerId" in (select id from "Customer" where "userId" = auth.uid()::text)
  );

create policy "Customers cancel/reschedule own pending appointments"
  on "Appointment" for update
  using (
    "customerId" in (select id from "Customer" where "userId" = auth.uid()::text)
    and status in ('PENDING', 'CONFIRMED')
  );

create policy "Staff manage all appointments"
  on "Appointment" for all
  using (auth.is_staff());

-- ── PAYMENT ───────────────────────────────────────────
alter table "Payment" enable row level security;

create policy "Customers view own payments"
  on "Payment" for select
  using (
    "customerId" in (select id from "Customer" where "userId" = auth.uid()::text)
    or auth.is_staff()
  );

create policy "Staff manage payments"
  on "Payment" for all
  using (auth.is_staff());

-- ── HAIRCUT RECORD ────────────────────────────────────
alter table "HaircutRecord" enable row level security;

create policy "Customers view own haircut history"
  on "HaircutRecord" for select
  using (
    "customerId" in (select id from "Customer" where "userId" = auth.uid()::text)
    or auth.is_staff()
  );

create policy "Staff manage haircut records"
  on "HaircutRecord" for all
  using (auth.is_staff());

-- ── NOTIFICATION ──────────────────────────────────────
alter table "Notification" enable row level security;

create policy "Users view own notifications"
  on "Notification" for select
  using ("userId" = auth.uid()::text);

create policy "Users mark own notifications read"
  on "Notification" for update
  using ("userId" = auth.uid()::text);

create policy "Staff create notifications"
  on "Notification" for insert
  with check (auth.is_staff());

-- ── PUBLIC READ-ONLY TABLES (services, gallery, reviews, announcements) ──
alter table "Service" enable row level security;
create policy "Anyone can view active services"
  on "Service" for select using (true);
create policy "Staff manage services"
  on "Service" for all using (auth.is_staff());

alter table "GalleryPhoto" enable row level security;
create policy "Anyone can view gallery"
  on "GalleryPhoto" for select using (true);
create policy "Staff manage gallery"
  on "GalleryPhoto" for all using (auth.is_staff());

alter table "Review" enable row level security;
create policy "Anyone can view approved reviews"
  on "Review" for select using (status = 'APPROVED' or auth.is_staff());
create policy "Customers submit reviews"
  on "Review" for insert
  with check ("customerId" in (select id from "Customer" where "userId" = auth.uid()::text));
create policy "Staff manage reviews"
  on "Review" for update using (auth.is_staff());

alter table "Announcement" enable row level security;
create policy "Anyone can view active announcements"
  on "Announcement" for select using (true);
create policy "Staff manage announcements"
  on "Announcement" for all using (auth.is_staff());

-- ── STAFF-ONLY OPERATIONAL TABLES ─────────────────────
alter table "InventoryItem" enable row level security;
create policy "Staff only inventory" on "InventoryItem" for all using (auth.is_staff());

alter table "Expense" enable row level security;
create policy "Staff only expenses" on "Expense" for all using (auth.is_staff());

alter table "AuditLog" enable row level security;
create policy "Staff only audit log" on "AuditLog" for select using (auth.is_staff());
create policy "System inserts audit log" on "AuditLog" for insert with check (true);

alter table "Goal" enable row level security;
create policy "Staff only goals" on "Goal" for all using (auth.is_staff());

alter table "Setting" enable row level security;
create policy "Staff only settings" on "Setting" for all using (auth.is_staff());
