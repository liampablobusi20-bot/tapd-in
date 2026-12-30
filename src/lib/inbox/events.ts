// Dates and times found in messages: checking what the AI proposed and wording it for the page.
// Times are Arizona local time (it has no daylight saving).

export type SuggestedEvent = { title: string; start: string; end: string | null };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const PHOENIX_OFFSET_MS = 7 * 3_600_000;
const DAY_MS = 86_400_000;

// A local time as milliseconds, ignoring zones, so two local times can be compared and added to.
function localMs(value: string): number | null {
  if (!DATE.test(value) && !DATETIME.test(value)) return null;
  const [d, t] = value.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = t ? t.split(":").map(Number) : [0, 0];
  if (hh > 23 || mm > 59) return null;
  const ms = Date.UTC(y, m - 1, day, hh, mm);
  const back = new Date(ms);
  // Rejects dates that don't exist, such as the 31st of April.
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== day) return null;
  return ms;
}

function fromLocalMs(ms: number, withTime: boolean): string {
  const iso = new Date(ms).toISOString();
  return withTime ? iso.slice(0, 16) : iso.slice(0, 10);
}

// Only a believable event counts: a real date, soon enough to matter, with a short plain title.
export function cleanEvent(value: unknown, nowMs: number = Date.now()): SuggestedEvent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { title, start, end } = value as Record<string, unknown>;
  if (typeof title !== "string" || typeof start !== "string") return null;
  const cleanTitle = title.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!cleanTitle) return null;

  const startMs = localMs(start);
  if (startMs === null) return null;
  const todayMs = localMs(fromLocalMs(nowMs - PHOENIX_OFFSET_MS, false)) as number;
  if (startMs < todayMs - DAY_MS || startMs > todayMs + 400 * DAY_MS) return null;

  const timed = DATETIME.test(start);
  let cleanEnd: string | null = null;
  if (typeof end === "string" && end) {
    const endMs = localMs(end);
    // The end must use the same form as the start, come after it, and not run on for days.
    if (endMs !== null && DATETIME.test(end) === timed && endMs > startMs && endMs - startMs <= (timed ? 14 * 3_600_000 : 14 * DAY_MS)) {
      cleanEnd = end;
    }
  }
  return { title: cleanTitle, start, end: cleanEnd };
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function clock(value: string): string {
  const [hh, mm] = value.split("T")[1].split(":").map(Number);
  const hour = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour}${mm ? `:${String(mm).padStart(2, "0")}` : ""} ${hh < 12 ? "AM" : "PM"}`;
}

// "Thu, Dec 24 · 2 PM" or "Thu, Dec 24 · 2 to 3 PM" or "Thu, Dec 24 · all day".
export function whenLabel(start: string, end: string | null): string {
  const ms = localMs(start);
  if (ms === null) return start;
  const d = new Date(ms);
  const day = `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  if (!DATETIME.test(start)) return `${day} · all day`;
  if (end && DATETIME.test(end) && end.slice(0, 10) === start.slice(0, 10)) return `${day} · ${clock(start)} to ${clock(end)}`;
  return `${day} · ${clock(start)}`;
}
