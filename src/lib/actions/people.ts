"use server";

import Anthropic from "@anthropic-ai/sdk";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireInboxOwner } from "@/lib/inbox/require-owner";
import { messagesFor } from "@/lib/inbox/people";
import { summarizePersonNotes } from "@/lib/inbox/conversation-summary";
import { pausedOwnerIds } from "@/lib/inbox/access";
import { guessWord } from "@/lib/inbox/chips";
import type { Details } from "@/lib/inbox/details";
import { TITLE_BATCH, writeTitles } from "@/lib/inbox/titles";

export type CatchUpResult = { summary: string } | { error: string };

// Combines the one-line notes already kept for a person into a short catch-up.
// Runs only when asked for, and uses the summaries, not the original messages.
export async function catchMeUp(key: string): Promise<CatchUpResult> {
  const { supabase, user } = await requireInboxOwner();
  const { data } = await supabase
    .from("inbox_messages")
    .select("id, source, sender_name, sender_address, summary, importance, received_at")
    .eq("owner_id", user.id)
    .eq("status", "processed")
    .gte("received_at", new Date(Date.now() - 90 * 86_400_000).toISOString())
    .limit(2000);

  const mine = messagesFor(data ?? [], key)
    .filter((m) => m.summary)
    .slice(0, 25)
    .reverse();
  if (mine.length < 2) return { error: "There isn't enough yet to catch up on." };

  const notes = mine.map((m) => ({
    at: `${new Date(m.received_at).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Phoenix" })} ${m.source === "sms" ? "text" : "email"}`,
    summary: m.summary as string,
  }));
  const name = mine[mine.length - 1].sender_name ?? "this person";
  const summary = await summarizePersonNotes(new Anthropic(), name, notes);
  return summary ? { summary } : { error: "Couldn't catch you up. Try again." };
}

// Opening a person clears their "new" badge. A failure here only leaves the badge showing, so it stays quiet.
export async function markPersonSeen(key: string) {
  const { user } = await requireInboxOwner();
  if (!key || key.length > 200) return;
  const { error } = await createAdminClient()
    .from("inbox_person_marks")
    .upsert({ owner_id: user.id, person_key: key, seen_at: new Date().toISOString() }, { onConflict: "owner_id,person_key" });
  if (error) console.error("Seen mark not saved:", error.message);
  else revalidatePath("/dashboard/people");
}

// "Billed": the next invoice sheet for this person starts from now.
export async function markPersonBilled(key: string): Promise<{ ok: boolean }> {
  const { user } = await requireInboxOwner();
  if (!key || key.length > 200) return { ok: false };
  const { error } = await createAdminClient()
    .from("inbox_person_marks")
    .upsert({ owner_id: user.id, person_key: key, billed_at: new Date().toISOString() }, { onConflict: "owner_id,person_key" });
  if (error) return { ok: false };
  revalidatePath(`/dashboard/people/${encodeURIComponent(key)}`);
  return { ok: true };
}

// Gives a title to messages that don't have one yet, a few batches at a time.
export async function addMissingTitles() {
  const { supabase, user } = await requireInboxOwner();
  if ((await pausedOwnerIds([user.id])).has(user.id)) return;
  const { data } = await supabase
    .from("inbox_messages")
    .select("id, summary, needs_reply, promise, details")
    .eq("owner_id", user.id)
    .eq("status", "processed")
    .gte("received_at", new Date(Date.now() - 90 * 86_400_000).toISOString())
    .order("received_at", { ascending: false })
    .limit(2000);
  type Row = { id: string; summary: string | null; needs_reply: boolean | null; promise: string | null; details: Details | null };
  const missing = ((data ?? []) as Row[]).filter((m) => m.summary && !m.details?.title).slice(0, TITLE_BATCH * 3);
  if (missing.length === 0) return;

  const client = new Anthropic();
  const admin = createAdminClient();
  let saved = 0;
  for (let start = 0; start < missing.length; start += TITLE_BATCH) {
    const batch = missing.slice(start, start + TITLE_BATCH);
    const titles = await writeTitles(client, batch.map((m) => m.summary as string));
    if (!titles) break;
    for (const [i, m] of batch.entries()) {
      // A plain word stands in when no usable title came back, so the same message isn't asked about forever.
      const title = titles[i] ?? guessWord(m);
      const details: Details = { items: m.details?.items ?? [], address: m.details?.address ?? null, title };
      const { error } = await admin.from("inbox_messages").update({ details }).eq("id", m.id).eq("owner_id", user.id);
      if (error) console.error("Title not saved:", error.message);
      else saved++;
    }
  }
  if (saved) revalidatePath("/dashboard", "layout");
}
