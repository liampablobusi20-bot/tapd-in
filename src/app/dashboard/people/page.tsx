import Link from "next/link";
import { redirect } from "next/navigation";
import { getConfig } from "@/lib/inbox/config-store";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPhone } from "@/lib/inbox/texts";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { groupPeople, isWaiting, messagesFor, type PersonMessage } from "@/lib/inbox/people";
import { badgeFor, type FactMessage, type Facts } from "@/lib/inbox/person-facts";
import { buildBriefs } from "@/lib/inbox/briefs";
import { upcomingMeetings } from "@/lib/inbox/microsoft-sync";
import { MeetingBriefs } from "../meeting-briefs";
import { SetupChecklist } from "../setup-checklist";
import { PeopleList } from "./people-list";
import { Ask } from "./ask";
import { FillTitles } from "./fill-titles";

const ninetyDaysAgo = () => new Date(Date.now() - 90 * 86_400_000).toISOString();
const clock = () => Date.now();

type Message = PersonMessage & Facts;

// The home screen: who you've heard from, with a small tab for the newest thing from each.
export default async function PeoplePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [config, { data }, { data: marks }, { count: newNumbers }, { data: connections }, { count: categoryCount }, { count: contactCount }] =
    await Promise.all([
      getConfig(user.id),
      supabase
        .from("inbox_messages")
        .select(
          "id, source, sender_name, sender_address, subject, summary, importance, received_at, needs_reply, resolved_at, answered_at, promise, promise_due, promise_resolved_at, details, event_title, event_start, event_end, event_status"
        )
        .eq("status", "processed")
        .gte("received_at", ninetyDaysAgo())
        .order("received_at", { ascending: false })
        .limit(2000),
      supabase.from("inbox_person_marks").select("person_key, seen_at"),
      supabase.from("inbox_text_suggestions").select("id", { count: "exact", head: true }).eq("status", "new"),
      // The sign-in tokens live in this table, so it is read here on the server, for this owner only.
      createAdminClient().from("inbox_connections").select("status").eq("owner_id", user.id),
      supabase.from("inbox_categories").select("id", { count: "exact", head: true }),
      supabase.from("inbox_text_contacts").select("id", { count: "exact", head: true }),
    ]);

  const messages = (data ?? []) as Message[];
  const needsReconnect = (connections ?? []).some((c) => c.status === "needs_reconnect");
  const hasConnection = (connections ?? []).some((c) => c.status === "active");
  const seen = new Map((marks ?? []).map((m) => [m.person_key as string, m.seen_at as string | null]));

  const people = groupPeople(messages, formatPhone).map((p) => {
    const mine = messagesFor(messages, p.key) as unknown as FactMessage[];
    return {
      key: p.key,
      name: p.name,
      waiting: config.features.waitingOnYou ? p.waiting : 0,
      meta: `${p.channels.join(" · ")} · ${formatRelativeTime(p.lastAt)}`,
      // No badges until the seen marks can be read, or nothing would ever clear them.
      ...(marks ? badgeFor(mine, seen.get(p.key) ?? null, clock()) : { fresh: 0, preview: badgeFor(mine, null, clock()).preview }),
      urgent: messagesFor(messages, p.key).some((m) => m.importance === "urgent" && isWaiting(m)),
    };
  });

  // Meetings come from the calendar only if the owner switched meeting briefs on.
  const { events, ownAddresses } = config.features.meetingBriefs ? await upcomingMeetings(user.id) : { events: [], ownAddresses: [] as string[] };
  const briefs = events.length > 0 ? buildBriefs(events, messages as unknown as Parameters<typeof buildBriefs>[1], ownAddresses) : [];

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
      <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">People</h1>
      {messages.some((m) => m.summary && !m.details?.title) && <FillTitles />}

      {needsReconnect && (
        <a href="/api/connect/microsoft/start" className="mt-6 block rounded-2xl bg-alert-soft px-5 py-3 text-sm font-medium text-alert">
          Outlook needs to be reconnected, so no new mail is being read. Reconnect →
        </a>
      )}
      {(newNumbers ?? 0) > 0 && (
        <Link href="/dashboard/settings" className="mt-6 block rounded-2xl bg-accent-soft px-5 py-3 text-sm font-medium text-accent">
          {newNumbers} new {newNumbers === 1 ? "number" : "numbers"} texted you. Review and add them →
        </Link>
      )}

      {people.length > 0 ? (
        <>
          <div className="mt-6">
            <Ask />
          </div>
          <div className="mt-6">
            <PeopleList people={people} />
          </div>
        </>
      ) : (
        <SetupChecklist connected={hasConnection} topics={(categoryCount ?? 0) > 0} texts={(contactCount ?? 0) > 0} />
      )}

      {briefs.length > 0 && (
        <div className="mt-10">
          <MeetingBriefs briefs={briefs} now={clock()} />
        </div>
      )}
    </div>
  );
}
