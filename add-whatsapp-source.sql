-- Migration : les visites venant d'un lien WhatsApp payant (utm_source = wa) comptent dans « WhatsApp » (8 décembre 2026)
-- A executer dans Supabase SQL Editor (idempotent : on peut le relancer sans risque).
-- Avant : ces visites (utm_medium = paid) étaient rangées dans « Publicité / campagne ». Le site le fait maintenant pour les nouvelles
-- visites ; ici on corrige les anciennes. utm_source et utm_medium ne sont pas touchés : le détail par campagne reste identique.
-- Pour revenir en arrière :
--   update public.visitor_sessions set referrer_source = 'Publicité / campagne'
--     where referrer_source = 'WhatsApp' and lower(coalesce(utm_medium,'')) ~ 'paid|cpc|ad|sponsor' and lower(coalesce(utm_source,'')) in ('wa','whatsapp');

update public.visitor_sessions
set referrer_source = 'WhatsApp'
where referrer_source = 'Publicité / campagne'
  and lower(coalesce(utm_medium, '')) ~ 'paid|cpc|ad|sponsor'
  and lower(coalesce(utm_source, '')) in ('wa', 'whatsapp');
