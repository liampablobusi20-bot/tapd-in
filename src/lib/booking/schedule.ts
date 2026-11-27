// When people can book a free call on /book. Change the hours here; everything else follows.
// Times are Arizona time (America/Phoenix never changes for daylight saving, so it's always UTC-7).
// Visitors see the same slots converted into their own time zone.

// Hours people can book, per day of the week (24-hour, Arizona time): [first start, last end].
// Calls are 20 minutes and start every 30 minutes, so there's always a short gap between them.
const WEEKDAY: [string, string] = ["15:00", "20:00"]; // 3:00 - 8:00 PM
const WEEKEND: [string, string] = ["08:00", "20:00"]; // 8:00 AM - 8:00 PM

export const BOOKING = {
  timeZone: "America/Phoenix",
  utcOffsetHours: -7,
  // 0 = Sunday ... 6 = Saturday. Leave a day out to close it.
  hours: { 0: WEEKEND, 1: WEEKDAY, 2: WEEKDAY, 3: WEEKDAY, 4: WEEKDAY, 5: WEEKDAY, 6: WEEKEND } as Record<number, [string, string]>,
  stepMinutes: 30,
  minutes: 20,
  // No bookings sooner than this, so someone always sees it in time.
  minNoticeHours: 4,
  // How far ahead people can book.
  daysAhead: 21,
  // Extra days off (YYYY-MM-DD, Arizona dates), e.g. a vacation. US federal holidays are skipped automatically.
  blockedDates: [] as string[],
};

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const pad = (n: number) => String(n).padStart(2, "0");
const key = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`; // m is 1-12

// nth (1-based) weekday of a month, or the last one when n = -1
function nthWeekday(y: number, m: number, weekday: number, n: number): number {
  if (n > 0) {
    const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
  }
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lastWd = new Date(Date.UTC(y, m - 1, lastDay)).getUTCDay();
  return lastDay - ((lastWd - weekday + 7) % 7);
}

// US federal holidays for a year, with the weekday they're observed on.
export function federalHolidays(y: number): Set<string> {
  const out = new Set<string>();
  const fixed = (m: number, d: number) => {
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const shifted = new Date(Date.UTC(y, m - 1, d + (wd === 6 ? -1 : wd === 0 ? 1 : 0)));
    out.add(key(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate()));
  };
  fixed(1, 1); fixed(6, 19); fixed(7, 4); fixed(11, 11); fixed(12, 25);
  out.add(key(y, 1, nthWeekday(y, 1, 1, 3)));   // Martin Luther King Jr. Day
  out.add(key(y, 2, nthWeekday(y, 2, 1, 3)));   // Presidents' Day
  out.add(key(y, 5, nthWeekday(y, 5, 1, -1)));  // Memorial Day
  out.add(key(y, 9, nthWeekday(y, 9, 1, 1)));   // Labor Day
  out.add(key(y, 10, nthWeekday(y, 10, 1, 2))); // Columbus Day
  out.add(key(y, 11, nthWeekday(y, 11, 4, 4))); // Thanksgiving
  return out;
}

// Every open slot from `now`, as ISO strings (UTC). `taken` holds ISO strings already booked.
export function openSlots(now: Date, taken: Set<string> = new Set()): string[] {
  const offsetMs = BOOKING.utcOffsetHours * 3600_000;
  const earliest = now.getTime() + BOOKING.minNoticeHours * 3600_000;
  const local = new Date(now.getTime() + offsetMs); // Arizona wall-clock, read with getUTC*
  const slots: string[] = [];
  const holidayCache = new Map<number, Set<string>>();
  for (let i = 0; i <= BOOKING.daysAhead; i++) {
    const day = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + i));
    const y = day.getUTCFullYear(), m = day.getUTCMonth() + 1, d = day.getUTCDate();
    const hours = BOOKING.hours[day.getUTCDay()];
    if (!hours) continue;
    const k = key(y, m, d);
    if (!holidayCache.has(y)) holidayCache.set(y, federalHolidays(y));
    if (holidayCache.get(y)!.has(k) || BOOKING.blockedDates.includes(k)) continue;
    for (let t = toMin(hours[0]); t + BOOKING.minutes <= toMin(hours[1]); t += BOOKING.stepMinutes) {
      const start = Date.UTC(y, m - 1, d, 0, t) - offsetMs;
      if (start < earliest) continue;
      const iso = new Date(start).toISOString();
      if (!taken.has(iso)) slots.push(iso);
    }
  }
  return slots;
}

export const slotEnd = (iso: string) => new Date(new Date(iso).getTime() + BOOKING.minutes * 60_000).toISOString();

// "Mon, Nov 30, 4:00 PM" in a given time zone (falls back to Arizona time for unknown zones).
export function formatSlot(iso: string, timeZone: string = BOOKING.timeZone): string {
  const opts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone };
  try {
    return new Intl.DateTimeFormat("en-US", opts).format(new Date(iso));
  } catch {
    return new Intl.DateTimeFormat("en-US", { ...opts, timeZone: BOOKING.timeZone }).format(new Date(iso));
  }
}

// "Central Time", "Arizona Time" ... for labels
export function zoneName(timeZone: string): string {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "long" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value;
    if (timeZone === "America/Phoenix") return "Arizona time";
    return part ? part.replace(/ (Standard|Daylight) /, " ") : timeZone;
  } catch {
    return timeZone;
  }
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
