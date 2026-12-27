"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { askTapdIn, type AskResult } from "@/lib/actions/assistant";
import { money } from "@/lib/inbox/details";
import { sheetBlanks, sheetCsv, sheetText, sheetTotal, type Sheet } from "@/lib/inbox/sheet";
import { Spinner } from "@/components/pending-button";
import { btnPrimary, btnSecondary, field } from "@/components/ui";

const EVERYONE = ["Brief me on today's meetings", "Make an expense sheet from the quotes", "Who is waiting on me?"];
const ONE = ["Brief me", "Make an expense sheet", "What's still open?"];

function SheetCard({ sheet }: { sheet: Sheet }) {
  const [copied, setCopied] = useState(false);
  const download = () => {
    // The mark at the start lets Excel read accented names properly.
    const url = URL.createObjectURL(new Blob(["\uFEFF", sheetCsv(sheet)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sheet.title.replace(/[^\w ]/g, "").trim() || "tapd-in"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="mt-4 rounded-2xl border border-line bg-paper p-4">
      <p className="font-semibold">{sheet.title}</p>
      <ul className="mt-2 divide-y divide-line">
        {sheet.rows.map((r, i) => (
          <li key={i} className="flex justify-between gap-4 py-2 text-[15px]">
            <span className="min-w-0">
              {r.label}
              <span className="block text-xs text-faint">
                {r.person} · {r.date}
              </span>
            </span>
            <span className="flex-none font-medium">{r.amount === null ? "______" : money(r.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between gap-4 border-t border-line pt-3 font-semibold">
        <span>Total{sheetBlanks(sheet) ? " (blanks not included)" : ""}</span>
        <span>{money(sheetTotal(sheet))}</span>
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={download} className={btnSecondary}>
          Download spreadsheet
        </button>
        <button
          type="button"
          onClick={() =>
            void navigator.clipboard.writeText(sheetText(sheet)).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            })
          }
          className={btnSecondary}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

// One box to ask about everyone, or about one person on their page.
export function Ask({
  personKey,
  personName,
  ask = askTapdIn,
  hrefBase = "/dashboard/people/",
}: {
  personKey?: string;
  personName?: string;
  // The sample preview passes its own, which answers from made-up notes.
  ask?: typeof askTapdIn;
  hrefBase?: string;
}) {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AskResult | null>(null);
  const [pending, start] = useTransition();

  const send = (text: string) => {
    if (!text.trim() || pending) return;
    setQuestion(text);
    start(async () => {
      setResult(null);
      try {
        const answer = await ask(text, personKey);
        setResult(answer);
        if (answer.ok && answer.go && answer.open && answer.open.key !== personKey) router.push(`${hrefBase}${encodeURIComponent(answer.open.key)}`);
      } catch {
        setResult({ ok: false, error: "That didn't work. Try again." });
      }
    });
  };

  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(question);
        }}
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={500}
          placeholder={personName ? `Ask about ${personName}` : "Ask Tapd In anything"}
          aria-label={personName ? `Ask about ${personName}` : "Ask Tapd In"}
          className={`${field} min-w-0 flex-1`}
        />
        <button type="submit" disabled={pending || !question.trim()} className={`${btnPrimary} inline-flex flex-none items-center gap-2 disabled:opacity-50`}>
          {pending && <Spinner className="h-3.5 w-3.5" />}
          Ask
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {(personKey ? ONE : EVERYONE).map((example) => (
          <button
            key={example}
            type="button"
            disabled={pending}
            onClick={() => send(example)}
            className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:text-ink disabled:opacity-50"
          >
            {example}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {result && !result.ok && <p className="mt-3 text-sm text-alert">{result.error}</p>}
        {result?.ok && (
          <div className="mt-4 rounded-3xl border border-accent/25 bg-card p-5">
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{result.answer}</p>
            {result.sheet && <SheetCard sheet={result.sheet} />}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
              {result.open && result.open.key !== personKey && (
                <Link href={`${hrefBase}${encodeURIComponent(result.open.key)}`} className="font-medium underline underline-offset-4">
                  Open {result.open.name}
                </Link>
              )}
              <button type="button" onClick={() => setResult(null)} className="text-faint hover:text-ink">
                Close
              </button>
              <span className="text-faint">Made by AI from your short notes. Check it before you rely on it.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
