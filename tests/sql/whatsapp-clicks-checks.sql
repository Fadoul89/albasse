-- Contrôles de add-whatsapp-clicks.sql sur un Postgres local jetable (voir tests/sql/run-whatsapp-clicks.sh).
create schema t;
grant usage on schema t to public;
create function t.ok(label text, cond boolean) returns void language plpgsql as $$
begin
  if cond is true then raise notice 'OK    %', label; else raise exception 'ECHEC %', label; end if;
end $$;
create function t.fails(label text, stmt text, expect text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if sqlerrm like '%' || expect || '%' then raise notice 'OK    % (refusé : %)', label, sqlerrm; return; end if;
    raise exception 'ECHEC % : refusé mais autre message : %', label, sqlerrm;
  end;
  raise exception 'ECHEC % : aurait dû être refusé', label;
end $$;
grant execute on all functions in schema t to public;
create function t.sid(n int) returns uuid language sql immutable as $$ select ('11111111-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
create function t.pid(n int) returns uuid language sql immutable as $$ select ('22222222-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
grant execute on all functions in schema t to public;

-- Visites : 1 et 2 = Facebook (même visiteur v1 sur deux visites), 3 = TikTok, 4 = source vide
insert into public.visitor_sessions (id, visitor_id, referrer_source) values
  (t.sid(1), 'v1', 'Facebook'), (t.sid(2), 'v1', 'Facebook'), (t.sid(3), 'v3', 'TikTok'), (t.sid(4), 'v4', null);
insert into public.products (id, name) values (t.pid(1), 'Sandal class 100% cuir'), (t.pid(2), 'Montre luxury');

-- 1) un visiteur (anon) ajoute des clics comme le site
set role anon;
insert into public.whatsapp_clicks (session_id, placement, product_id) values (t.sid(1), 'produit', t.pid(1));
insert into public.whatsapp_clicks (session_id, placement, product_id) values (t.sid(2), 'produit', t.pid(1));
insert into public.whatsapp_clicks (session_id, placement) values (t.sid(3), 'bas_de_page');
insert into public.whatsapp_clicks (session_id, placement, product_id) values (t.sid(4), 'offre', t.pid(2));
insert into public.whatsapp_clicks (placement) values ('zara');  -- sans visite connue (analyse pas encore prête)
select t.fails('un bouton inconnu est refusé', $q$insert into public.whatsapp_clicks (placement) values ('facebook')$q$, 'whatsapp_clicks_placement_check');
select t.fails('un clic daté d''hier est refusé', $q$insert into public.whatsapp_clicks (placement, created_at) values ('contact', now() - interval '1 day')$q$, 'row-level security');
select t.fails('un visiteur ne peut pas lire les clics', $q$select count(*) from public.whatsapp_clicks$q$, 'permission denied');
select t.fails('un visiteur ne peut pas modifier un clic', $q$update public.whatsapp_clicks set placement = 'contact'$q$, 'permission denied');
select t.fails('un visiteur ne peut pas effacer les clics', $q$delete from public.whatsapp_clicks$q$, 'permission denied');
select t.fails('un visiteur ne peut pas lire le rapport', $q$select public.admin_whatsapp_clicks(now() - interval '1 day', now() + interval '1 day')$q$, 'permission denied');
reset role;

-- 2) un client connecté (pas admin) : il ajoute un clic, mais ne lit rien
set role authenticated;
insert into public.whatsapp_clicks (session_id, placement) values (t.sid(3), 'contact');
select t.ok('un client connecté ne voit aucune ligne (pas admin)', (select count(*) from public.whatsapp_clicks) = 0);
select t.fails('un client connecté ne peut pas lire le rapport', $q$select public.admin_whatsapp_clicks(now() - interval '1 day', now() + interval '1 day')$q$, 'Non autorise');
reset role;

-- un vieux clic (ajouté directement en base) : hors de la période demandée
insert into public.whatsapp_clicks (session_id, placement, created_at) values (t.sid(1), 'menu', now() - interval '10 days');

-- 3) l'administrateur lit le rapport
set role authenticated;
set test.is_admin = 'on';
select t.ok('admin : il voit toutes les lignes', (select count(*) from public.whatsapp_clicks) = 7);
create temp table r as select public.admin_whatsapp_clicks(now() - interval '1 day', now() + interval '1 day') as j;
select t.ok('6 clics dans la période (le vieux clic du menu ne compte pas)', (select (j ->> 'clicks')::int from r) = 6);
select t.ok('visiteurs : v1 (2 visites) + v3 + v4 + 1 clic sans visite = 4', (select (j ->> 'visitors')::int from r) = 4);
select t.ok('par bouton : fiche article 2, puis 1 chacun', (select j -> 'placements' -> 0 from r) = '{"placement": "produit", "clicks": 2}'::jsonb
  and (select jsonb_array_length(j -> 'placements') from r) = 5);
select t.ok('par source : Facebook 2, TikTok 2, Autre 2 (source vide + sans visite)',
  (select jsonb_agg(e order by e ->> 'source') from r, jsonb_array_elements(j -> 'sources') e)
  = '[{"source": "Autre", "clicks": 2}, {"source": "Facebook", "clicks": 2}, {"source": "TikTok", "clicks": 2}]'::jsonb);
select t.ok('articles : sandales 2, montre 1, avec leur nom',
  (select j -> 'products' from r) = jsonb_build_array(
    jsonb_build_object('product_id', t.pid(1), 'name', 'Sandal class 100% cuir', 'clicks', 2),
    jsonb_build_object('product_id', t.pid(2), 'name', 'Montre luxury', 'clicks', 1)));
create temp table vide as select public.admin_whatsapp_clicks(now() + interval '1 day', now() + interval '2 days') as j;
select t.ok('période sans clic : 0 et des listes vides (pas null)',
  (select j from vide) = '{"clicks": 0, "visitors": 0, "placements": [], "sources": [], "products": []}'::jsonb);
reset test.is_admin;
reset role;

select t.ok('droits : seulement insert pour anon ; insert et select pour authenticated',
  has_table_privilege('anon', 'public.whatsapp_clicks', 'insert') and not has_table_privilege('anon', 'public.whatsapp_clicks', 'select')
  and has_table_privilege('authenticated', 'public.whatsapp_clicks', 'select')
  and not has_table_privilege('authenticated', 'public.whatsapp_clicks', 'update')
  and not has_table_privilege('authenticated', 'public.whatsapp_clicks', 'delete'));
select t.ok('la règle RLS est active', (select relrowsecurity from pg_class where oid = 'public.whatsapp_clicks'::regclass));
