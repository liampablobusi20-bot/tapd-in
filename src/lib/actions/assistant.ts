"use server";

import Anthropic from "@anthropic-ai/sdk";
import { requireInboxOwner } from "@/lib/inbox/require-owner";
import { pausedOwnerIds } from "@/lib/inbox/access";
import { logActivity } from "@/lib/inbox/activity-log";
import { formatPhone } from "@/lib/inbox/texts";
import { groupPeople, isWaiting, personKey, type PersonMessage } from "@/lib/inbox/people";
import { askModel, MAX_NOTES, type Answer, type Note } from "@/lib/inbox/assistant";
import type { Facts } from "@/lib/inbox/person-facts";

export type AskResult = ({ ok: true } & Answer) | { ok: false; error: string };

// Each question costs money, so there is a limit per day.
const DAILY_LIMIT = 20;

// Midnight today in Arizona.
const dayStart = () => `${new Date(Date.now() - 7 * 3_600_000).toISOString().slice(0, 10)}T07:00:00Z`;

export async function askTapdIn(question: string, onlyPerson?: string): Promise<AskResult> {
  const { supabase, user } = await requireInboxOwner();
  const asked = typeof question === "string" ? question.replace(/\s+/g, " ").trim().slice(0, 500) : "";
  if (!asked) return { ok: false, error: "Type a question first." };
  if ((await pausedOwnerIds([user.id])).has(user.id)) return { ok: false, error: "Your account is paused." };

  const { count, error: countError } = await supabase
    .from("inbox_activity")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id)
    .eq("event", "assistant_asked")
    .gte("created_at", dayStart());
  // Without the count there is no limit, so nothing is asked.
  if (countError) return { ok: false, error: "That didn't work. Try again." };
  if ((count ?? 0) >= DAILY_LIMIT) return { ok: false, error: `That's ${DAILY_LIMIT} questions today. Try again tomorrow.` };

  const { data, error } = await supabase
    .from("inbox_messages")
    .select(
      "id, source, sender_name, sender_address, summary, importance, received_at, needs_reply, resolved_at, answered_at, promise, promise_resolved_at, details, event_title, event_start, event_status"
    )
    .eq("owner_id", user.id)
    .eq("status", "processed")
    .gte("received_at", new Date(Date.now() - 90 * 86_400_000).toISOString())
    .order("received_at", { ascending: false })
    .limit(2000);
  if (error) return { ok: false, error: "That didn't work. Try again." };

  const messages = (data ?? []) as (PersonMessage & Facts)[];
  const names = new Map(groupPeople(messages, formatPhone).map((p) => [p.key, p.name]));
  const notes: Note[] = messages
    .map((m) => ({ m, key: personKey(m.sender_name, m.sender_address) }))
    .filter(({ m, key }) => m.summary && key && (!onlyPerson || key === onlyPerson))
    .slice(0, MAX_NOTES)
    .map(({ m, key }) => ({
      personKey: key,
      person: names.get(key) ?? "Someone",
      at: m.received_at,
      source: m.source,
      summary: m.summary as string,
      waiting: isWaiting(m),
      promise: m.promise_resolved_at ? null : (m.promise ?? null),
      details: m.details ?? null,
      meeting: m.event_title && m.event_start && m.event_status !== "dismissed" ? { title: m.event_title, start: m.event_start } : null,
    }));
  if (notes.length === 0) return { ok: false, error: "There's nothing to look through yet." };

  // Counted before asking, so many taps at once can't run past the limit for free.
  await logActivity(user.id, "assistant_asked");
  const answer = await askModel(new Anthropic(), asked, notes, new Date().toISOString());
  return answer ? { ok: true, ...answer } : { ok: false, error: "Couldn't answer that. Try asking another way." };
}
