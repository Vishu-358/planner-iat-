-- Opt-in, per-category parent sharing enforced by Row Level Security (replaces shared_summaries from 001).
drop table if exists shared_summaries;
alter table parent_links alter column share set default '{}';
create table shared_summaries(student_id uuid references auth.users on delete cascade,
  kind text not null check (kind in ('study','backlog','syllabus','tests','sleep','screen','achievements')),
  data jsonb not null, updated_at timestamptz not null default now(), primary key(student_id,kind));
alter table shared_summaries enable row level security;
create policy student_all on shared_summaries for all using (student_id=auth.uid()) with check (student_id=auth.uid());
-- A parent can SELECT a category only if the student accepted the link AND switched that category on. No parent write policies exist.
create policy parent_read on shared_summaries for select using (exists(select 1 from parent_links l
  where l.student_id=shared_summaries.student_id and l.parent_id=auth.uid() and l.accepted and coalesce((l.share->>shared_summaries.kind)::boolean,false)));
create table parent_invites(code text primary key, student_id uuid not null references auth.users on delete cascade, created_at timestamptz not null default now());
alter table parent_invites enable row level security;
create policy own_invites on parent_invites for all using (student_id=auth.uid()) with check (student_id=auth.uid());
create function claim_invite(p_code text) returns void language plpgsql security definer set search_path=public as $$
declare s uuid; begin
  select student_id into s from parent_invites where code=p_code and created_at>now()-interval '7 days';
  if s is null then raise exception 'Invalid or expired code'; end if;
  insert into parent_links(student_id,parent_id,accepted) values(s,auth.uid(),false) on conflict do nothing;
  delete from parent_invites where code=p_code; end $$;
