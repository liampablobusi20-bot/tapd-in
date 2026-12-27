import { DismissEventButton } from "../inbox-forms";
import { chipsFor, chipText, hasEvent } from "@/lib/inbox/chips";
import { whenLabel } from "@/lib/inbox/events";
import type { FactMessage } from "@/lib/inbox/person-facts";

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Phoenix" });

const tones = { plain: "text-faint", accent: "font-medium text-accent", alert: "font-medium text-alert" };

// One message as small tabs ("Patio walkthrough 12:45", "Mulch $100"). Tapping it opens the context: the short note,
// where and when, and what can be done about it.
export function MessageLine({
  m,
  side,
  tone = "plain",
  today,
  demo = false,
  children,
}: {
  m: FactMessage;
  // What shows at the right of the row: a date, or how long it has waited.
  side?: string;
  tone?: keyof typeof tones;
  today: string;
  demo?: boolean;
  // Buttons for this row (Done, Reply and so on).
  children?: React.ReactNode;
}) {
  return (
    <li>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 flex-1 flex-wrap gap-2">
            {chipsFor(m).map((chip, i) => (
              <span key={i} className="rounded-2xl bg-accent-soft px-3.5 py-1.5 text-[15px] font-medium leading-snug">
                {chipText(chip)}
              </span>
            ))}
          </span>
          <span className={`flex-none text-xs ${tones[tone]}`}>{side ?? dateLabel(m.received_at)}</span>
          <span aria-hidden className="flex-none text-faint transition-transform group-open:rotate-90">
            ›
          </span>
        </summary>
        <div className="pb-5">
          <p className="rounded-2xl rounded-tl-sm border border-line px-4 py-3 text-sm leading-relaxed text-muted">{m.summary}</p>
          {hasEvent(m) && (
            <p className="mt-3 text-sm">
              <span className="font-medium">{m.event_title}</span> · {whenLabel(m.event_start as string, m.event_end ?? null)}
            </p>
          )}
          {m.details?.address && <p className="mt-2 text-sm">{m.details.address}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-faint">
            <span>
              {m.source === "sms" ? "Texted" : "Emailed"} {dateLabel(m.received_at)}
            </span>
            {/* A meeting that has already happened has nothing left to add. */}
            {hasEvent(m) && (m.event_start as string).slice(0, 10) >= today && (
              <>
                <form method="post" action={demo ? undefined : `/api/events/${m.id}/ics`}>
                  <button type={demo ? "button" : "submit"} className="font-medium text-ink underline underline-offset-4">
                    {m.event_status === "added" ? "Add again" : "Add to calendar"}
                  </button>
                </form>
                {!demo && m.event_status !== "added" && <DismissEventButton id={m.id} />}
              </>
            )}
            {children}
          </div>
        </div>
      </details>
    </li>
  );
}
