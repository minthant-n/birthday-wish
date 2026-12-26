create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  vibe text not null check (vibe in ('romantic','bestie')),
  language text not null check (language in ('en','my')),
  recipient_name text not null,
  sender_name text not null default '',
  message_paragraphs jsonb not null,
  photos jsonb not null,
  video_url text,
  cover_url text,
  music_id text,
  song_url text,
  friends_wishes jsonb,
  manage_token_hash text not null,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists wishes_manage_token_hash_idx on public.wishes (manage_token_hash);
create index if not exists wishes_ip_hash_created_at_idx on public.wishes (ip_hash, created_at desc);
alter table public.wishes enable row level security;  -- no policies: service role only
insert into storage.buckets (id, name, public) values ('wish-media', 'wish-media', true)
  on conflict (id) do nothing;
