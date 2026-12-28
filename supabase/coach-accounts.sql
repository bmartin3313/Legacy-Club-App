-- Legacy Club App: admin-only helpers for coach accounts.
-- The app creates a brand-new login with the public sign-up call, then an admin
-- "claims" it here. Club-only coaches never keep a Velo House profile.

create or replace function public.lc_find_user(p_email text) returns uuid
language plpgsql stable security definer set search_path = public, auth as $$
declare uid uuid;
begin
  if not lc_is_admin() then raise exception 'Admins only'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  return uid;
end $$;

-- a login created moments ago by the app becomes a club-only coach
create or replace function public.lc_claim_new_user(p_uid uuid, p_name text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare u record;
begin
  if not lc_is_admin() then raise exception 'Admins only'; end if;
  select id, email, created_at into u from auth.users where id = p_uid;
  if u.id is null then raise exception 'No such login'; end if;
  if u.created_at < now() - interval '15 minutes' then raise exception 'That login already existed'; end if;
  if exists (select 1 from lc_members where user_id = p_uid) then raise exception 'Already a club member'; end if;
  insert into lc_members (user_id, email, full_name, role, active, must_change_pw, club_only)
    values (p_uid, u.email, coalesce(p_name, ''), 'coach', true, true, true);
  -- keep club-only coaches out of Velo House
  delete from public.player_data where user_id = p_uid;
  delete from public.profiles where id = p_uid;
end $$;

-- someone who already has a login (e.g. a Velo House coach) joins the club with their existing password
create or replace function public.lc_add_existing(p_uid uuid, p_name text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare u record;
begin
  if not lc_is_admin() then raise exception 'Admins only'; end if;
  select id, email into u from auth.users where id = p_uid;
  if u.id is null then raise exception 'No such login'; end if;
  insert into lc_members (user_id, email, full_name, role, active, must_change_pw, club_only)
    values (p_uid, u.email, coalesce(p_name, ''), 'coach', true, false, false)
    on conflict (user_id) do update set active = true;
end $$;

-- put a club-only coach back on the starter password
create or replace function public.lc_reset_password(p_uid uuid) returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if not lc_is_admin() then raise exception 'Admins only'; end if;
  if not exists (select 1 from lc_members where user_id = p_uid and club_only) then
    raise exception 'Only club-only coaches can be reset here';
  end if;
  update auth.users set encrypted_password = extensions.crypt('Legacybaseball', extensions.gen_salt('bf')), updated_at = now() where id = p_uid;
  update lc_members set must_change_pw = true where user_id = p_uid;
end $$;

-- remove a coach: club-only logins are deleted, shared logins just lose club access
create or replace function public.lc_remove_member(p_uid uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
declare co boolean;
begin
  if not lc_is_admin() then raise exception 'Admins only'; end if;
  if p_uid = auth.uid() then raise exception 'You can''t remove yourself'; end if;
  update lc_teams set coach_ids = array_remove(coach_ids, p_uid) where p_uid = any(coach_ids);
  select club_only into co from lc_members where user_id = p_uid;
  if co then delete from auth.users where id = p_uid;
  else delete from lc_members where user_id = p_uid; end if;
end $$;

revoke all on function public.lc_find_user(text), public.lc_claim_new_user(uuid, text), public.lc_add_existing(uuid, text),
  public.lc_reset_password(uuid), public.lc_remove_member(uuid), public.lc_password_changed() from anon, public;
grant execute on function public.lc_find_user(text), public.lc_claim_new_user(uuid, text), public.lc_add_existing(uuid, text),
  public.lc_reset_password(uuid), public.lc_remove_member(uuid), public.lc_password_changed() to authenticated;
