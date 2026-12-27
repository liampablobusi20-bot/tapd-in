// Turns a person's messages into the badge and tab on the People list, and the lines of the invoice sheet.
// Pure, so the real pages and the sample preview share it.

import { chipsFor, chipText, dollarAmounts, guessWord, type ChipMessage } from "@/lib/inbox/chips";
import type { Details } from "@/lib/inbox/details";

export type Facts = {
  details?: Details | null;
  event_title?: string | null;
  event_start?: string | null;
  event_end?: string | null;
  event_status?: string | null;
};

export type FactMessage = Facts &
  ChipMessage & { id: string; source: string; summary: string | null; received_at: string };

const NEW_WINDOW_MS = 3 * 86_400_000;

// What an invoice could use from one message. A message with no listed items still offers any price its note states.
export function billable(m: FactMessage): { label: string; amount: number | null }[] {
  if (m.details?.items.length) return m.details.items;
  return dollarAmounts(m.summary ?? "").map((amount) => ({ label: m.details?.title ?? guessWord(m), amount }));
}

// For one person: how many messages arrived since they were last opened, and the tab for the newest one.
// Someone never opened counts the last three days, so the first visit isn't a wall of badges.
export function badgeFor(mine: FactMessage[], seenAt: string | null, nowMs: number): { fresh: number; preview: string | null } {
  const since = seenAt ? Date.parse(seenAt) : nowMs - NEW_WINDOW_MS;
  const newest = [...mine].sort((a, b) => Date.parse(b.received_at) - Date.parse(a.received_at));
  const unseen = newest.filter((m) => Date.parse(m.received_at) > since);
  return { fresh: unseen.length, preview: newest[0] ? chipText(chipsFor(newest[0])[0]) : null };
}

// The calendar day in Arizona, as YYYY-MM-DD.
export const phoenixDay = (iso: string) => new Date(Date.parse(iso) - 7 * 3_600_000).toISOString().slice(0, 10);
