-- Supabase migrations for TikTok Live Avatar Streaming

-- Table pour les sessions de streaming
create table if not exists public.stream_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stream_key text unique not null,
  tiktok_room_id text, -- ID de la room TikTok Live (si disponible)
  status text not null default 'pending', -- pending, active, ended
  started_at timestamp with time zone default now(),
  ended_at timestamp with time zone,
  viewer_count integer default 0,
  total_duration integer default 0, -- en secondes
  bitrate_avg integer default 0, -- en kb/s
  peak_viewers integer default 0,
  title text default 'Zara Live Avatar',
  description text default 'Découvrez les produits avec notre assistant virtuel',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Table pour les métriques du stream en temps réel
create table if not exists public.stream_metrics (
  id uuid primary key default gen_random_uuid(),
  stream_key text not null references public.stream_sessions(stream_key) on delete cascade,
  fps integer not null,
  bitrate integer not null, -- kb/s
  frame_count integer not null,
  dropped_frames integer default 0,
  connection_time integer default 0, -- en ms
  packet_loss real default 0, -- pourcentage
  recorded_at timestamp with time zone default now()
);

-- Table pour les événements du stream (likes, comments, etc.)
create table if not exists public.stream_events (
  id uuid primary key default gen_random_uuid(),
  stream_key text not null references public.stream_sessions(stream_key) on delete cascade,
  event_type text not null, -- like, follow, share, comment, gift, etc.
  user_id uuid references auth.users(id),
  user_name text,
  user_avatar text,
  data jsonb, -- Données additionnelles (ex: commentaire texte, valeur du gift)
  created_at timestamp with time zone default now()
);

-- Table pour sauvegarder les replays
create table if not exists public.stream_replays (
  id uuid primary key default gen_random_uuid(),
  stream_key text not null references public.stream_sessions(stream_key) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  video_url text,
  thumbnail_url text,
  duration integer, -- en secondes
  view_count integer default 0,
  created_at timestamp with time zone default now()
);

-- Créer les indexes pour les performances
create index if not exists idx_stream_sessions_user_id on public.stream_sessions(user_id);
create index if not exists idx_stream_sessions_status on public.stream_sessions(status);
create index if not exists idx_stream_sessions_stream_key on public.stream_sessions(stream_key);
create index if not exists idx_stream_metrics_stream_key on public.stream_metrics(stream_key);
create index if not exists idx_stream_metrics_recorded_at on public.stream_metrics(recorded_at);
create index if not exists idx_stream_events_stream_key on public.stream_events(stream_key);
create index if not exists idx_stream_replays_user_id on public.stream_replays(user_id);

-- RLS (Row Level Security) policies

-- Stream sessions: Les users ne voient que leurs propres sessions + les publiques
create policy "Users can view own stream sessions" on public.stream_sessions
  for select to authenticated
  using (user_id = auth.uid());

create policy "Users can create own stream sessions" on public.stream_sessions
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "Users can update own stream sessions" on public.stream_sessions
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Stream metrics: Lisible publiquement pour les stats, éditable par le propriétaire
create policy "Stream metrics readable for authenticated" on public.stream_metrics
  for select to authenticated
  using (true);

create policy "Stream metrics writable by stream owner" on public.stream_metrics
  for insert to authenticated
  with check (
    exists (
      select 1 from public.stream_sessions
      where stream_sessions.stream_key = stream_metrics.stream_key
      and stream_sessions.user_id = auth.uid()
    )
  );

-- Stream events: Lisible publiquement, insertable par authenticated
create policy "Stream events readable" on public.stream_events
  for select to authenticated
  using (true);

create policy "Stream events insertable" on public.stream_events
  for insert to authenticated
  with check (true);

-- Stream replays
create policy "Users can view own stream replays" on public.stream_replays
  for select to authenticated
  using (user_id = auth.uid());

create policy "Users can create own stream replays" on public.stream_replays
  for insert to authenticated
  with check (user_id = auth.uid());

-- Function pour mettre à jour automatiquement le timestamp
create or replace function update_updated_at_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

-- Trigger pour updated_at
create trigger update_stream_sessions_updated_at
    before update on public.stream_sessions
    for each row
    execute function update_updated_at_column();

-- Grants pour les nouvelles tables (Supabase requirement)
grant select, insert, update on public.stream_sessions to anon, authenticated;
grant select, insert on public.stream_metrics to anon, authenticated;
grant select, insert on public.stream_events to anon, authenticated;
grant select, insert, update on public.stream_replays to authenticated;
