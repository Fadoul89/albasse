-- Clics sur les boutons WhatsApp du site (7 décembre 2026, le patron : « je reçois plusieurs commandes par le bouton WhatsApp » →
-- « Oui, compte les clics WhatsApp »).
--
-- Problème : les clients commandent surtout par WhatsApp. Le site ne comptait que le bouton « Commander sur WhatsApp » des fiches articles
-- (cart_events, channel = 'whatsapp') ; les autres boutons (bas de page, page Contact, fenêtre de l'offre, Zara, commande hors de N'Djamena,
-- publicités du menu et de la bannière) n'étaient comptés nulle part. Le patron voyait « 0 commande » alors que les pubs font vendre.
--
-- Solution :
--   • whatsapp_clicks : une ligne par clic, avec le bouton (placement), l'article quand il y en a un, et la visite (session_id) pour savoir
--     d'où vient le client (Facebook, TikTok…). Rien de personnel : ni nom, ni numéro, ni compte.
--   • admin_whatsapp_clicks(depuis, jusqu'à) : la base compte (clics, visiteurs, par bouton, par source, les 10 articles les plus demandés),
--     réservée aux administrateurs. Lue par la page Admin › « Performance par source ».
--
-- Droits (règle Supabase du 30 octobre 2026 : une NOUVELLE table n'est plus ouverte au site automatiquement) :
--   • visiteurs (anon) et clients connectés (authenticated) : seulement AJOUTER un clic (insert), daté de maintenant ;
--   • lecture des lignes : seulement les administrateurs (règle RLS is_admin()).
--
-- À lancer dans Supabase › SQL Editor. Sans danger si on le relance. Crée une table et une fonction ; ne touche à rien d'autre.

create table if not exists public.whatsapp_clicks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  session_id uuid,
  placement text not null,
  product_id uuid
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'whatsapp_clicks_placement_check') then
    alter table public.whatsapp_clicks add constraint whatsapp_clicks_placement_check
      check (placement in ('produit', 'bas_de_page', 'contact', 'offre', 'zara', 'hors_ville', 'menu', 'banniere'));
  end if;
end $$;

create index if not exists whatsapp_clicks_created_idx on public.whatsapp_clicks (created_at);
create index if not exists whatsapp_clicks_session_idx on public.whatsapp_clicks (session_id);

alter table public.whatsapp_clicks enable row level security;

-- un clic se note « maintenant » : impossible d'ajouter des clics datés d'hier ou de demain pour fausser les chiffres
drop policy if exists whatsapp_clicks_insert on public.whatsapp_clicks;
create policy whatsapp_clicks_insert on public.whatsapp_clicks for insert to anon, authenticated
  with check (created_at between now() - interval '5 minutes' and now() + interval '5 minutes');

drop policy if exists whatsapp_clicks_admin_read on public.whatsapp_clicks;
create policy whatsapp_clicks_admin_read on public.whatsapp_clicks for select to authenticated using (public.is_admin());

revoke all on public.whatsapp_clicks from anon, authenticated;
grant insert on public.whatsapp_clicks to anon, authenticated;
grant select on public.whatsapp_clicks to authenticated;

create or replace function public.admin_whatsapp_clicks(p_since timestamptz, p_until timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Non autorise';
  end if;

  with c as (
    select
      w.placement,
      w.product_id,
      -- même règle que admin_source_report : source vide = « Autre » ; visiteur = visitor_id, sinon le compte, sinon la visite
      coalesce(nullif(s.referrer_source, ''), 'Autre') as source,
      coalesce(s.visitor_id::text, s.user_id::text, w.session_id::text, w.id::text) as visitor
    from public.whatsapp_clicks w
    left join public.visitor_sessions s on s.id = w.session_id
    where w.created_at >= p_since and w.created_at <= p_until
  )
  select jsonb_build_object(
    'clicks', (select count(*) from c),
    'visitors', (select count(distinct visitor) from c),
    'placements', coalesce((
      select jsonb_agg(jsonb_build_object('placement', placement, 'clicks', n) order by n desc, placement)
      from (select placement, count(*) as n from c group by placement) x
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('source', source, 'clicks', n) order by n desc, source)
      from (select source, count(*) as n from c group by source) x
    ), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(jsonb_build_object('product_id', product_id, 'name', name, 'clicks', n) order by n desc, name)
      from (
        select c.product_id, p.name, count(*) as n
        from c left join public.products p on p.id = c.product_id
        where c.product_id is not null
        group by c.product_id, p.name
        order by n desc, p.name
        limit 10
      ) x
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function public.admin_whatsapp_clicks(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_whatsapp_clicks(timestamptz, timestamptz) to authenticated;
