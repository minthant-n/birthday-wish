-- Custom uploaded song (short audio clip stored in wish-media/audio/…) selected in the Music step.
-- Mutually exclusive with music_id (built-in library); plays on the recipient's song page.
alter table public.wishes add column if not exists music_url text;
