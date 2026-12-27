// The facts pulled from one message (what was mentioned, for how much, and where), and the plain-text
// invoice outline built from the ones the owner ticks. No imports, so it is easy to test.

export type Item = { label: string; amount: number | null };
// title: a few words naming the subject ("Question about subscription payment"), shown as the message's tab.
export type Details = { items: Item[]; address: string | null; title?: string };

// What the AI is told a title should be, both when a message arrives and when an older one is labeled.
export const TITLE_RULE =
  "a specific title of 2 to 6 words that tells this message apart from others by naming its actual subject, such as 'Question about Gmail setup', 'Question about subscription payment', 'Company revenue question' or 'Reschedule patio walkthrough'. Never only a general word like 'Question', 'Payment', 'Meeting' or 'Update'. No numbers, times, dates or prices.";

const MAX_ITEMS = 8;
const MAX_AMOUNT = 10_000_000;

// Every number written in the text, including "1,200" and "1.5k".
function numbersIn(text: string): number[] {
  const found: number[] = [];
  for (const m of text.matchAll(/(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\s?k\b)?/gi)) {
    const value = Number(`${m[1].replace(/,/g, "")}${m[2] ?? ""}`);
    found.push(value);
    if (m[3]) found.push(value * 1000);
  }
  return found;
}

// An amount only counts if the message really says it. This is what stops a made-up price.
export function amountInText(amount: number, text: string): boolean {
  return numbersIn(text).some((n) => Math.abs(n - amount) < 0.005);
}

function addressInText(address: string, text: string): boolean {
  const haystack = text.toLowerCase();
  const digits = address.match(/\d+/g) ?? [];
  if (!digits.every((d) => haystack.includes(d))) return false;
  const words = address.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  return words.length > 0 && words.some((w) => haystack.includes(w));
}

// Words only: a number, time or price in a title couldn't be checked, so a title with a digit is dropped.
export function cleanTitle(title: unknown): string | null {
  if (typeof title !== "string") return null;
  const words = title.replace(/\s+/g, " ").trim().replace(/[.!?,:;]+$/, "");
  return words && words.length <= 60 && words.split(" ").length <= 8 && !/[\d$]/.test(words) ? words : null;
}

export function cleanDetails(items: unknown, address: unknown, sourceText: string, title?: unknown): Details | null {
  const out: Item[] = [];
  const seen = new Set<string>();
  for (const raw of Array.isArray(items) ? items : []) {
    if (out.length >= MAX_ITEMS) break;
    if (!raw || typeof raw !== "object") continue;
    const { label, amount } = raw as Record<string, unknown>;
    if (typeof label !== "string") continue;
    const name = label.replace(/\s+/g, " ").trim().slice(0, 60);
    if (!name) continue;
    const value =
      typeof amount === "number" && Number.isFinite(amount) && amount > 0 && amount < MAX_AMOUNT && amountInText(amount, sourceText)
        ? Math.round(amount * 100) / 100
        : null;
    const key = `${name.toLowerCase()}|${value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ label: name, amount: value });
  }
  const place = typeof address === "string" ? address.replace(/\s+/g, " ").trim().slice(0, 120) : "";
  const cleanAddress = place && addressInText(place, sourceText) ? place : null;
  const about = cleanTitle(title);
  if (!out.length && !cleanAddress && !about) return null;
  return { items: out, address: cleanAddress, ...(about ? { title: about } : {}) };
}

export function money(amount: number): string {
  const cents = Math.round(amount * 100);
  return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

// What a person typed in a money box: "$1,200.50" is 1200.5. Anything else is null.
export function parseMoney(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return value < MAX_AMOUNT ? value : null;
}

// Added up in whole cents, by the app and not by the AI.
export function total(amounts: (number | null)[]): number {
  return amounts.reduce<number>((sum, a) => sum + Math.round((a ?? 0) * 100), 0) / 100;
}

const BLANK = "______";

export function buildOutline(input: {
  billTo: string;
  contact: string | null;
  jobDate: string | null;
  address: string | null;
  lines: { label: string; amount: number | null }[];
  labor: number | null;
  due: string;
}): string {
  const items = input.lines.map((l) => `  ${l.label}: ${l.amount === null ? BLANK : money(l.amount)}`);
  const missing = input.lines.some((l) => l.amount === null) || input.labor === null;
  const sum = total([...input.lines.map((l) => l.amount), input.labor]);
  return [
    `Bill to: ${input.billTo}${input.contact ? `, ${input.contact}` : ""}`,
    `Job date: ${input.jobDate ?? BLANK}`,
    `Address: ${input.address ?? BLANK}`,
    "Items:",
    ...(items.length ? items : [`  ${BLANK}`]),
    `Labor: ${input.labor === null ? BLANK : money(input.labor)}`,
    // Say so when something is still blank, so a part total is never taken for the whole bill.
    `Total: ${money(sum)}${missing ? " so far, blanks not included" : ""}`,
    `Due: ${input.due.trim() || BLANK}`,
  ].join("\n");
}
