begin;
-- Existing free-form reports remain readable. This migration does not approve or publish anything.
alter table public.omkar_reports add column if not exists proposed_change jsonb;
alter table public.omkar_reports drop constraint if exists omkar_reports_status_check;
alter table public.omkar_reports add constraint omkar_reports_status_check
  check (status in ('open','approved','resolved','dismissed'));

-- Publish a reviewed process and change its proposal status as one transaction.
create or replace function public.omkar_approve_process_suggestion(
 p_report uuid, p_editor uuid, p_key text, p_data jsonb, p_version integer, p_note text
) returns integer
language plpgsql security definer set search_path=public as $$
declare suggestion public.omkar_reports%rowtype; next_version integer;
begin
 if not exists(select 1 from omkar_admins where user_id=p_editor) then raise exception 'Administrator required'; end if;
 select * into suggestion from omkar_reports where id=p_report for update;
 if not found or suggestion.status <> 'open' or suggestion.proposed_change is null then raise exception 'Version conflict: proposal changed'; end if;
 if p_key !~ '^process:[a-z0-9][a-z0-9-]{0,149}$' then raise exception 'Invalid process key'; end if;
 if suggestion.proposed_change->>'scope' = 'new-process' then
  if suggestion.page_path <> '/processes' or p_version <> 0 or p_data->'createdFromProposal' is distinct from 'true'::jsonb then raise exception 'Invalid new process approval'; end if;
 elsif suggestion.page_path <> ('/processes/' || split_part(p_key, ':', 2)) then
  raise exception 'Invalid process suggestion target';
 end if;
 next_version := public.omkar_publish(p_key,p_data,p_version,p_editor);
 update omkar_reports set status='approved',admin_note=p_note,updated_at=now() where id=p_report;
 return next_version;
end;
$$;
revoke all on function public.omkar_approve_process_suggestion(uuid,uuid,text,jsonb,integer,text) from public,anon,authenticated;
grant execute on function public.omkar_approve_process_suggestion(uuid,uuid,text,jsonb,integer,text) to service_role;
commit;
