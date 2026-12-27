// Turns a person's messages into what the screens show: the badge and preview line on the People list, the fact
// cards, and the lines of the invoice sheet. Pure, so the real pages and the sample preview share it.

import { money, type Details } from "@/lib/inbox/details";
import { whenLabel } from "@/lib/inbox/events";

export type Facts = {
  details?: Details | null;
  event_title?: string | null;
  event_start?: string | null;
  event_end?: string | null;
  event_status?: string | null;
};

export type FactMessage = Facts & { id: string; source: string; summary: string | null; received_at: string };

const NEW_WINDOW_MS = 3 * 86_400_000;

export const hasEvent = (m: Facts) => Boolean(m.event_title && m.event_start && m.event_status !== "dismissed");
export const hasFacts = (m: Facts) => Boolean(m.details?.items.length || m.details?.address || hasEvent(m));

// "Mulch · $100", "Walkthrough · Thu, Dec 24 · 2 PM", or an address.
export function headline(m: Facts): string | null {
  const items = m.details?.items ?? [];
  if (items.length) {
    const [first] = items;
    const rest = items.length - 1;
    return `${first.label}${first.amount === null ? "" : ` · ${money(first.amount)}`}${rest ? ` and ${rest} more` : ""}`;
  }
  if (hasEvent(m)) return `${m.event_title} · ${whenLabel(m.event_start as string, m.event_end ?? null)}`;
  return m.details?.address ?? null;
}

// For one person: how many messages arrived since they were last opened, and the newest fact to show.
// Someone never opened counts the last three days, so the first visit isn't a wall of badges.
export function badgeFor(mine: FactMessage[], seenAt: string | null, nowMs: number): { fresh: number; preview: string | null } {
  const since = seenAt ? Date.parse(seenAt) : nowMs - NEW_WINDOW_MS;
  const newest = [...mine].sort((a, b) => Date.parse(b.received_at) - Date.parse(a.received_at));
  const unseen = newest.filter((m) => Date.parse(m.received_at) > since);
  const fromUnseen = unseen.map(headline).find(Boolean);
  return { fresh: unseen.length, preview: fromUnseen ?? (unseen[0] ? unseen[0].summary : (newest.map(headline).find(Boolean) ?? null)) };
}

// The calendar day in Arizona, as YYYY-MM-DD.
export const phoenixDay = (iso: string) => new Date(Date.parse(iso) - 7 * 3_600_000).toISOString().slice(0, 10);
