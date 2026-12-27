"use client";

import { useState, useTransition } from "react";
import { restorePerson } from "@/lib/actions/people";
import { Spinner } from "@/components/pending-button";

// People taken off with the trash button, with a way back.
export function RemovedPeople({ people }: { people: { id: string; name: string }[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <ul className="divide-y divide-line">
        {people.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
            <span className="min-w-0 truncate">{p.name}</span>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setError(null);
                  const result = await restorePerson(p.id);
                  if (!result.ok) setError(result.error);
                })
              }
              className="inline-flex flex-none items-center gap-1.5 text-sm font-medium underline underline-offset-4 disabled:opacity-50"
            >
              {pending && <Spinner className="h-3 w-3" />}
              Allow again
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="mt-3 text-sm text-alert">{error}</p>}
    </>
  );
}
