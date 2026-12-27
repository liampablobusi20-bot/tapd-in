import { eyebrow } from "@/components/ui";
import { money } from "@/lib/inbox/details";
import { whenLabel } from "@/lib/inbox/events";
import { hasEvent, hasFacts, type FactMessage } from "@/lib/inbox/person-facts";

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Phoenix" });
const channel = (source: string) => (source === "sms" ? "Text" : "Email");
const SHOWN = 8;

// What was actually said: dates, things, amounts and addresses, newest first. Tapping "Context" opens a bubble
// with the short summary of the message it came from.
export function FactCards({ messages, today, demo = false }: { messages: FactMessage[]; today: string; demo?: boolean }) {
  const cards = messages.filter(hasFacts).slice(0, SHOWN);
  if (cards.length === 0) return null;
  return (
    <section className="mt-12">
      <p className={eyebrow}>Details</p>
      <ul className="mt-5 flex flex-col gap-3">
        {cards.map((m) => (
          <li key={m.id} className="rounded-3xl border border-line bg-card p-6">
            <p className="text-xs text-faint">
              {dateLabel(m.received_at)} · {channel(m.source)}
            </p>
            {hasEvent(m) && (
              <div className="mt-2">
                <p className="text-[15px] font-semibold">{m.event_title}</p>
                <p className="text-[15px]">{whenLabel(m.event_start as string, m.event_end ?? null)}</p>
                {/* A meeting that has already happened has nothing left to add. */}
                {(m.event_start as string).slice(0, 10) >= today && (
                  <form method="post" action={demo ? undefined : `/api/events/${m.id}/ics`} className="mt-2">
                    <button type={demo ? "button" : "submit"} className="text-xs font-medium underline underline-offset-4">
                      {m.event_status === "added" ? "Add again" : "Add to calendar"}
                    </button>
                  </form>
                )}
              </div>
            )}
            {(m.details?.items.length ?? 0) > 0 && (
              <ul className="mt-2 flex flex-col gap-1">
                {m.details!.items.map((item, i) => (
                  <li key={i} className="flex justify-between gap-4 text-[15px]">
                    <span className="min-w-0">{item.label}</span>
                    <span className="flex-none font-semibold">{item.amount === null ? "" : money(item.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
            {m.details?.address && <p className="mt-2 text-[15px]">{m.details.address}</p>}
            {m.summary && (
              <details className="mt-3">
                <summary className="cursor-pointer text-xs font-medium text-muted hover:text-ink">Context</summary>
                <p className="mt-2 rounded-2xl rounded-tl-sm bg-accent-soft px-4 py-3 text-sm leading-relaxed text-muted">{m.summary}</p>
              </details>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
