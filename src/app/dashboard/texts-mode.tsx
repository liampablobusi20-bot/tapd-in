"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setTextsMode } from "@/lib/actions/texts";
import { Spinner } from "@/components/pending-button";
import { btnPrimary } from "@/components/ui";

const option = "flex-1 rounded-2xl border p-5 text-left transition-colors";
const CONTACT = "mailto:liamotapdin@gmail.com?subject=Set%20up%20private%20mode%20for%20my%20texts";

// How texts are checked. Easy mode is the standard: the phone sends the text notifications it gets and Tapd In
// keeps only the ones from people on the list. Filtering on the phone ("private mode") is set up with us,
// because switching it back alone would leave a phone that sends every text to an account that trusts it.
export function TextsModeCard({ mode }: { mode: "private" | "easy" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const turnOn = () =>
    start(async () => {
      setError(null);
      const result = await setTextsMode("easy", agreed);
      if (result.ok) {
        setAgreed(false);
        router.refresh();
      } else setError(result.error);
    });

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className={`${option} ${mode === "easy" ? "border-accent bg-accent-soft" : "border-line"}`}>
          <p className="font-medium">
            Checked in Tapd In <span className="text-xs font-normal text-faint">(standard)</span>
            {mode === "easy" && <span className="ml-2 text-xs font-normal text-accent">Current</span>}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Your iPhone sends the text notifications it gets, and Tapd In immediately discards any that aren&apos;t from someone on your list. Add someone in
            Tapd In and it works straight away, with nothing to change on your phone.
          </p>
        </div>
        <div className={`${option} ${mode === "private" ? "border-accent bg-accent-soft" : "border-line"}`}>
          <p className="font-medium">
            Checked on your phone {mode === "private" && <span className="ml-2 text-xs font-normal text-accent">Current</span>}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Your iPhone only sends texts from the people you pick, so everyone else&apos;s never leave your phone. It takes more setup, and adding a person later
            means editing the automation on the phone. We set this up with you.{" "}
            <a href={CONTACT} className="font-medium text-ink underline underline-offset-4">
              Ask us about it
            </a>
            .
          </p>
        </div>
      </div>

      {mode === "easy" && (
        <div className="mt-5 rounded-2xl bg-card px-1 text-sm leading-relaxed text-muted">
          <p className="font-medium text-ink">What happens to a text from someone not on your list</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>It reaches our server and is discarded the moment it arrives. It is not saved, not summarized, and not sent to the AI.</li>
            <li>We don&apos;t keep who sent it. (Unless you turn on &quot;Offer new numbers&quot; below, which keeps only a number, never the message.)</li>
            <li>For people on your list, the text is held only until it&apos;s summarized, usually a minute or two, then deleted. We keep the short summary.</li>
            <li>Your iPhone may show a small Shortcuts banner for texts, including personal ones. It can&apos;t always be hidden.</li>
          </ul>
        </div>
      )}

      {mode === "private" && (
        <div className="mt-5 rounded-2xl border border-line p-5">
          <p className="text-sm leading-relaxed text-muted">
            To set up texts yourself, turn on the standard way. Your iPhone sends every text notification it gets to Tapd In, <strong className="font-medium text-ink">including
            personal ones</strong>. Tapd In checks each one against your list and immediately discards any that aren&apos;t from someone on it: not saved, not summarized,
            not sent to the AI. Texts from people on your list are held only until they&apos;re summarized, then deleted, and we keep a short summary. A small Shortcuts banner may
            appear for texts.
          </p>
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-line accent-[var(--color-accent)]" />
            <span>I understand Tapd In will receive all of my text notifications, including personal ones, and will keep only those from people on my list.</span>
          </label>
          {error && <p className="mt-3 text-sm text-alert">{error}</p>}
          <div className="mt-4">
            <button type="button" disabled={pending || !agreed} onClick={turnOn} className={`${btnPrimary} inline-flex items-center gap-2 disabled:opacity-50`}>
              {pending && <Spinner className="h-3.5 w-3.5" />}
              Use the standard way
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
