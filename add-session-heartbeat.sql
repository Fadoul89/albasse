-- Migration : durée des visites + sources Facebook / Instagram (7 décembre 2026)
-- A executer dans Supabase SQL Editor (idempotent : on peut le relancer sans risque).
--
-- 1) Durée et pages vues des visiteurs anonymes
--    Avant : le site faisait « update visitor_sessions ... where id = ... ». La lecture de visitor_sessions est réservée aux admins
--    (RLS) ; or un UPDATE avec un « where » doit aussi pouvoir LIRE la ligne : pour un visiteur anonyme, il ne trouvait rien et ne
--    changeait rien, sans aucune erreur. Résultat : 0 s pour presque toutes les visites (seules celles d'un admin étaient mesurées).
--    Maintenant : une fonction qui ne fait que cette mise à jour, uniquement sur une visite de moins de 24 h, sans jamais réduire une valeur.
-- 2) Les clics sur les publicités Meta (utm_source = fb / an / msg / ig, utm_medium = paid) étaient rangés dans « Publicité / campagne »
--    et non dans « Facebook » / « Instagram ». Le site le fait maintenant pour les nouvelles visites ; ici on corrige les anciennes.
--    utm_source et utm_medium ne sont pas touchés : le détail par campagne reste identique, et on peut revenir en arrière avec :
--      update public.visitor_sessions set referrer_source = 'Publicité / campagne'
--        where referrer_source in ('Facebook','Instagram') and lower(coalesce(utm_medium,'')) ~ 'paid|cpc|ad|sponsor' and utm_source is not null;

create or replace function public.track_session_heartbeat(
  p_session_id uuid,
  p_duration integer default null,
  p_page_views integer default null,
  p_user_id uuid default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_session_id is null then
    return;
  end if;

  update public.visitor_sessions
  set
    -- une valeur ne peut qu'augmenter, avec un plafond raisonnable (4 h, 500 pages)
    duration_seconds = greatest(coalesce(duration_seconds, 0), least(greatest(coalesce(p_duration, 0), 0), 14400)),
    page_views = greatest(coalesce(page_views, 1), least(greatest(coalesce(p_page_views, 1), 1), 500)),
    last_seen_at = now(),
    -- le compte n'est rattaché que par la personne connectée elle-même
    user_id = case when p_user_id is not null and p_user_id = auth.uid() then p_user_id else user_id end
  where id = p_session_id
    and started_at > now() - interval '24 hours';
end;
$$;

revoke all on function public.track_session_heartbeat(uuid, integer, integer, uuid) from public;
grant execute on function public.track_session_heartbeat(uuid, integer, integer, uuid) to anon, authenticated;

-- anciennes visites : publicités Meta rangées dans Facebook / Instagram
update public.visitor_sessions
set referrer_source = 'Facebook'
where referrer_source = 'Publicité / campagne'
  and lower(coalesce(utm_medium, '')) ~ 'paid|cpc|ad|sponsor'
  and lower(coalesce(utm_source, '')) in ('fb', 'facebook', 'an', 'msg', 'meta');

update public.visitor_sessions
set referrer_source = 'Instagram'
where referrer_source = 'Publicité / campagne'
  and lower(coalesce(utm_medium, '')) ~ 'paid|cpc|ad|sponsor'
  and lower(coalesce(utm_source, '')) in ('ig', 'instagram');
