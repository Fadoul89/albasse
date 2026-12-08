-- Texte de livraison sur CHAQUE article, y compris les nouveaux (demande du patron, 8 décembre 2026).
-- À lancer dans Supabase › SQL Editor (sans danger à relancer). Ne crée aucune table.
--
-- Un article ajouté (ou dont la description est remplacée, par exemple par Zara SEO) reçoit automatiquement ce bloc,
-- placé avant la ligne de mots-dièse finale (#Tchad #NDjamena…) quand elle existe, sinon à la fin.
-- Rien n'est ajouté si la description contient déjà « Livraison partout au Tchad, paiement à la livraison » (jamais de doublon).
-- L'ancienne ligne courte « 🚚 Livraison partout au Tchad. » est retirée en même temps.
--
-- Pour changer le texte (autre agence, autre ville) : modifier v_block ci-dessous ET les 772 fiches existantes ;
-- garder la 1re ligne « 🚚 Livraison partout au Tchad, paiement à la livraison… », sinon le bloc serait ajouté une 2e fois.
-- Google et Zara SEO ne comptent pas ce bloc comme description (productBodyText : netlify/edge-functions/lib/seo.ts et src/lib/zaraSeoCore.ts).
-- Pour arrêter : drop trigger if exists products_delivery_block on public.products;

create or replace function public.products_add_delivery_block()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_block text := '🚚 Livraison partout au Tchad, paiement à la livraison à N''Djamena.' || chr(10)
    || '📍 Autres villes – envoi par agence de voyage :' || chr(10)
    || '• Sud Voyage / STTL : toutes les villes (Moundou, Kélo, Koumra, Léré, Sarh, Abéché…)' || chr(10)
    || '• Abéché : aussi Abou Aziza / Sonex';
  v_desc text := coalesce(new.description, '');
  v_tags text;
begin
  if position('Livraison partout au Tchad, paiement à la livraison' in v_desc) > 0 then
    return new;
  end if;

  -- ancienne ligne courte, seule sur sa ligne
  v_desc := regexp_replace(v_desc, '(^|\n)[ \t]*🚚 Livraison partout au Tchad\.[ \t]*(\n|$)', '\1', 'g');
  v_desc := btrim(v_desc, E' \t\r\n');

  -- dernière ligne faite seulement de mots-dièse (#Tchad #NDjamena #AlbasseShopping)
  v_tags := substring(v_desc from '\n[ \t]*((#[[:alnum:]_]+[ \t]*)+)$');
  if v_tags is not null then
    v_desc := btrim(regexp_replace(v_desc, '\n[ \t]*(#[[:alnum:]_]+[ \t]*)+$', ''), E' \t\r\n');
    new.description := case when v_desc = '' then '' else v_desc || chr(10) || chr(10) end
      || v_block || chr(10) || chr(10) || btrim(v_tags);
  else
    new.description := case when v_desc = '' then '' else v_desc || chr(10) || chr(10) end || v_block;
  end if;
  return new;
end;
$$;

revoke all on function public.products_add_delivery_block() from public, anon, authenticated;

drop trigger if exists products_delivery_block on public.products;
create trigger products_delivery_block
  before insert or update of description on public.products
  for each row execute function public.products_add_delivery_block();
