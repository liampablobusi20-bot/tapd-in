"use client";

import { useState, useTransition } from "react";
import { markPersonBilled } from "@/lib/actions/people";
import { buildOutline, money, parseMoney, total } from "@/lib/inbox/details";
import { btnPrimary, btnSecondary, eyebrow, field } from "@/components/ui";

export type SheetLine = { id: string; label: string; amount: number | null; at: string; day: string; when: string; context: string };
export type SheetFact = { value: string; at: string; day: string };

type Props = {
  personKey: string;
  billTo: string;
  contact: string | null;
  lines: SheetLine[];
  jobs: SheetFact[];
  addresses: SheetFact[];
  billedAt: string | null;
  defaultFrom: string;
  demo?: boolean;
};

const box = `${field} !w-28 text-right`;

// Everything needed to write up an invoice, from what this person texted or emailed. It isn't an invoice and
// nothing is sent: the owner ticks what counts, fills the blanks, and copies it into whatever they bill with.
export function InvoiceSheet({ personKey, billTo, contact, lines, jobs, addresses, billedAt, defaultFrom, demo = false }: Props) {
  const [from, setFrom] = useState(defaultFrom);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [labor, setLabor] = useState("");
  const [due, setDue] = useState("");
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  // Until the date is changed, "since I last billed" means since that exact moment, not just that day.
  const inRange = (x: { at: string; day: string }) => (billedAt && from === defaultFrom ? x.at > billedAt : x.day >= from);
  const shown = lines.filter(inRange);
  const job = jobs.find(inRange)?.value ?? null;
  const address = addresses.find(inRange)?.value ?? null;

  const amountOf = (l: SheetLine) => (l.id in typed ? parseMoney(typed[l.id]) : l.amount);
  const chosen = shown.filter((l) => ticked[l.id]).map((l) => ({ label: l.label, amount: amountOf(l) }));
  const laborValue = parseMoney(labor);
  const outline = buildOutline({ billTo, contact, jobDate: job, address, lines: chosen, labor: laborValue, due });
  const sum = total([...chosen.map((l) => l.amount), laborValue]);
  const badInput = (value: string) => value.trim() !== "" && parseMoney(value) === null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(outline);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
    }
  };

  const billed = () =>
    start(async () => {
      setFailed(false);
      if (demo) return;
      const result = await markPersonBilled(personKey);
      if (!result.ok) setFailed(true);
    });

  return (
    <section className="mt-12">
      <p className={eyebrow}>Get ready to invoice</p>
      <div className="mt-5 rounded-3xl border border-line bg-card p-6 sm:p-8">
        <label className="flex flex-wrap items-center gap-3 text-sm text-muted">
          Showing since
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value || defaultFrom)} className={`${field} !w-auto`} />
          {billedAt && from === defaultFrom && <span className="text-faint">(when you last billed)</span>}
        </label>

        {shown.length === 0 ? (
          <p className="mt-6 text-sm text-muted">No items or amounts mentioned since then. Pick an earlier date to look back.</p>
        ) : (
          <>
            <p className="mt-6 text-sm text-muted">Tick what belongs on this bill. A number in a text isn&apos;t always a price, so check the context.</p>
            <ul className="mt-3 divide-y divide-line">
              {shown.map((l) => (
                <li key={l.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(ticked[l.id])}
                      onChange={(e) => setTicked({ ...ticked, [l.id]: e.target.checked })}
                      aria-label={`Include ${l.label}`}
                      className="h-4 w-4 flex-none accent-[var(--color-accent)]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px]">{l.label}</p>
                      <p className="text-xs text-faint">{l.when}</p>
                    </div>
                    <input
                      inputMode="decimal"
                      value={l.id in typed ? typed[l.id] : l.amount === null ? "" : money(l.amount)}
                      onChange={(e) => setTyped({ ...typed, [l.id]: e.target.value })}
                      placeholder="amount"
                      aria-label={`Amount for ${l.label}`}
                      className={box}
                    />
                  </div>
                  {l.id in typed && badInput(typed[l.id]) && <p className="mt-1 text-right text-xs text-alert">Numbers only, like 100 or 99.50</p>}
                  <details className="mt-1 pl-7">
                    <summary className="cursor-pointer text-xs font-medium text-muted hover:text-ink">Context</summary>
                    <p className="mt-2 rounded-2xl rounded-tl-sm bg-accent-soft px-4 py-3 text-sm leading-relaxed text-muted">{l.context}</p>
                  </details>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-6 flex flex-wrap gap-4">
          <label className="flex items-center gap-3 text-sm text-muted">
            Labor
            <input inputMode="decimal" value={labor} onChange={(e) => setLabor(e.target.value)} placeholder="your price" className={box} />
          </label>
          <label className="flex items-center gap-3 text-sm text-muted">
            Due
            <input value={due} onChange={(e) => setDue(e.target.value)} placeholder="e.g. Jan 15" maxLength={40} className={`${field} !w-36`} />
          </label>
        </div>
        {badInput(labor) && <p className="mt-1 text-xs text-alert">Labor needs to be a number, like 250.</p>}

        <p className="mt-6 text-sm font-semibold">Ticked total: {money(sum)}</p>
        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-2xl border border-line bg-paper p-4 text-sm leading-relaxed">{outline}</pre>
        <p className="mt-2 text-xs text-faint">Your own replies don&apos;t reach Tapd In, so a price you quoted may need typing in.</p>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="button" onClick={copy} className={btnPrimary}>
            {copied ? "Copied" : "Copy all"}
          </button>
          <button type="button" disabled={pending} onClick={billed} className={`${btnSecondary} disabled:opacity-50`}>
            Mark as billed
          </button>
          <span className="text-xs text-faint">&quot;Billed&quot; starts the next sheet fresh.</span>
        </div>
        {failed && <p className="mt-3 text-sm text-alert">That didn&apos;t work. You can select the text above and copy it by hand.</p>}
      </div>
    </section>
  );
}
