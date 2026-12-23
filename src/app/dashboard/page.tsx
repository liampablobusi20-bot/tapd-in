import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { eyebrow } from "@/components/ui";
import { formatPhone, isNumberLabel, replyLink } from "@/lib/inbox/texts";
import { groupConversations } from "@/lib/inbox/conversations";
import { personKey } from "@/lib/inbox/people";
import { ConversationButton, NameNumber } from "./texts-forms";
import { DoneButton, GotItButton, RemoveButton, TestDigestButton } from "./inbox-forms";
import { MeetingBriefs } from "./meeting-briefs";
import { SuggestedEvents, type EventMessage } from "./suggested-events";
import { getConfig } from "@/lib/inbox/config-store";
import { SetupChecklist } from "./setup-checklist";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildBriefs } from "@/lib/inbox/briefs";
import { upcomingMeetings } from "@/lib/inbox/microsoft-sync";
import { nudgeLink, owedLabel, owedState, phoenixToday, worthSurfacing } from "@/lib/inbox/owed";

const TZ = "America/Phoenix";

const sevenDaysAgo = () => new Date(Date.now() - 7 * 86_400_000).toISOString();
const sixtyDaysAgo = () => new Date(Date.now() - 60 * 86_400_000).toISOString();
const thirtyDaysAgo = () => new Date(Date.now() - 30 * 86_400_000).toISOString();
const nowMs = () => Date.now();
const daysWaiting = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));

type Message = {
  id: string;
  source: string;
  sender_name: string | null;
  sender_address: string | null;
  subject: string | null;
  summary: string | null;
  importance: "urgent" | "normal" | "low" | null;
  status: string;
  category_id: string | null;
  received_at: string;
  needs_reply?: boolean;
  resolved_at?: string | null;
  answered_at?: string | null;
  promise?: string | null;
  promise_due?: string | null;
  promise_resolved_at?: string | null;
};

function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: TZ });
}

