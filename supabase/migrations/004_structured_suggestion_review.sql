-- Existing free-form reports remain readable. This migration does not approve or publish anything.
alter table public.omkar_reports add column if not exists proposed_change jsonb;
alter table public.omkar_reports drop constraint if exists omkar_reports_status_check;
alter table public.omkar_reports add constraint omkar_reports_status_check
  check (status in ('open','approved','resolved','dismissed'));
