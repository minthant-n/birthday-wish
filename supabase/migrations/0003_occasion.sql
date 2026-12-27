-- Wish occasion: Birthday (default for existing rows) or Anniversary.
alter table public.wishes
  add column if not exists occasion text not null default 'birthday'
  check (occasion in ('birthday', 'anniversary'));
