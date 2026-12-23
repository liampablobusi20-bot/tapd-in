"use client";

import { useEffect, useState } from "react";
import { CONSENT_EVENT, readConsent, writeConsent, type Consent } from "@/lib/consent";
import { startErrorReporting, stopErrorReporting } from "@/lib/sentry-client";

const button = "rounded-full px-5 py-2 text-sm font-medium transition-opacity hover:opacity-85";

// Asks once, remembers the answer for a year, and can be reopened from "Cookie settings" in the footer.
export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<Consent | null>(null);

  useEffect(() => {
    const saved = readConsent();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the cookie only exists in the browser
    setCurrent(saved);
    if (!saved) setOpen(true);
    const reopen = () => {
      setCurrent(readConsent());
      setOpen(true);
    };
    window.addEventListener(CONSENT_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_EVENT, reopen);
  }, []);

  if (!open) return null;

  const choose = (value: Consent) => {
    writeConsent(value);
    if (value === "all") startErrorReporting();
    else stopErrorReporting();
    setCurrent(value);
    setOpen(false);
  };

  return (
    <div role="dialog" aria-label="Cookie choices" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-2xl border border-line bg-card p-5 shadow-lg sm:inset-x-6 sm:bottom-6">
      <p className="text-sm font-semibold tracking-tight">Cookies</p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        We always use the cookies that keep you signed in and keep the site secure. We would also like to send error reports from your browser to
        help us fix problems. They contain technical details only, never what you wrote. You can say no and the site works the same.{" "}
        <a href="/cookies" className="text-ink underline underline-offset-4">
          Cookie policy
        </a>
        .
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => choose("all")} className={`${button} bg-ink text-paper`}>
          Accept
        </button>
        <button type="button" onClick={() => choose("essential")} className={`${button} border border-line text-ink`}>
          Decline
        </button>
        {current && (
          <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted hover:text-ink">
            Close
          </button>
        )}
      </div>
    </div>
  );
}

// A link for the footer that reopens the choice, so anyone can change their mind.
export function CookieSettingsLink({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(CONSENT_EVENT))} className={className}>
      Cookie settings
    </button>
  );
}
