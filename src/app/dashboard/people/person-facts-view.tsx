import { whenLabel } from "@/lib/inbox/events";
import { hasEvent } from "@/lib/inbox/chips";
import { billable, phoenixDay, type FactMessage } from "@/lib/inbox/person-facts";
import { InvoiceSheet, type SheetLine } from "./invoice-sheet";

const DEFAULT_DAYS = 30;

// The invoice sheet for one person, folded away until asked for. Used by the real page and by the sample preview.
export function InvoiceBlock({
  personKey,
  billTo,
  contact,
  messages,
  billedAt,
  nowMs,
  demo = false,
}: {
  personKey: string;
  billTo: string;
  contact: string | null;
  // Newest first.
  messages: FactMessage[];
  billedAt: string | null;
  nowMs: number;
  demo?: boolean;
}) {
  const stamp = (m: FactMessage) => ({ at: new Date(m.received_at).toISOString(), day: phoenixDay(m.received_at) });
  const lines: SheetLine[] = messages.flatMap((m) =>
    billable(m).map((item, i) => ({
      ...stamp(m),
      id: `${m.id}-${i}`,
      label: item.label,
      amount: item.amount,
      when: `${m.source === "sms" ? "Texted" : "Emailed"} ${new Date(m.received_at).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Phoenix" })}`,
      context: m.summary ?? "No summary.",
    }))
  );
  const jobs = messages.filter(hasEvent).map((m) => ({ ...stamp(m), value: whenLabel(m.event_start as string, m.event_end ?? null) }));
  const addresses = messages.filter((m) => m.details?.address).map((m) => ({ ...stamp(m), value: m.details!.address as string }));
  const billed = billedAt ? new Date(billedAt).toISOString() : null;
  const defaultFrom = billed ? phoenixDay(billed) : phoenixDay(new Date(nowMs - DEFAULT_DAYS * 86_400_000).toISOString());

  return (
    <details className="group mt-6 rounded-3xl border border-line bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-4 font-medium [&::-webkit-details-marker]:hidden">
        Get ready to invoice
        <span aria-hidden className="text-faint transition-transform group-open:rotate-90">
          ›
        </span>
      </summary>
      <div className="border-t border-line p-6">
        <InvoiceSheet
          // Starts over when the billed date changes.
          key={billed ?? "never"}
          personKey={personKey}
          billTo={billTo}
          contact={contact}
          lines={lines}
          jobs={jobs}
          addresses={addresses}
          billedAt={billed}
          defaultFrom={defaultFrom}
          demo={demo}
        />
      </div>
    </details>
  );
}
