-- Legacy Club App: tables and access rules.
-- Lives in the velo-house Supabase project, walled off from Velo House:
-- every lc_ table requires an active row in lc_members, which only
-- club admins (through the lc-admin function) can create.

create table if not exists public.lc_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  role text not null default 'coach' check (role in ('admin','coach')),
  active boolean not null default true,
  must_change_pw boolean not null default true,
  club_only boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.lc_teams (
  id text primary key,
  name text not null default '',
  age_group text not null default '',
  season text not null default '',
  archived boolean not null default false,
  coach_ids uuid[] not null default '{}',
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- team-scoped data
create table if not exists public.lc_players   (id text primary key, team_id text not null, data jsonb not null default '{}', updated_at timestamptz not null default now(), updated_by uuid);
create table if not exists public.lc_plans     (id text primary key, team_id text not null, data jsonb not null default '{}', updated_at timestamptz not null default now(), updated_by uuid);
create table if not exists public.lc_staffnotes(id text primary key, team_id text not null, data jsonb not null default '{}', updated_at timestamptz not null default now(), updated_by uuid);
create table if not exists public.lc_events    (id text primary key, team_id text not null, data jsonb not null default '{}', updated_at timestamptz not null default now(), updated_by uuid);
create index if not exists lc_players_team on public.lc_players(team_id);
create index if not exists lc_plans_team on public.lc_plans(team_id);
create index if not exists lc_staffnotes_team on public.lc_staffnotes(team_id);
create index if not exists lc_events_team on public.lc_events(team_id);

-- club-wide shared data
create table if not exists public.lc_templates (id text primary key, data jsonb not null default '{}', created_by uuid, updated_at timestamptz not null default now(), updated_by uuid);
create table if not exists public.lc_drills    (id text primary key, data jsonb not null default '{}', created_by uuid, updated_at timestamptz not null default now(), updated_by uuid);
create table if not exists public.lc_routines  (id text primary key, data jsonb not null default '{}', created_by uuid, updated_at timestamptz not null default now(), updated_by uuid);
create table if not exists public.lc_resources (id text primary key, data jsonb not null default '{}', created_by uuid, updated_at timestamptz not null default now(), updated_by uuid);
create table if not exists public.lc_settings  (id text primary key, data jsonb not null default '{}', created_by uuid, updated_at timestamptz not null default now(), updated_by uuid);

-- helpers (security definer so policies can check membership without recursion)
create or replace function public.lc_is_member() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from lc_members m where m.user_id = auth.uid() and m.active) $$;

create or replace function public.lc_is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from lc_members m where m.user_id = auth.uid() and m.active and m.role = 'admin') $$;

create or replace function public.lc_can_team(t text) returns boolean language sql stable security definer set search_path = public as
$$ select lc_is_admin() or (lc_is_member() and exists (select 1 from lc_teams x where x.id = t and auth.uid() = any(x.coach_ids))) $$;

-- a signed-in member clears their own "change starter password" flag
create or replace function public.lc_password_changed() returns void language sql security definer set search_path = public as
$$ update lc_members set must_change_pw = false where user_id = auth.uid() $$;

-- coaches can edit their team but not who coaches it
create or replace function public.lc_teams_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not lc_is_admin() and new.coach_ids is distinct from old.coach_ids then
    raise exception 'Only club admins can change a team''s coaches';
  end if;
  return new;
end $$;
drop trigger if exists lc_teams_guard on public.lc_teams;
create trigger lc_teams_guard before update on public.lc_teams for each row execute function public.lc_teams_guard();

-- row level security
alter table public.lc_members    enable row level security;
alter table public.lc_teams      enable row level security;
alter table public.lc_players    enable row level security;
alter table public.lc_plans      enable row level security;
alter table public.lc_staffnotes enable row level security;
alter table public.lc_events     enable row level security;
alter table public.lc_templates  enable row level security;
alter table public.lc_drills     enable row level security;
alter table public.lc_routines   enable row level security;
alter table public.lc_resources  enable row level security;
alter table public.lc_settings   enable row level security;

