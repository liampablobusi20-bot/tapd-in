// Suggested calendar events: checking what the AI proposed, and turning one into a calendar file the owner
// opens in whichever calendar they already use. Times are Arizona local time (it has no daylight saving).
// Nothing here talks to a calendar service: the owner's tap is the permission.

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

const ics = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Lines longer than 75 bytes are folded onto the next line, as the format requires.
function fold(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  for (const ch of line) {
    const limit = parts.length === 0 ? 75 : 74;
    if (encoder.encode(current + ch).length > limit) {
      parts.push(current);
      current = ch;
    } else current += ch;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

const stamp = (value: string) => value.replace(/[-:]/g, "");

export function buildIcs(event: { id: string; title: string; start: string; end: string | null; note?: string | null }, nowMs: number = Date.now()): string {
  const timed = DATETIME.test(event.start);
  const startMs = localMs(event.start);
  if (startMs === null) throw new Error("Bad event time");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Tapd In//Suggested event//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    "TZID:America/Phoenix",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:-0700",
    "TZOFFSETTO:-0700",
    "TZNAME:MST",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${event.id}@tapdin.tech`,
    `DTSTAMP:${new Date(nowMs).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`,
    `SUMMARY:${ics(event.title)}`,
  ];
  if (timed) {
    const endValue = event.end ?? fromLocalMs(startMs + 3_600_000, true);
    lines.push(`DTSTART;TZID=America/Phoenix:${stamp(event.start)}00`, `DTEND;TZID=America/Phoenix:${stamp(endValue)}00`);
  } else {
    // An all-day event ends the day after it starts.
    const endDay = event.end ?? fromLocalMs(startMs + DAY_MS, false);
    lines.push(`DTSTART;VALUE=DATE:${stamp(event.start)}`, `DTEND;VALUE=DATE:${stamp(endDay)}`);
  }
  if (event.note) lines.push(`DESCRIPTION:${ics(event.note.slice(0, 500))}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
