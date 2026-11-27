"use client";

import { useActionState, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { btnPrimary, btnSecondary, field, label } from "@/components/ui";
import { bookCall, type BookState } from "./actions";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const noop = () => () => {};
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Phoenix";

// "2026-11-30" for an instant, in a time zone
function dayKey(iso: string, tz: string) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
  return p; // en-CA formats as YYYY-MM-DD
}
const timeLabel = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const longDate = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const fullLabel = (iso: string, tz: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
function zoneLabel(tz: string) {
  if (tz === "America/Phoenix") return "Arizona time";
  const n = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "long" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value;
  return n ? n.replace(/ (Standard|Daylight) /, " ") : tz;
}

export function BookingWidget({ slots }: { slots: string[] }) {
  const router = useRouter();
  // The visitor's time zone is only known in the browser; render the picker once it is.
  const tz = useSyncExternalStore(noop, browserZone, () => null);
  const [state, action, pending] = useActionState<BookState, FormData>(bookCall, { status: "idle" });

  const byDay = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!tz) return map;
    for (const s of slots) {
      const k = dayKey(s, tz);
      map.set(k, [...(map.get(k) ?? []), s]);
    }
    return map;
  }, [slots, tz]);
  const days = [...byDay.keys()].sort();

  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [pickedSlot, setPickedSlot] = useState<string | null>(null);
  const [monthOffset, setMonthOffset] = useState(0);
  const [meeting, setMeeting] = useState<"phone" | "video">("phone");

  const day = pickedDay && byDay.has(pickedDay) ? pickedDay : days[0] ?? null;
  const slot = pickedSlot && slots.includes(pickedSlot) ? pickedSlot : null;

  // A time that was just taken: reload the open times from the server.
  useEffect(() => {
    if (state.status === "error" && !state.field) router.refresh();
  }, [state, router]);

  if (!tz) return <div className="h-[420px] animate-pulse rounded-3xl border border-line bg-soft" aria-label="Loading times" />;

  if (state.status === "booked") {
    return (
      <div className="rounded-3xl bg-ink p-8 text-paper sm:p-12" role="status">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-paper/60">You&apos;re booked</p>
        <p className="mt-4 font-display text-4xl leading-tight sm:text-5xl">{fullLabel(state.startsAt, tz)}</p>
        <p className="mt-2 text-paper/70">{zoneLabel(tz)}</p>
        <p className="mt-8 max-w-xl leading-relaxed text-paper/85">
          {state.meeting === "video"
            ? "We'll email you a Google Meet link before the call."
            : `We'll call you at ${state.phone}.`}{" "}
          A confirmation is on its way to <span className="font-medium text-paper">{state.email}</span>, with a button to add it to your calendar. Need a different time? Just reply to that email.
        </p>
      </div>
    );
  }

  // Month grid for the month containing the first open day, shifted by monthOffset.
  const first = days[0] ?? dayKey(new Date().toISOString(), tz);
  const [fy, fm] = first.split("-").map(Number);
  const lastKey = days[days.length - 1] ?? first;
  const [ly, lm] = lastKey.split("-").map(Number);
  const maxOffset = (ly - fy) * 12 + (lm - fm);
  const view = new Date(Date.UTC(fy, fm - 1 + monthOffset, 1));
  const vy = view.getUTCFullYear();
  const vm = view.getUTCMonth();
  const lead = view.getUTCDay();
  const daysInMonth = new Date(Date.UTC(vy, vm + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${vy}-${String(vm + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`),
  ];
  const monthTitle = view.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const daySlots = day ? byDay.get(day) ?? [] : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
      {/* Calendar */}
      <section className="rounded-3xl border border-line bg-card p-6 sm:p-8" aria-label="Pick a day">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl text-ink">{monthTitle}</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMonthOffset((m) => Math.max(0, m - 1))}
              disabled={monthOffset === 0}
              className="grid size-9 place-items-center rounded-full border border-line text-ink transition hover:border-ink disabled:opacity-30 disabled:hover:border-line"
              aria-label="Previous month"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setMonthOffset((m) => Math.min(maxOffset, m + 1))}
              disabled={monthOffset >= maxOffset}
              className="grid size-9 place-items-center rounded-full border border-line text-ink transition hover:border-ink disabled:opacity-30 disabled:hover:border-line"
              aria-label="Next month"
            >
              ›
            </button>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase tracking-wider text-faint">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">{w}</div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((k, i) => {
            if (!k) return <div key={`b${i}`} />;
            const open = byDay.has(k);
            const selected = k === day;
            return (
              <button
                key={k}
                type="button"
                disabled={!open}
                onClick={() => {
                  setPickedDay(k);
                  setPickedSlot(null);
                }}
                aria-pressed={selected}
                aria-label={`${longDate(k)}${open ? `, ${byDay.get(k)!.length} times open` : ", no times"}`}
                className={[
                  "aspect-square rounded-full text-[15px] transition",
                  selected
                    ? "bg-ink font-medium text-paper"
                    : open
                      ? "font-medium text-ink hover:bg-soft ring-1 ring-inset ring-line"
                      : "cursor-default text-faint/60",
                ].join(" ")}
              >
                {Number(k.slice(8))}
              </button>
            );
          })}
        </div>
        <p className="mt-6 text-sm text-muted">Times shown in {zoneLabel(tz)}.</p>
      </section>

      {/* Times */}
      <section className="rounded-3xl border border-line bg-soft p-6 sm:p-8" aria-label="Pick a time">
        <h2 className="font-display text-2xl text-ink">{day ? longDate(day) : "No days open"}</h2>
        <p className="mt-1 text-sm text-muted">20 minutes · Phone or video</p>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {daySlots.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setPickedSlot(s)}
              aria-pressed={s === slot}
              className={[
                "rounded-full border px-4 py-3 text-[15px] font-medium transition",
                s === slot ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink hover:border-ink",
              ].join(" ")}
            >
              {timeLabel(s, tz)}
            </button>
          ))}
        </div>
        {!slot && <p className="mt-6 text-sm text-muted">Pick a time to fill in your details.</p>}
      </section>

      {/* Details */}
      {slot && (
        <form action={action} className="relative rounded-3xl border border-line bg-card p-6 sm:p-8 lg:col-span-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">Your call</p>
          <p className="mt-2 font-display text-3xl text-ink">
            {fullLabel(slot, tz)} <span className="text-muted">· {zoneLabel(tz)}</span>
          </p>

          <input type="hidden" name="slot" value={slot} />
          <input type="hidden" name="time_zone" value={tz} />
          <input type="hidden" name="meeting" value={meeting} />
          {/* Left empty by people; bots fill it in. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              Company website
              <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className={label}>Your name</span>
              <input name="name" required maxLength={100} autoComplete="name" className={field} aria-invalid={state.status === "error" && state.field === "name"} />
            </label>
            <label className="grid gap-1.5">
              <span className={label}>Business name</span>
              <input name="business" required maxLength={150} autoComplete="organization" className={field} aria-invalid={state.status === "error" && state.field === "business"} />
            </label>
            <label className="grid gap-1.5">
              <span className={label}>Email</span>
              <input name="email" type="email" required maxLength={200} autoComplete="email" className={field} aria-invalid={state.status === "error" && state.field === "email"} />
            </label>
            <label className="grid gap-1.5">
              <span className={label}>Phone {meeting === "video" && <span className="text-faint">(optional)</span>}</span>
              <input name="phone" type="tel" required={meeting === "phone"} maxLength={40} autoComplete="tel" className={field} aria-invalid={state.status === "error" && state.field === "phone"} />
            </label>
          </div>

          <fieldset className="mt-5">
            <legend className={label}>How should we talk?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  ["phone", "We call you"],
                  ["video", "Video call (Google Meet)"],
                ] as const
              ).map(([v, text]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setMeeting(v)}
                  aria-pressed={meeting === v}
                  className={[
                    "rounded-full border px-4 py-2 text-sm font-medium transition",
                    meeting === v ? "border-ink bg-ink text-paper" : "border-line text-ink hover:border-ink",
                  ].join(" ")}
                >
                  {text}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="mt-5 grid gap-1.5">
            <span className={label}>
              What would you like help with? <span className="text-faint">(optional)</span>
            </span>
            <textarea
              name="notes"
              rows={3}
              maxLength={1500}
              placeholder="e.g. We lose track of quote requests, and scheduling takes hours every week."
              className={`${field} resize-y`}
            />
          </label>
          <label className="mt-5 grid gap-1.5">
            <span className={label}>
              How did you hear about us? <span className="text-faint">(optional)</span>
            </span>
            <input name="heard_from" maxLength={200} className={field} />
          </label>

          {state.status === "error" && (
            <p role="alert" className="mt-5 rounded-xl bg-alert-soft px-4 py-3 text-sm text-alert">
              {state.message}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={pending} className={`${btnPrimary} px-7 py-3.5 text-[15px]`}>
              {pending ? "Booking…" : "Book this call"}
            </button>
            <button type="button" onClick={() => setPickedSlot(null)} className={btnSecondary}>
              Change time
            </button>
          </div>
          <p className="mt-4 text-xs text-faint">
            We only use your details to set up and follow up on this call. See our <a href="/privacy" className="underline">Privacy Policy</a>.
          </p>
        </form>
      )}
    </div>
  );
}
