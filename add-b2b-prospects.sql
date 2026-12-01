-- Ventes en gros (ONG / B2B) : liste de prospects + bouton d'envoi manuel dans Zara Marketing
-- (admin seulement). L'envoi lui-même se fait par la fonction brevo-email (action "b2b_send"),
-- qui connaît déjà la clé Brevo en secret côté serveur.

create table if not exists public.b2b_prospects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null default 'ONG',
  email text not null unique,
  phone text,
  notes text,
  status text not null default 'a_contacter' check (status in ('a_contacter', 'contacte', 'reponse', 'gagne', 'perdu')),
  last_contacted_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.b2b_prospects enable row level security;
drop policy if exists "b2b_prospects_admin_all" on public.b2b_prospects;
create policy "b2b_prospects_admin_all" on public.b2b_prospects for all using (
  public.is_admin()
) with check (public.is_admin());

-- Depuis le 30 octobre 2026, Supabase ne donne plus l'accès au site (Data API) aux nouvelles
-- tables automatiquement : la RLS ci-dessus reste le vrai filtre (admin seulement).
grant select, insert, update, delete on public.b2b_prospects to authenticated;

insert into public.b2b_prospects (name, type, email, notes) values
  ('CICR (Comité international de la Croix-Rouge) — délégation N''Djamena', 'ONG', 'ndjamena@icrc.org', 'Adresse : Hillé Rogue, 2e arrondissement, N''Djamena. Coordonnées trouvées en ligne, à vérifier avant envoi.'),
  ('Croix-Rouge du Tchad — siège national', 'ONG', 'rlf@croixrougedutchad.org', 'Siège à Moursal, 6e arrondissement, N''Djamena. Tél (à vérifier) : +235 63 44 40 64.')
on conflict (email) do nothing;
