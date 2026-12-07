-- Décor de test pour add-whatsapp-clicks.sql sur un Postgres local JETABLE (jamais la vraie base) :
-- rôles anon / authenticated, is_admin(), et les 2 tables lues (mêmes colonnes utiles que la vraie base, sans les clés étrangères).
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$ select coalesce(current_setting('test.is_admin', true), '') = 'on' $$;
create table public.visitor_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  visitor_id text,
  started_at timestamptz not null default now(),
  referrer_source text
);
create table public.products (id uuid primary key default gen_random_uuid(), name text not null);
grant usage on schema public to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
