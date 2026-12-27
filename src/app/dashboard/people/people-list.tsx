"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { field } from "@/components/ui";
import { Spinner } from "@/components/pending-button";
import { removePerson } from "@/lib/actions/people";

// fresh: messages since this person was last opened. preview: the tab for the newest one.
export type PersonRow = { key: string; name: string; meta: string; waiting: number; fresh: number; preview: string | null; urgent?: boolean };

const FIRST = 25;

function TrashIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

export function PeopleList({
  people,
  hrefBase = "/dashboard/people/",
  demo = false,
}: {
  people: PersonRow[];
  hrefBase?: string;
  // The sample preview only hides the row.
  demo?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const [asking, setAsking] = useState<string | null>(null);
  const [gone, setGone] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const matches = people.filter((p) => !gone.includes(p.key) && p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const shown = all || query ? matches : matches.slice(0, FIRST);

  const remove = (key: string) =>
    start(async () => {
      setError(null);
      try {
        const result = demo ? ({ ok: true } as const) : await removePerson(key);
        if (!result.ok) return setError(result.error);
        setGone((list) => [...list, key]);
        setAsking(null);
      } catch {
        setError("That didn't work. Try again.");
      }
    });

  return (
    <div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search people"
        aria-label="Search people"
        className={`${field} max-w-sm`}
      />
      <ul className="mt-6 divide-y divide-line rounded-3xl border border-line bg-card px-6 sm:px-8">
        {shown.map((p) =>
          asking === p.key ? (
            <li key={p.key} className="py-4">
              <p className="font-medium">Remove {p.name}?</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Their saved notes are deleted and new messages from them won&apos;t be summarized. The notes can&apos;t be brought back.
              </p>
              <div className="mt-3 flex items-center gap-4">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(p.key)}
                  className="inline-flex items-center gap-2 rounded-full bg-alert-soft px-4 py-2 text-sm font-medium text-alert disabled:opacity-50"
                >
                  {pending && <Spinner className="h-3.5 w-3.5" />}
                  Remove
                </button>
                <button type="button" disabled={pending} onClick={() => setAsking(null)} className="text-sm text-muted hover:text-ink">
                  Cancel
                </button>
              </div>
              {error && <p className="mt-2 text-sm text-alert">{error}</p>}
            </li>
          ) : (
            <li key={p.key}>
              {/* Sliding the row left brings the trash button into view. */}
              <div className="group flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <Link href={`${hrefBase}${encodeURIComponent(p.key)}`} className="flex w-full flex-none snap-start items-center gap-4 py-4">
                  <span className="relative flex h-10 w-10 flex-none items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
                    {p.name.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase() || "#"}
                    {p.fresh > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-alert px-1 text-[11px] font-semibold text-paper">
                        {p.fresh > 9 ? "9+" : p.fresh}
                        <span className="sr-only"> new</span>
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-medium">{p.name}</span>
                      <span className="flex-none text-xs text-faint">{p.meta}</span>
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                      {p.preview && (
                        <span
                          className={`line-clamp-2 min-w-0 rounded-2xl px-3 py-1 text-sm font-medium leading-snug ${
                            p.urgent ? "bg-alert-soft text-alert" : p.fresh > 0 ? "bg-accent text-paper" : "bg-accent-soft text-ink"
                          }`}
                        >
                          {p.preview}
                        </span>
                      )}
                      {p.waiting > 0 && (
                        <span className="ml-auto flex-none text-xs font-medium text-accent">{p.waiting > 1 ? `${p.waiting} waiting` : "Waiting on you"}</span>
                      )}
                    </span>
                  </span>
                </Link>
                {/* With a mouse there is nothing to slide with, so it also shows on pointing at the row. */}
                <div className="flex flex-none snap-end items-center pl-3 [@media(hover:hover)]:w-0 [@media(hover:hover)]:overflow-hidden [@media(hover:hover)]:pl-0 [@media(hover:hover)]:group-hover:w-auto [@media(hover:hover)]:group-hover:pl-3 [@media(hover:hover)]:focus-within:w-auto [@media(hover:hover)]:focus-within:pl-3">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setAsking(p.key);
                    }}
                    aria-label={`Remove ${p.name}`}
                    className="flex h-12 w-14 items-center justify-center rounded-2xl bg-alert-soft text-alert"
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            </li>
          )
        )}
        {shown.length === 0 && <li className="py-6 text-sm text-muted">{query ? "No one matches that." : "No one here now."}</li>}
      </ul>
      {!all && !query && matches.length > FIRST && (
        <button type="button" onClick={() => setAll(true)} className="mt-4 text-sm font-medium text-muted hover:text-ink">
          Show all {matches.length}
        </button>
      )}
    </div>
  );
}
