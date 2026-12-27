-- Widen occasion values to include Valentine's Day, Graduation, Friendship and Just Because.
alter table public.wishes
  drop constraint if exists wishes_occasion_check;
alter table public.wishes
  add constraint wishes_occasion_check
  check (occasion in (
    'birthday',
    'anniversary',
    'valentine',
    'graduation',
    'friendship',
    'just-because'
  ));
