import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getConfig } from "@/lib/inbox/config-store";
import { eyebrow } from "@/components/ui";
import { formatPhone, isNumberLabel, replyLink } from "@/lib/inbox/texts";
import { messagesFor, isWaiting, groupPeople, type PersonMessage } from "@/lib/inbox/people";
import { DoneButton, GotItButton, RemoveButton } from "../../inbox-forms";
import { nudgeLink, owedLabel, owedState, phoenixToday } from "@/lib/inbox/owed";
import { CatchMeUpButton, NameNumber } from "../../texts-forms";
import { MarkSeen } from "../mark-seen";
import { FillTitles } from "../fill-titles";
import { InvoiceBlock } from "../person-facts-view";
import { MessageLine } from "../message-line";
import { Ask } from "../ask";
import { phoenixDay, type Facts } from "@/lib/inbox/person-facts";

const ninetyDaysAgo = () => new Date(Date.now() - 90 * 86_400_000).toISOString();
const clock = () => Date.now();
const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
type Message = PersonMessage & Facts;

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
  const [config, { data }, { data: mark }] = await Promise.all([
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
    supabase.from("inbox_person_marks").select("billed_at").eq("person_key", key).maybeSingle(),
  ]);

  const all = (data ?? []) as Message[];
  const mine = messagesFor(all, key) as Message[];
  // Also where someone lands after removing a person's last message.
  if (mine.length === 0) redirect("/dashboard/people");

  const person = groupPeople(mine, formatPhone)[0];
  const address = mine.find((m) => m.sender_address)?.sender_address ?? null;
  const contact = address ? (address.includes("@") ? address : formatPhone(address)) : null;
  const unnamed = mine.find((m) => m.source === "sms" && m.sender_address && isNumberLabel(m.sender_name));
  const waiting = config.features.waitingOnYou ? mine.filter(isWaiting).reverse() : [];
  const owedBy = config.features.owedToYou ? mine.filter((m) => m.promise && !m.promise_resolved_at).reverse() : [];
  // The timeline holds what isn't already listed above it.
  const listed = new Set([...waiting, ...owedBy].map((m) => m.id));
  const rest = mine.filter((m) => !listed.has(m.id));
  const now = clock();
  const today = phoenixToday();
  const day = phoenixDay(new Date(now).toISOString());
  const FIRST = 12;

  const line = (m: Message) => (
    <MessageLine key={m.id} m={m} today={day} tone={m.importance === "urgent" ? "alert" : "plain"}>
      <RemoveButton id={m.id} kind="message" label="Not business" />
    </MessageLine>
  );
  const box = "mt-3 divide-y divide-line rounded-3xl border bg-card px-5 sm:px-6";

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
      <Link href="/dashboard/people" className="text-sm text-muted hover:text-ink">
        ← People
      </Link>
      <h1 className="mt-6 font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">{person.name}</h1>
      {contact && contact !== person.name && <p className="mt-2 text-sm text-muted">{contact}</p>}
      {unnamed?.sender_address && (
        <div className="mt-2 text-xs">
          <NameNumber handle={unnamed.sender_address} />
        </div>
      )}
      <MarkSeen personKey={key} />
      {mine.some((m) => m.summary && !m.details?.title) && <FillTitles />}

      {waiting.length > 0 && (
        <section className="mt-8">
          <p className={`${eyebrow} text-accent`}>Waiting on you</p>
          <ul className={`${box} border-accent/25`}>
            {waiting.map((m) => {
              const days = daysSince(m.received_at);
              const reply = replyFor(m);
              return (
                <MessageLine key={m.id} m={m} today={day} tone="accent" side={days === 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"}`}>
                  <DoneButton id={m.id} />
                  {reply && (
                    <a href={reply} className="font-medium text-ink transition-opacity hover:opacity-70">
                      Reply
                    </a>
                  )}
                  <RemoveButton id={m.id} kind="message" label="Not business" />
                </MessageLine>
              );
            })}
          </ul>
        </section>
      )}

      {owedBy.length > 0 && (
        <section className="mt-8">
          <p className={eyebrow}>They owe you</p>
          <ul className={`${box} border-line`}>
            {owedBy.map((m) => {
              const state = owedState(m.promise_due, today);
              const nudge = nudgeLink(m, m.promise ?? "", m.promise_due, today);
              return (
                <MessageLine key={m.id} m={m} today={day} tone={state.state === "late" ? "alert" : "plain"} side={owedLabel(state, m.promise_due)}>
                  <GotItButton id={m.id} />
                  {nudge && (
                    <a href={nudge} className="font-medium text-ink transition-opacity hover:opacity-70">
                      Nudge
                    </a>
                  )}
                  <RemoveButton id={m.id} kind="message" label="Not business" />
                </MessageLine>
              );
            })}
          </ul>
        </section>
      )}

      {rest.length > 0 && (
        <section className="mt-8">
          <p className={eyebrow}>Timeline</p>
          <ul className={`${box} border-line`}>{rest.slice(0, FIRST).map(line)}</ul>
          {rest.length > FIRST && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium text-muted hover:text-ink">Show {rest.length - FIRST} earlier</summary>
              <ul className={`${box} border-line`}>{rest.slice(FIRST).map(line)}</ul>
            </details>
          )}
        </section>
      )}

      <InvoiceBlock
        personKey={key}
        billTo={person.name}
        contact={contact === person.name ? null : contact}
        messages={mine}
        billedAt={(mark?.billed_at as string | null | undefined) ?? null}
        nowMs={now}
      />

      <div className="mt-8">
        <Ask personKey={key} personName={person.name} />
      </div>
      {mine.length > 1 && (
        <div className="mt-4">
          <CatchMeUpButton personKey={key} />
        </div>
      )}
    </div>
  );
}
