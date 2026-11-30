-- AIR 1 COMMAND CENTER: minimal cloud schema. App state is one validated JSON document per student.
create table profiles(id uuid primary key references auth.users on delete cascade, role text not null check (role in ('student','parent')) default 'student');
create table app_state(user_id uuid primary key references auth.users on delete cascade, state jsonb not null, updated_at timestamptz not null default now());
create table parent_links(student_id uuid references auth.users on delete cascade, parent_id uuid references auth.users on delete cascade,
  share jsonb not null default '{"study":true,"backlog":true,"sleep":true,"activities":false}', accepted boolean not null default false,
  primary key(student_id,parent_id));
create table shared_summaries(student_id uuid references auth.users on delete cascade, day date not null, summary jsonb not null, primary key(student_id,day));
alter table profiles enable row level security; alter table app_state enable row level security;
alter table parent_links enable row level security; alter table shared_summaries enable row level security;
create policy own_profile on profiles for all using (id=auth.uid()) with check (id=auth.uid());
create policy own_state on app_state for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy student_links on parent_links for all using (student_id=auth.uid()) with check (student_id=auth.uid());
create policy parent_sees_link on parent_links for select using (parent_id=auth.uid());
create policy student_summaries on shared_summaries for all using (student_id=auth.uid()) with check (student_id=auth.uid());
-- Parents can only READ summaries the student chose to share, via an accepted link. No parent write access anywhere.
create policy parent_reads_summary on shared_summaries for select using (exists(select 1 from parent_links l where l.student_id=shared_summaries.student_id and l.parent_id=auth.uid() and l.accepted));
