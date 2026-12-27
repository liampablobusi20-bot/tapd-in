// The small tabs a message shows as: what it is about and, when there is one, the time or price
// ("Patio walkthrough 12:45", "Mulch $100"). Pure, so the real pages and the sample preview share it.
// Until an older message has a title, its tab is guessed from the short summary.

import { money, type Details } from "@/lib/inbox/details";

export type ChipMessage = {
  summary: string | null;
  needs_reply?: boolean | null;
  promise?: string | null;
  details?: Details | null;
  event_title?: string | null;
  event_start?: string | null;
  event_status?: string | null;
};

export type Chip = { label: string; figure: string | null };

const MAX_CHIPS = 3;

const capital = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// "3 bags of mulch" is "Mulch"; "Gravel, 2 yards" is "Gravel".
export function shortLabel(label: string): string {
  const unit = "(?:bags?|yards?|loads?|pallets?|boxes|box|gallons?|hours?|hrs?|days?|pieces?|feet|ft|tons?|sq ?ft)";
  const text = label
    .split(/[,(:;]/)[0]
    .replace(new RegExp(`^\\s*(?:\\d[\\d.,]*|a|an|the)\\s+(?:${unit}\\s+(?:of\\s+)?)?`, "i"), "")
    .trim();
  const words = (text || label).split(/\s+/).slice(0, 3);
  while (words.length > 1 && /^(of|for|the|and|to|a|an|in|on|with)$/i.test(words[words.length - 1])) words.pop();
  return capital(words.join(" ")) === "Amount mentioned" ? "Amount" : capital(words.join(" "));
}

// Every price written with a dollar sign (or "dollars") in the text.
export function dollarAmounts(text: string): number[] {
  const found: number[] = [];
  for (const m of text.matchAll(/\$\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?(\s?k\b)?|\b(\d+(?:\.\d{1,2})?)\s(?:dollars|bucks)\b/gi)) {
    const value = m[4] ? Number(m[4]) : Number(`${m[1].replace(/,/g, "")}${m[2] ?? ""}`) * (m[3] ? 1000 : 1);
    if (value > 0) found.push(value);
  }
  return found;
}

// "12:45", "2 PM". Only something plainly written as a time.
function timeInText(text: string): string | null {
  const m = text.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s?(a\.?m\.?|p\.?m\.?)(?![a-z])|\b([01]?\d|2[0-3]):([0-5]\d)\b/i);
  if (!m) return null;
  if (m[4]) return `${Number(m[4]) % 12 || 12}:${m[5]}`;
  return `${Number(m[1])}${m[2] && m[2] !== "00" ? `:${m[2]}` : ""} ${m[3][0].toUpperCase()}M`;
}

// An event's time, or its day when no time was given: "12:45", "2 PM", "Thu".
export function eventFigure(start: string): string {
  const [day, time] = start.split("T");
  if (!time) return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  const [h, min] = time.split(":").map(Number);
  // A time on the hour reads "2 PM"; others read "12:45".
  return min ? `${h % 12 || 12}:${String(min).padStart(2, "0")}` : `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
}

const WORDS: [RegExp, string][] = [
  [/\bcancel/i, "Cancelled"],
  [/\breschedul|\bmove (?:the|our|it)\b|\brunning late\b/i, "Reschedule"],
  [/\binvoice/i, "Invoice"],
  [/\bquote|\bestimate|\bbid\b/i, "Quote"],
  [/\bpaid\b|\bpayment|\bpay\b|\bdeposit|\bcheck for\b/i, "Payment"],
  [/\bwalk-?through/i, "Walkthrough"],
  [/\bappointment/i, "Appointment"],
  [/\bmeet/i, "Meeting"],
  [/\bdeliver|\bdrop(?:ping)? off/i, "Delivery"],
  [/\border/i, "Order"],
  [/\bcall\b|\bcall (?:me|back)/i, "Call"],
  [/\baddress\b/i, "Address"],
  [/\bthank/i, "Thanks"],
];

export function guessWord(m: ChipMessage): string {
  const found = WORDS.find(([pattern]) => pattern.test(m.summary ?? ""));
  if (found) return found[1];
  if (m.needs_reply) return "Question";
  return m.promise ? "Promise" : "Update";
}

export const hasEvent = (m: ChipMessage) => Boolean(m.event_title && m.event_start && m.event_status !== "dismissed");

export function chipsFor(m: ChipMessage): Chip[] {
  const title = m.details?.title ?? null;
  const items = m.details?.items ?? [];
  const chips: Chip[] = [];
  if (hasEvent(m)) {
    // "Walkthrough with Dana" is already on Dana's page, so the name goes.
    chips.push({ label: title ?? shortLabel((m.event_title as string).split(/\s+with\s+/i)[0]), figure: eventFigure(m.event_start as string) });
  }
  for (const item of items) {
    if (item.amount === null) continue;
    const label = shortLabel(item.label);
    // A price with no clear item borrows the message's title, so it never reads just "Amount $500".
    chips.push({ label: label === "Amount" ? (title ?? guessWord(m)) : label, figure: money(item.amount) });
  }
  if (chips.length === 0) {
    const [amount] = dollarAmounts(m.summary ?? "");
    const figure = amount ? money(amount) : timeInText(m.summary ?? "");
    if (title) chips.push({ label: title, figure });
    else if (items.length) chips.push(...items.map((item) => ({ label: shortLabel(item.label), figure: null })));
    else chips.push({ label: guessWord(m), figure });
  }
  return chips.slice(0, MAX_CHIPS);
}

export const chipText = (c: Chip) => (c.figure ? `${c.label} ${c.figure}` : c.label);
