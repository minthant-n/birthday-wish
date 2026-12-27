alter table public.wishes
  add column if not exists featured_flower text
    check (featured_flower in ('rose', 'tulip', 'lily')),
  add column if not exists flower_note text not null default ''
    check (char_length(flower_note) <= 100);
