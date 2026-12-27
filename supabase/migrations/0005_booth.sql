-- Optional vintage photo-booth settings for exactly three-photo wishes.
alter table public.wishes
  add column if not exists booth jsonb;