function replyHref(m: Message) {
  if (m.source === "sms") return replyLink(m.sender_address);
  if (!m.sender_address) return null;
  const subject = m.subject?.trim() ? `Re: ${m.subject.replace(/^re:\s*/i, "")}` : "";
  return `mailto:${m.sender_address}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
}

function MessageRow({ m, tag, convoCount = 1, waitingDays }: { m: Message; tag?: string; convoCount?: number; waitingDays?: number }) {
  const reply = replyHref(m);
  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <p className="text-[15px] leading-snug">
        <Link
          href={`/dashboard/people/${encodeURIComponent(personKey(m.sender_name, m.sender_address))}`}
          className="font-semibold hover:underline"
        >
          {m.source === "sms" && m.sender_address && isNumberLabel(m.sender_name) ? formatPhone(m.sender_address) : m.sender_name || m.sender_address || "Someone"}
        </Link>
        <span className="text-faint"> · {dayLabel(m.received_at)}</span>
        {m.source === "sms" && <span className="text-faint"> · Text</span>}
        {tag && <span className="text-faint"> · {tag}</span>}
        {waitingDays !== undefined && (
          <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 align-middle text-[11px] font-medium text-accent">
            {waitingDays === 0 ? "Today" : `Waiting ${waitingDays} ${waitingDays === 1 ? "day" : "days"}`}
          </span>
        )}
        {m.importance === "urgent" && (
          <span className="ml-2 rounded-full bg-alert-soft px-2 py-0.5 align-middle text-[11px] font-medium text-alert">
            Urgent
          </span>
        )}
      </p>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
        {m.status === "pending" ? "Sorting…" : m.status === "failed" ? "This one couldn't be read." : m.summary}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-faint">
        {reply && (
          <a href={reply} className="font-medium transition-colors hover:text-ink">
            Reply
          </a>
        )}
        {waitingDays !== undefined && <DoneButton id={m.id} />}
        <RemoveButton id={m.id} kind="message" label="Not business" />
        {m.source === "sms" && m.sender_address && isNumberLabel(m.sender_name) && <NameNumber handle={m.sender_address} />}
        {convoCount > 1 && <ConversationButton messageId={m.id} count={convoCount} />}
      </div>
    </li>
  );
}

// Shows the first few rows and folds the rest away, so a busy week stays calm.
function Rows({ list, render, limit = 5 }: { list: Message[]; render: (m: Message) => React.ReactNode; limit?: number }) {
  const tail = list.slice(limit);
  return (
    <>
      {list.slice(0, limit).map(render)}
      {tail.length > 0 && (
        <li className="pt-5">
          <details>
            <summary className="cursor-pointer text-sm font-medium text-muted hover:text-ink">Show {tail.length} more</summary>
            <ul className="mt-5 divide-y divide-line">{tail.map(render)}</ul>
          </details>
        </li>
      )}
    </>
  );
}

// One thing someone promised, with a quiet way to check in on it.
function OwedRow({ m, today }: { m: Message; today: string }) {
  const state = owedState(m.promise_due, today);
  const nudge = nudgeLink(m, m.promise ?? "", m.promise_due, today);
  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <p className="text-[15px] leading-snug">
        <Link href={`/dashboard/people/${encodeURIComponent(personKey(m.sender_name, m.sender_address))}`} className="font-semibold hover:underline">
          {m.sender_name || (m.sender_address && m.source === "sms" ? formatPhone(m.sender_address) : m.sender_address) || "Someone"}
        </Link>
        <span
          className={`ml-2 rounded-full px-2 py-0.5 align-middle text-[11px] font-medium ${
            state.state === "late" ? "bg-alert-soft text-alert" : "bg-accent-soft text-accent"
          }`}
        >
          {owedLabel(state, m.promise_due)}
        </span>
      </p>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted">Said they&apos;d {m.promise}.</p>
      <div className="mt-3 flex items-center gap-5 text-xs text-faint">
        <GotItButton id={m.id} />
        {nudge && (
          <a href={nudge} className="font-medium transition-colors hover:text-ink">
            Nudge
          </a>
        )}
      </div>
    </li>
  );
}

export default async function BriefingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const since = sevenDaysAgo();
  const waitingSelect =
    "id, source, sender_name, sender_address, subject, summary, importance, status, category_id, received_at, needs_reply, resolved_at, answered_at";
  const promiseSelect = "id, source, sender_name, sender_address, subject, received_at, promise, promise_due, promise_resolved_at";
  const [
    { data: profile },
    { data: categories },
    { data: rows },
    { count: newNumbers },
    { data: owed },
    { data: promised },
    { data: connections },
    { count: contactCount },
    { data: eventRows },
  ] = await Promise.all([
    supabase.from("users").select("display_name").eq("id", user.id).single(),
    supabase.from("inbox_categories").select("id, name").order("sort_order", { ascending: true }),
    supabase
      .from("inbox_messages")
      .select(waitingSelect)
      .neq("status", "skipped")
      .gte("received_at", since)
      .order("received_at", { ascending: false })
      .limit(200),
    supabase.from("inbox_text_suggestions").select("id", { count: "exact", head: true }).eq("status", "new"),
    // Things someone is waiting on can be older than a week, which is when they matter most.
    supabase
      .from("inbox_messages")
      .select(waitingSelect)
      .eq("status", "processed")
      .eq("needs_reply", true)
      .is("resolved_at", null)
      .is("answered_at", null)
      .gte("received_at", thirtyDaysAgo())
      .order("received_at", { ascending: true })
      .limit(50),
    supabase
      .from("inbox_messages")
      .select(promiseSelect)
      .eq("status", "processed")
      .not("promise", "is", null)
      .is("promise_resolved_at", null)
      .gte("received_at", thirtyDaysAgo())
      .order("promise_due", { ascending: true, nullsFirst: false })
      .limit(100),
    // The sign-in tokens live in this table, so it is read here on the server, for this owner only.
    createAdminClient().from("inbox_connections").select("status").eq("owner_id", user.id),
    supabase.from("inbox_text_contacts").select("id", { count: "exact", head: true }),
    // Meetings people mentioned, from today on. If the event columns aren't there yet this returns nothing.
    supabase
      .from("inbox_messages")
      .select("id, source, sender_name, sender_address, summary, event_title, event_start, event_end, event_status")
      .eq("status", "processed")
      .in("event_status", ["suggested", "added"])
      .gte("event_start", phoenixToday())
      .order("event_start", { ascending: true })
      .limit(20),
  ]);
  const needsReconnect = (connections ?? []).some((c) => c.status === "needs_reconnect");
  const hasConnection = (connections ?? []).some((c) => c.status === "active");
  // Meetings come from the calendar only if the owner switched meeting briefs on.
  // Each is matched against the last 60 days of what people said.
  const config = await getConfig(user.id);
  const { events, ownAddresses } = config.features.meetingBriefs ? await upcomingMeetings(user.id) : { events: [], ownAddresses: [] as string[] };
  let meetings: ReturnType<typeof buildBriefs> = [];
  if (events.length > 0) {
    const { data: history } = await supabase
      .from("inbox_messages")
      .select(`${promiseSelect}, summary, importance, needs_reply, resolved_at, answered_at`)
      .eq("status", "processed")
      .gte("received_at", sixtyDaysAgo())
      .order("received_at", { ascending: false })
      .limit(1000);
    meetings = buildBriefs(events, (history ?? []) as Message[], ownAddresses);
  }
  const today = phoenixToday();
  const owedToYou = ((config.features.owedToYou ? promised : []) as Message[] | null ?? [])
    .filter((m) => worthSurfacing(owedState(m.promise_due, today)))
    .sort((a, b) => (a.promise_due ?? "").localeCompare(b.promise_due ?? ""));

  const suggestedEvents = (eventRows ?? []) as EventMessage[];
  const messages = (rows ?? []) as Message[];
  // Low-importance email stays out of the way. Texts are always shown, because they
  // only come from people the owner chose.
  const shown = messages.filter((m) => m.importance !== "low" || m.status !== "processed" || m.source === "sms");
  const waiting = ((config.features.waitingOnYou ? owed : []) as Message[] | null ?? []).filter((m) => m.status === "processed");
  const waitingIds = new Set(waiting.map((m) => m.id));
  const urgent = shown.filter((m) => m.importance === "urgent" && !waitingIds.has(m.id));
  const convos = groupConversations(shown.filter((m) => m.source === "sms" && m.status === "processed"));
  const convoCount = (m: Message) => convos.get(m.id)?.length ?? 1;
  const rest = shown.filter((m) => m.importance !== "urgent" && !waitingIds.has(m.id));
  const topicName = new Map((categories ?? []).map((c) => [c.id, c.name]));
  const known = new Set((categories ?? []).map((c) => c.id));
  const sections = [
    ...(categories ?? []).map((c) => ({ key: c.id, title: c.name, items: rest.filter((m) => m.category_id === c.id) })),
    { key: "other", title: "Other", items: rest.filter((m) => !m.category_id || !known.has(m.category_id)) },
  ].filter((s) => s.items.length > 0);

  const name = profile?.display_name?.trim();

  return (
    <div className="mx-auto max-w-3xl px-6 py-14 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className={eyebrow}>Last 7 days</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">
            {name ? `${name}, here's your week.` : "Your week, briefly."}
          </h1>
        </div>
        <TestDigestButton />
      </div>

      {needsReconnect && (
        <a
          href="/api/connect/microsoft/start"
          className="mt-6 block rounded-2xl bg-alert-soft px-5 py-3 text-sm font-medium text-alert"
        >
          Outlook needs to be reconnected, so no new mail is being read. Reconnect →
        </a>
      )}

      {(newNumbers ?? 0) > 0 && (
        <Link
          href="/dashboard/settings"
          className="mt-6 block rounded-2xl bg-accent-soft px-5 py-3 text-sm font-medium text-accent"
        >
          {newNumbers} new {newNumbers === 1 ? "number" : "numbers"} texted you. Review and add them →
        </Link>
      )}

      {(shown.length > 0 || waiting.length > 0 || owedToYou.length > 0) && (
        <p className="mt-6 text-muted">
          {waiting.length > 0 && (
            <>
              <span className="font-medium text-accent">{waiting.length} waiting on you</span> ·{" "}
            </>
          )}
          {owedToYou.length > 0 && (
            <>
              <span className="font-medium">{owedToYou.length} owed to you</span> ·{" "}
            </>
          )}
          {shown.length} {shown.length === 1 ? "message" : "messages"} sorted
          {urgent.length > 0 && <> · <span className="font-medium text-alert">{urgent.length} urgent</span></>}
        </p>
      )}

      {shown.length === 0 && waiting.length === 0 && owedToYou.length === 0 ? (
        <SetupChecklist connected={hasConnection} topics={(categories ?? []).length > 0} texts={(contactCount ?? 0) > 0} />
      ) : (
        <div className="mt-12 flex flex-col gap-12">
          <SuggestedEvents events={suggestedEvents} />
          <MeetingBriefs briefs={meetings} now={nowMs()} />
          {waiting.length > 0 && (
            <section>
              <p className={`${eyebrow} text-accent`}>Waiting on you</p>
              <ul className="mt-5 divide-y divide-line rounded-3xl border border-accent/25 bg-card p-7 sm:p-8">
                <Rows
                  list={waiting}
                  render={(m) => (
                    <MessageRow
                      key={m.id}
                      m={m}
                      waitingDays={daysWaiting(m.received_at)}
                      convoCount={convoCount(m)}
                      tag={(m.category_id && topicName.get(m.category_id)) || undefined}
                    />
                  )}
                />
              </ul>
            </section>
          )}
          {owedToYou.length > 0 && (
            <section>
              <p className={eyebrow}>Owed to you</p>
              <ul className="mt-5 divide-y divide-line rounded-3xl border border-line bg-card p-7 sm:p-8">
                <Rows list={owedToYou} render={(m) => <OwedRow key={m.id} m={m} today={today} />} />
              </ul>
            </section>
          )}
          {urgent.length > 0 && (
            <section>
              <p className={`${eyebrow} text-alert`}>Needs your attention</p>
              <ul className="mt-5 divide-y divide-line rounded-3xl border border-alert/20 bg-card p-7 sm:p-8">
                <Rows
                  list={urgent}
                  render={(m) => (
                    <MessageRow key={m.id} m={m} convoCount={convoCount(m)} tag={(m.category_id && topicName.get(m.category_id)) || undefined} />
                  )}
                />
              </ul>
            </section>
          )}
          {sections.map((section) => (
            <section key={section.key}>
              <p className={eyebrow}>{section.title}</p>
              <ul className="mt-5 divide-y divide-line rounded-3xl border border-line bg-card p-7 sm:p-8">
                <Rows list={section.items} render={(m) => <MessageRow key={m.id} m={m} convoCount={convoCount(m)} />} />
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
