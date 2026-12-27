import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getConfig } from "@/lib/inbox/config-store";
import { eyebrow } from "@/components/ui";
import { formatPhone, replyLink } from "@/lib/inbox/texts";
import { messagesFor, isWaiting, groupPeople, type PersonMessage } from "@/lib/inbox/people";
import { DoneButton, GotItButton } from "../../inbox-forms";
import { nudgeLink, owedLabel, owedState, phoenixToday } from "@/lib/inbox/owed";
import { CatchMeUpButton } from "../../texts-forms";
import { MarkSeen } from "../mark-seen";
import { PersonFactsView } from "../person-facts-view";
import type { Facts } from "@/lib/inbox/person-facts";

const ninetyDaysAgo = () => new Date(Date.now() - 90 * 86_400_000).toISOString();
const clock = () => Date.now();
const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Phoenix" });

function replyFor(m: PersonMessage) {
  if (m.source === "sms") return replyLink(m.sender_address);
  return m.sender_address ? `mailto:${m.sender_address}` : null;
}

export default async function PersonPage({ params }: { params: Promise<{ key: string }> }) {
  const { key: raw } = await params;
  const key = decodeURIComponent(raw);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!(await getConfig(user.id)).features.people) redirect("/dashboard");

  const { data } = await supabase
    .from("inbox_messages")
    .select("id, source, sender_name, sender_address, subject, summary, importance, received_at, needs_reply, resolved_at, answered_at, promise, promise_due, promise_resolved_at")
    .eq("status", "processed")
    .gte("received_at", ninetyDaysAgo())
    .order("received_at", { ascending: false })
    .limit(2000);

  const all = (data ?? []) as PersonMessage[];
  const mine = messagesFor(all, key);
  if (mine.length === 0) notFound();

  const person = groupPeople(mine, formatPhone)[0];
  // Read separately: without the database change for these, the page shows everything else as before.
  const [{ data: factRows }, { data: mark }] = await Promise.all([
    supabase
      .from("inbox_messages")
      .select("id, details, event_title, event_start, event_end, event_status")
      .in("id", mine.slice(0, 200).map((m) => m.id)),
    supabase.from("inbox_person_marks").select("billed_at").eq("person_key", key).maybeSingle(),
  ]);
  const facts = new Map(((factRows ?? []) as (Facts & { id: string })[]).map((f) => [f.id, f]));
  const address = mine.find((m) => m.sender_address)?.sender_address ?? null;
  const contact = address ? (address.includes("@") ? address : formatPhone(address)) : null;
  const waiting = mine.filter(isWaiting).reverse();
  const today = phoenixToday();
  const owedBy = mine.filter((m) => m.promise && !m.promise_resolved_at).reverse();
  const FIRST = 12;
  const recent = mine.slice(0, FIRST);
  const earlier = mine.slice(FIRST);

  const Item = ({ m }: { m: PersonMessage }) => (
    <li className="py-4 first:pt-0 last:pb-0">
      <p className="text-xs text-faint">
        {dateLabel(m.received_at)} · {m.source === "sms" ? "Text" : "Email"}
      </p>
      <p className="mt-1 text-[15px] leading-relaxed text-muted">{m.summary}</p>
    </li>
  );

  return (
    <div className="mx-auto max-w-3xl px-6 py-14 sm:py-20">
      <Link href="/dashboard/people" className="text-sm text-muted hover:text-ink">
        ← People
      </Link>
      <h1 className="mt-8 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">{person.name}</h1>
      <p className="mt-4 text-muted">
        {person.count} {person.count === 1 ? "message" : "messages"} · {person.channels.join(" and ")}
        {waiting.length > 0 && (
          <>
            {" "}
            · <span className="font-medium text-accent">{waiting.length} waiting on you</span>
          </>
        )}
      </p>

      <div className="mt-8">
        <CatchMeUpButton personKey={key} />
      </div>
      <MarkSeen personKey={key} />
      {factRows && (
        <PersonFactsView
          personKey={key}
          billTo={person.name}
          contact={contact === person.name ? null : contact}
          messages={mine.map((m) => ({ ...m, ...facts.get(m.id) }))}
          billedAt={(mark?.billed_at as string | null | undefined) ?? null}
          nowMs={clock()}
        />
      )}

      {waiting.length > 0 && (
        <section className="mt-12">
          <p className={`${eyebrow} text-accent`}>Waiting on you</p>
          <ul className="mt-5 divide-y divide-line rounded-3xl border border-accent/25 bg-card p-7 sm:p-8">
            {waiting.map((m) => {
              const days = daysSince(m.received_at);
              const reply = replyFor(m);
              return (
                <li key={m.id} className="py-4 first:pt-0 last:pb-0">
                  <p className="text-xs text-faint">
                    {days === 0 ? "Today" : `Waiting ${days} ${days === 1 ? "day" : "days"}`} · {m.source === "sms" ? "Text" : "Email"}
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">{m.summary}</p>
                  <div className="mt-3 flex items-center gap-5 text-xs text-faint">
                    <DoneButton id={m.id} />
                    {reply && (
                      <a href={reply} className="font-medium transition-colors hover:text-ink">
                        Reply
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {owedBy.length > 0 && (
        <section className="mt-12">
          <p className={eyebrow}>They owe you</p>
          <ul className="mt-5 divide-y divide-line rounded-3xl border border-line bg-card p-7 sm:p-8">
            {owedBy.map((m) => {
              const state = owedState(m.promise_due, today);
              const nudge = nudgeLink(m, m.promise ?? "", m.promise_due, today);
              return (
                <li key={m.id} className="py-4 first:pt-0 last:pb-0">
                  <p className="text-xs text-faint">
                    <span className={state.state === "late" ? "font-medium text-alert" : ""}>{owedLabel(state, m.promise_due)}</span> ·{" "}
                    {m.source === "sms" ? "Text" : "Email"}, {dateLabel(m.received_at)}
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">Said they&apos;d {m.promise}.</p>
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
            })}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <p className={eyebrow}>Timeline</p>
        <ul className="mt-5 divide-y divide-line rounded-3xl border border-line bg-card p-7 sm:p-8">
          {recent.map((m) => (
            <Item key={m.id} m={m} />
          ))}
        </ul>
        {earlier.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-muted hover:text-ink">Show {earlier.length} earlier</summary>
            <ul className="mt-4 divide-y divide-line rounded-3xl border border-line bg-card p-7 sm:p-8">
              {earlier.map((m) => (
                <Item key={m.id} m={m} />
              ))}
            </ul>
          </details>
        )}
      </section>
    </div>
  );
}
