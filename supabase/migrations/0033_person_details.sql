-- Tapd In: the facts pulled from each message (items, amounts, address), and what the owner has seen and billed
-- for each person. Run in the Supabase SQL editor after 0032_suggested_events.sql, in a new blank tab.
-- Purely additive: one new column that may be empty, and one new table.

alter table public.inbox_messages
  add column if not exists details jsonb;

create table if not exists public.inbox_person_marks (
  owner_id uuid not null references public.users(id) on delete cascade,
  -- the same key the People page groups by: a lower-cased name, or the number or address if there is no name
  person_key text not null,
  seen_at timestamptz,
  billed_at timestamptz,
  primary key (owner_id, person_key)
);

alter table public.inbox_person_marks enable row level security;
drop policy if exists "Owners read their own person marks" on public.inbox_person_marks;
create policy "Owners read their own person marks" on public.inbox_person_marks
  for select using (owner_id = auth.uid());
-- No insert, update or delete policies: only the server (service role) writes here.
drop policy if exists "Two-step sign-in required" on public.inbox_person_marks;
create policy "Two-step sign-in required" on public.inbox_person_marks
  as restrictive for all to authenticated using ((select public.mfa_ok())) with check ((select public.mfa_ok()));
