import { redirect } from "next/navigation";
import { getConfig } from "@/lib/inbox/config-store";
import { createClient } from "@/lib/supabase/server";
import { eyebrow } from "@/components/ui";
import { formatPhone } from "@/lib/inbox/texts";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { groupPeople, messagesFor } from "@/lib/inbox/people";
import { badgeFor, type Facts } from "@/lib/inbox/person-facts";
import { PeopleList } from "./people-list";

const ninetyDaysAgo = () => new Date(Date.now() - 90 * 86_400_000).toISOString();
const clock = () => Date.now();

export default async function PeoplePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!(await getConfig(user.id)).features.people) redirect("/dashboard");

  const { data } = await supabase
    .from("inbox_messages")
    .select("id, source, sender_name, sender_address, summary, importance, received_at, needs_reply, resolved_at, answered_at")
    .eq("status", "processed")
    .gte("received_at", ninetyDaysAgo())
    .order("received_at", { ascending: false })
    .limit(2000);

  // Read separately: if the database change for these hasn't been run yet, the list still works without them.
  const [{ data: factRows }, { data: marks }] = await Promise.all([
    supabase
      .from("inbox_messages")
      .select("id, details, event_title, event_start, event_end, event_status")
      .eq("status", "processed")
      .gte("received_at", ninetyDaysAgo())
      .order("received_at", { ascending: false })
      .limit(2000),
    supabase.from("inbox_person_marks").select("person_key, seen_at"),
  ]);
  const facts = new Map(((factRows ?? []) as (Facts & { id: string })[]).map((f) => [f.id, f]));
  const seen = new Map((marks ?? []).map((m) => [m.person_key as string, m.seen_at as string | null]));
  const messages = (data ?? []).map((m) => ({ ...m, ...facts.get(m.id) }));

  const people = groupPeople(messages, formatPhone).map((p) => ({
    key: p.key,
    name: p.name,
    waiting: p.waiting,
    meta: `${p.channels.join(" · ")} · ${formatRelativeTime(p.lastAt)}`,
    // No badges until the seen marks can be read, or nothing would ever clear them.
    ...(marks ? badgeFor(messagesFor(messages, p.key) as typeof messages, seen.get(p.key) ?? null, clock()) : { fresh: 0, preview: null }),
  }));

  return (
    <div className="mx-auto max-w-3xl px-6 py-14 sm:py-20">
      <p className={eyebrow}>Last 90 days</p>
      <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">People</h1>
      <p className="mt-4 max-w-lg text-muted">Everyone you&apos;ve heard from, with their emails and texts together.</p>
      <div className="mt-10">
        {people.length > 0 ? (
          <PeopleList people={people} />
        ) : (
          <p className="rounded-3xl border border-line bg-card p-8 text-muted">No one yet. People appear here as mail and texts arrive.</p>
        )}
      </div>
    </div>
  );
}
