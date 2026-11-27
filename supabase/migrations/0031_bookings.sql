-- Tapd In: free-call bookings from the public website (/book).
-- Run in the Supabase SQL editor, in a new blank tab. Purely additive: nothing existing changes.

create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  name        text not null check (char_length(name) between 1 and 100),
  business    text not null check (char_length(business) between 1 and 150),
  email       text not null check (char_length(email) between 3 and 200),
  phone       text check (char_length(phone) <= 40),
  meeting     text not null default 'phone' check (meeting in ('phone', 'video')),
  notes       text check (char_length(notes) <= 1500),
  heard_from  text check (char_length(heard_from) <= 200),
  time_zone   text check (char_length(time_zone) <= 60),
  status      text not null default 'booked' check (status in ('booked', 'cancelled')),
  created_at  timestamptz not null default now()
);

-- One booking per time slot: two people clicking the same time at once can't both get it.
create unique index if not exists bookings_one_per_slot
  on public.bookings (starts_at) where status = 'booked';

create index if not exists bookings_created_at on public.bookings (created_at);

-- Only the website's server (service role) reads or writes bookings. No browser access at all.
alter table public.bookings enable row level security;
