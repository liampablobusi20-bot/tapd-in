import Link from "next/link";
import { personKey } from "@/lib/inbox/people";
import { formatPhone, isNumberLabel } from "@/lib/inbox/texts";
import { whenLabel } from "@/lib/inbox/events";
import { eyebrow } from "@/components/ui";
import { DismissEventButton } from "./inbox-forms";

export type EventMessage = {
  id: string;
  source: string;
  sender_name: string | null;
  sender_address: string | null;
  summary: string | null;
  event_title: string | null;
  event_start: string | null;
  event_end: string | null;
  event_status: string | null;
};

function senderLabel(m: EventMessage) {
  if (m.source === "sms" && m.sender_address && isNumberLabel(m.sender_name)) return formatPhone(m.sender_address);
  return m.sender_name || m.sender_address || "Someone";
}

// Meetings people mentioned in texts and email. Nothing goes on a calendar until the owner taps Add: the button
// hands their phone or computer a calendar file, and their own calendar app does the adding.
export function SuggestedEvents({ events }: { events: EventMessage[] }) {
  if (events.length === 0) return null;
  return (
    <section>
      <p className={eyebrow}>For your calendar</p>
      <ul className="mt-5 divide-y divide-line rounded-3xl border border-line bg-card p-7 sm:p-8">
        {events.map((m) => (
          <li key={m.id} className="py-5 first:pt-0 last:pb-0">
            <p className="text-[15px] font-semibold leading-snug">
              {m.event_title}
              {m.event_status === "added" && (
                <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 align-middle text-[11px] font-medium text-accent">Added</span>
              )}
            </p>
            <p className="mt-1 text-[15px] text-ink">{whenLabel(m.event_start ?? "", m.event_end)}</p>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
              From{" "}
              <Link href={`/dashboard/people/${encodeURIComponent(personKey(m.sender_name, m.sender_address))}`} className="hover:underline">
                {senderLabel(m)}
              </Link>
              {m.summary ? `: ${m.summary}` : "."}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-faint">
              <form method="post" action={`/api/events/${m.id}/ics`}>
                <button type="submit" className="font-medium text-ink transition-opacity hover:opacity-70">
                  {m.event_status === "added" ? "Add again" : "Add to calendar"}
                </button>
              </form>
              <DismissEventButton id={m.id} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-faint">Check the time before you add it. It&apos;s read automatically and can be wrong.</p>
    </section>
  );
}