-- members: club members see the coach list; only admins change it
drop policy if exists lc_members_read on public.lc_members;
create policy lc_members_read on public.lc_members for select to authenticated using (user_id = auth.uid() or lc_is_member());
drop policy if exists lc_members_admin on public.lc_members;
create policy lc_members_admin on public.lc_members for all to authenticated using (lc_is_admin()) with check (lc_is_admin());

-- teams: coaches see/edit only their own; admins everything
drop policy if exists lc_teams_read on public.lc_teams;
create policy lc_teams_read on public.lc_teams for select to authenticated using (lc_is_admin() or (lc_is_member() and auth.uid() = any(coach_ids)));
drop policy if exists lc_teams_insert on public.lc_teams;
create policy lc_teams_insert on public.lc_teams for insert to authenticated with check (lc_is_admin() or (lc_is_member() and auth.uid() = any(coach_ids)));
drop policy if exists lc_teams_update on public.lc_teams;
create policy lc_teams_update on public.lc_teams for update to authenticated using (lc_can_team(id)) with check (lc_can_team(id) or lc_is_admin());
drop policy if exists lc_teams_delete on public.lc_teams;
create policy lc_teams_delete on public.lc_teams for delete to authenticated using (lc_is_admin());

-- team-scoped tables
do $$ declare t text; begin
  foreach t in array array['lc_players','lc_plans','lc_staffnotes'] loop
    execute format('drop policy if exists %1$s_all on public.%1$s', t);
    execute format('create policy %1$s_all on public.%1$s for all to authenticated using (lc_can_team(team_id)) with check (lc_can_team(team_id))', t);
  end loop;
end $$;

-- events: team events for that team's coaches; club-wide ("all") events readable by every member, written by admins
drop policy if exists lc_events_read on public.lc_events;
create policy lc_events_read on public.lc_events for select to authenticated using (lc_can_team(team_id) or (team_id = 'all' and lc_is_member()));
drop policy if exists lc_events_write on public.lc_events;
create policy lc_events_write on public.lc_events for all to authenticated using (lc_can_team(team_id)) with check (lc_can_team(team_id));

-- shared library: every member reads; members add their own; owner or admin edits
do $$ declare t text; begin
  foreach t in array array['lc_templates','lc_drills','lc_routines'] loop
    execute format('drop policy if exists %1$s_read on public.%1$s', t);
    execute format('create policy %1$s_read on public.%1$s for select to authenticated using (lc_is_member())', t);
    execute format('drop policy if exists %1$s_insert on public.%1$s', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (lc_is_member() and (created_by = auth.uid() or lc_is_admin()))', t);
    execute format('drop policy if exists %1$s_change on public.%1$s', t);
    execute format('create policy %1$s_change on public.%1$s for update to authenticated using (lc_is_admin() or (lc_is_member() and created_by = auth.uid())) with check (lc_is_admin() or (lc_is_member() and created_by = auth.uid()))', t);
    execute format('drop policy if exists %1$s_delete on public.%1$s', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (lc_is_admin() or (lc_is_member() and created_by = auth.uid()))', t);
  end loop;
end $$;

-- resources and club settings: every member reads, admins write
do $$ declare t text; begin
  foreach t in array array['lc_resources','lc_settings'] loop
    execute format('drop policy if exists %1$s_read on public.%1$s', t);
    execute format('create policy %1$s_read on public.%1$s for select to authenticated using (lc_is_member())', t);
    execute format('drop policy if exists %1$s_admin on public.%1$s', t);
    execute format('create policy %1$s_admin on public.%1$s for all to authenticated using (lc_is_admin()) with check (lc_is_admin())', t);
  end loop;
end $$;

-- nobody signed out can touch club tables
revoke all on public.lc_members, public.lc_teams, public.lc_players, public.lc_plans, public.lc_staffnotes, public.lc_events,
  public.lc_templates, public.lc_drills, public.lc_routines, public.lc_resources, public.lc_settings from anon;
