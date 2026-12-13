-- Zara WhatsApp : promotions et bonnes affaires envoyées par groupes aux clients tout le jour
--
-- Ce que fait ce script :
--   1. zara_whatsapp_clients : liste des clients avec leurs numéros WhatsApp, groupes et préférences
--   2. zara_whatsapp_messages : journal des messages envoyés (tracking d'envois)
--   3. zara_whatsapp_groups : définition des groupes de clients (loyaux, nouveaux, flash sales, etc.)
--   4. zara_whatsapp_report() : rapport des envois quotidiens
--   5. Configuration planifiée : appels multiples dans la journée pour les promotions
--
-- Règles de ciblage :
--   - Client doit avoir lié son WhatsApp volontairement
--   - Subscription status = "active" (pas de STOP, pas bloqué)
--   - Pas plus d'un message par groupe par jour
--   - Groupes : loyalty (clients fidèles), new (nouveaux), flash (soldes flash), interested (par intérêt)
--
-- À lancer une fois dans Supabase › SQL Editor, APRÈS add-order-emails.sql
-- Les tables ont leurs « grant » explicites (service_role seulement)

-- 1) Configuration des paramètres WhatsApp (store_settings)
alter table public.store_settings add column if not exists whatsapp_promo_enabled boolean not null default false;
alter table public.store_settings add column if not exists whatsapp_daily_groups_limit integer not null default 100;

-- 2) Table des clients WhatsApp avec leurs groupes
create table if not exists public.zara_whatsapp_clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  phone_number text not null unique,
  first_name text not null,
  client_group text not null default 'general' check (client_group in ('loyalty', 'new', 'flash', 'interested', 'general')),
  subscription_status text not null default 'pending' check (subscription_status in ('pending', 'active', 'paused', 'stopped')),
  consented_at timestamptz,
  stopped_at timestamptz,
  stop_reason text,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists zara_whatsapp_clients_phone_idx on public.zara_whatsapp_clients (phone_number);
create index if not exists zara_whatsapp_clients_group_idx on public.zara_whatsapp_clients (client_group, subscription_status);
create index if not exists zara_whatsapp_clients_user_idx on public.zara_whatsapp_clients (user_id);

alter table public.zara_whatsapp_clients enable row level security;
revoke all on public.zara_whatsapp_clients from anon, authenticated;
grant select, insert, update, delete on public.zara_whatsapp_clients to service_role;

-- 3) Journal des messages envoyés
create table if not exists public.zara_whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.zara_whatsapp_clients(id) on delete cascade,
  phone_number text not null,
  client_group text not null,
  message_type text not null default 'promo' check (message_type in ('promo', 'offer', 'reminder')),
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'blocked')),
  message_body text,
  whatsapp_message_id text,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists zara_whatsapp_messages_client_idx on public.zara_whatsapp_messages (client_id, created_at);
create index if not exists zara_whatsapp_messages_group_idx on public.zara_whatsapp_messages (client_group, created_at);
create index if not exists zara_whatsapp_messages_status_idx on public.zara_whatsapp_messages (status);

alter table public.zara_whatsapp_messages enable row level security;
revoke all on public.zara_whatsapp_messages from anon, authenticated;
grant select, insert, update, delete on public.zara_whatsapp_messages to service_role;

-- 4) Définition des groupes
create table if not exists public.zara_whatsapp_groups (
  id text primary key,
  name text not null,
  description text,
  send_time time not null, -- Heure d'envoi (ex: '09:30' pour 9h30)
  frequency text not null default 'daily' check (frequency in ('daily', 'weekly', 'custom')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.zara_whatsapp_groups (id, name, description, send_time, frequency)
values
  ('loyalty', 'Clients fidèles', 'Meilleurs clients avec historique de commandes', '09:00', 'daily'),
  ('new', 'Nouveaux clients', 'Clients du dernier mois', '14:00', 'daily'),
  ('flash', 'Flash sales', 'Clients intéressés par les soldes flash', '11:00', 'daily'),
  ('interested', 'Par intérêt', 'Clients avec profil de préférences défini', '16:00', 'daily')
on conflict (id) do nothing;

alter table public.zara_whatsapp_groups enable row level security;
revoke all on public.zara_whatsapp_groups from anon, authenticated;
grant select on public.zara_whatsapp_groups to service_role;

-- 5) Rapport quotidien des envois
create or replace function public.zara_whatsapp_report()
returns table (
  total_sent bigint,
  total_failed bigint,
  total_blocked bigint,
  sent_today bigint,
  failed_today bigint,
  groups_summary jsonb,
  revenue_today numeric
) language plpgsql security definer set search_path = public as $$
begin
  return query
  select
    count(case when m.status = 'sent' then 1 end)::bigint as total_sent,
    count(case when m.status = 'failed' then 1 end)::bigint as total_failed,
    count(case when m.status = 'blocked' then 1 end)::bigint as total_blocked,
    count(case when m.status = 'sent' and m.created_at >= now()::date then 1 end)::bigint as sent_today,
    count(case when m.status = 'failed' and m.created_at >= now()::date then 1 end)::bigint as failed_today,
    jsonb_object_agg(m.client_group, count(*)) as groups_summary,
    coalesce(sum(o.total), 0)::numeric as revenue_today
  from public.zara_whatsapp_messages m
  left join public.orders o on o.user_id = (select c.user_id from public.zara_whatsapp_clients c where c.id = m.client_id)
    and o.created_at >= now()::date
  where m.created_at >= now()::date - interval '30 days';
end; $$;

revoke all on function public.zara_whatsapp_report() from public, anon, authenticated;
grant execute on function public.zara_whatsapp_report() to service_role;

-- 6) Fonction pour noter un envoi
create or replace function public.zara_whatsapp_record(
  p_message_id uuid,
  p_status text,
  p_whatsapp_id text default null,
  p_error text default null
)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('sent', 'failed', 'blocked') then
    raise exception 'Statut invalide: %', p_status;
  end if;

  update public.zara_whatsapp_messages
  set
    status = p_status,
    whatsapp_message_id = coalesce(p_whatsapp_id, whatsapp_message_id),
    error = left(p_error, 500),
    sent_at = case when p_status = 'sent' then now() else null end
  where id = p_message_id;

  -- Si bloqué, marquer le client comme arrêté
  if p_status = 'blocked' then
    update public.zara_whatsapp_clients
    set
      subscription_status = 'stopped',
      stopped_at = now(),
      stop_reason = 'client_blocked'
    where id = (select client_id from public.zara_whatsapp_messages where id = p_message_id);
  end if;
end; $$;

revoke all on function public.zara_whatsapp_record(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.zara_whatsapp_record(uuid, text, text, text) to service_role;

-- 7) Fonction pour ajouter un client
create or replace function public.zara_whatsapp_add_client(
  p_phone text,
  p_name text,
  p_group text default 'general'
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_client_id uuid;
begin
  insert into public.zara_whatsapp_clients (phone_number, first_name, client_group, subscription_status)
  values (p_phone, p_name, p_group, 'active')
  on conflict (phone_number) do update set
    subscription_status = 'active',
    stopped_at = null,
    client_group = excluded.client_group
  returning id into v_client_id;

  return v_client_id;
end; $$;

revoke all on function public.zara_whatsapp_add_client(text, text, text) from public, anon, authenticated;
grant execute on function public.zara_whatsapp_add_client(text, text, text) to service_role;

-- ✅ Tables créées! Les identifiants WhatsApp vont dans les variables d'environnement Supabase.
-- Prochaine étape: ajouter les clients et déployer la fonction zara-whatsapp-promo
