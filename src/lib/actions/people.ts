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
import { logActivity } from "@/lib/inbox/activity-log";
import { applyConfigPatch, getConfig } from "@/lib/inbox/config-store";
import { MAX_REMOVED, nameKey, type RemovedPerson } from "@/lib/inbox/config";
import { personKey } from "@/lib/inbox/people";
import { formatPhone } from "@/lib/inbox/texts";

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

export type RemoveResult = { ok: true } | { ok: false; error: string };

// Takes someone off the People page for good: they come off the text list, their notes are deleted,
// and anything new from them is thrown away as it arrives.
export async function removePerson(key: string): Promise<RemoveResult> {
  const { supabase, user } = await requireInboxOwner();
  const failed: RemoveResult = { ok: false, error: "That didn't work. Try again." };
  if (!key || key.length > 200) return failed;

  // Read in pages: one request returns at most 1,000 rows.
  const mine: { id: string; sender_name: string | null; sender_address: string | null }[] = [];
  for (let from = 0; from < 50_000; from += 1000) {
    const { data, error } = await supabase
      .from("inbox_messages")
      .select("id, sender_name, sender_address")
      .eq("owner_id", user.id)
      .order("id", { ascending: true })
      .range(from, from + 999);
    if (error) return failed;
    mine.push(...(data ?? []).filter((m) => personKey(m.sender_name, m.sender_address) === key));
    if ((data?.length ?? 0) < 1000) break;
  }
  if (mine.length === 0) return { ok: true };

  const named = mine.find((m) => m.sender_name && /[a-z]/i.test(m.sender_name))?.sender_name ?? null;
  const handles = new Set(mine.map((m) => m.sender_address?.trim().toLowerCase()).filter((h): h is string => Boolean(h)));
  const { data: contactRows, error: contactError } = await supabase.from("inbox_text_contacts").select("name, handle").eq("owner_id", user.id);
  if (contactError) return failed;
  const contacts = (contactRows ?? []).filter((c) => handles.has(c.handle) || (named !== null && nameKey(c.name) !== "" && nameKey(c.name) === nameKey(named)));
  for (const c of contacts) handles.add(c.handle);

  const person: RemovedPerson = {
    id: crypto.randomUUID(),
    name: named ?? formatPhone([...handles][0] ?? key),
    handles: [...handles],
    contacts,
  };
  const others = (await getConfig(user.id)).removedPeople.filter((p) => !p.handles.some((h) => handles.has(h)));
  if (others.length >= MAX_REMOVED) return { ok: false, error: "Your removed list is full. Allow someone again in Settings first." };
  // Blocked first, so nothing new slips in while the rest is deleted.
  const saved = await applyConfigPatch(user.id, { removedPeople: [...others, person] }, "customer", "Removed a person", { log: false });
  if (!saved.ok) return failed;

  const admin = createAdminClient();
  if (handles.size) {
    for (const table of ["inbox_text_contacts", "inbox_text_suggestions"] as const) {
      const { error } = await admin.from(table).delete().eq("owner_id", user.id).in("handle", [...handles]);
      if (error) return failed;
    }
  }
  for (let i = 0; i < mine.length; i += 100) {
    const { error } = await admin.from("inbox_messages").delete().eq("owner_id", user.id).in("id", mine.slice(i, i + 100).map((m) => m.id));
    if (error) return failed;
  }
  await admin.from("inbox_person_marks").delete().eq("owner_id", user.id).eq("person_key", key);
  await logActivity(user.id, "text_person_removed");
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

// "Allow again" in Settings. New messages count from now on; deleted notes don't come back.
export async function restorePerson(id: string): Promise<RemoveResult> {
  const { supabase, user } = await requireInboxOwner();
  const removed = (await getConfig(user.id)).removedPeople;
  const person = removed.find((p) => p.id === id);
  if (!person) return { ok: true };
  if (person.contacts.length) {
    const { error } = await supabase
      .from("inbox_text_contacts")
      .upsert(person.contacts.map((c) => ({ owner_id: user.id, name: c.name, handle: c.handle })), { onConflict: "owner_id,handle" });
    if (error) return { ok: false, error: "That didn't work. Try again." };
  }
  const saved = await applyConfigPatch(user.id, { removedPeople: removed.filter((p) => p.id !== id) }, "customer", "Allowed a person again", { log: false });
  if (!saved.ok) return { ok: false, error: "That didn't work. Try again." };
  await logActivity(user.id, "text_person_added");
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
