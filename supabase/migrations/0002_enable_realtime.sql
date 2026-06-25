-- Royal Barber Salon — Enable Realtime
-- Run this in the Supabase SQL Editor after 0001_rls_policies.sql.
-- This lets the admin Live Queue page and the customer/staff notification
-- bell receive live updates via Supabase Realtime instead of only polling.

alter publication supabase_realtime add table "Appointment";
alter publication supabase_realtime add table "WaitlistEntry";
alter publication supabase_realtime add table "Notification";

-- Note: RLS still applies to Realtime — a customer's browser will only
-- receive change events for rows their existing SELECT policies allow them
-- to see. Staff (OWNER/SUPER_ADMIN/BARBER) can see all Appointment and
-- WaitlistEntry rows per 0001_rls_policies.sql, so the admin queue page
-- receives every change; customers only receive changes to their own
-- Notification rows.
