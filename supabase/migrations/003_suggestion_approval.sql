begin;
alter table public.omkar_reports drop constraint if exists omkar_reports_status_check;
alter table public.omkar_reports add constraint omkar_reports_status_check check (status in ('open','approved','resolved','dismissed'));
commit;
