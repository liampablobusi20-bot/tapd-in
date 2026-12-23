-- Tapd In: suggested calendar events. When a message mentions a specific meeting with a date, the
-- summary step can note it here so the owner can add it to their own calendar with one tap.
-- Run in the Supabase SQL editor after 0031_bookings.sql, in a new blank tab. Purely additive:
-- four nullable columns, nothing is rewritten, and the app keeps working if they are empty.
-- The times are Arizona local time, written as YYYY-MM-DDTHH:MM (or YYYY-MM-DD for an all-day event).

alter table public.inbox_messages
  add column if not exists event_title text,
  add column if not exists event_start text,
  add column if not exists event_end text,
  -- suggested = waiting for the owner; added = they tapped Add to calendar; dismissed = Not an event
  add column if not exists event_status text;

alter table public.inbox_messages
  drop constraint if exists inbox_messages_event_status_check;
alter table public.inbox_messages
  add constraint inbox_messages_event_status_check
  check (event_status is null or event_status in ('suggested', 'added', 'dismissed'));

create index if not exists inbox_messages_events_suggested
  on public.inbox_messages (owner_id, event_start)
  where event_status = 'suggested';
