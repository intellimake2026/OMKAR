begin;
alter table public.omkar_reports add column if not exists proposal jsonb;
-- Publish the exact stored submission and mark it resolved in one transaction.
create or replace function public.omkar_approve_diagram(p_report uuid,p_editor uuid,p_note text) returns integer
language plpgsql security definer set search_path=public as $$
declare r omkar_reports%rowtype; current_data jsonb; new_version integer; content_key text;
begin
 if not exists(select 1 from omkar_admins where user_id=p_editor) then raise exception 'Administrator required'; end if;
 select * into r from omkar_reports where id=p_report for update;
 if not found or r.status<>'open' or r.proposal is null then raise exception 'Proposal conflict'; end if;
 content_key:=r.proposal->>'key';
 if content_key not like 'process:%' or jsonb_typeof(r.proposal->'diagram')<>'object' then raise exception 'Invalid proposal'; end if;
 perform pg_advisory_xact_lock(hashtextextended(content_key,0));
 select data into current_data from omkar_content where key=content_key;
 new_version:=omkar_publish(content_key,coalesce(current_data,'{}'::jsonb)||jsonb_build_object('diagram',r.proposal->'diagram','name',r.proposal->'diagram'->>'title','description',r.proposal->'diagram'->>'description'),(r.proposal->>'version')::integer,p_editor);
 update omkar_reports set status='resolved',admin_note=p_note,updated_at=now() where id=p_report;
 return new_version;
end;$$;
revoke all on function public.omkar_approve_diagram(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.omkar_approve_diagram(uuid,uuid,text) to service_role;
commit;
