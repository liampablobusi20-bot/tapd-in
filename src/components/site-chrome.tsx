import Link from "next/link";
import { CookieSettingsLink } from "@/components/cookie-banner";
import { Wordmark, btnPrimary } from "@/components/ui";
import { CONTACTS, SITE, appEnabled } from "@/lib/site";
import { StickyHeader } from "@/components/motion";
import { TEAM_READY } from "@/lib/team";

// The header and footer of the public website.
export function SiteHeader() {
  const app = appEnabled();
  return (
    <StickyHeader>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5 sm:px-10">
        <Wordmark />
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/#what" className="hidden text-muted transition-colors hover:text-ink sm:inline">
            What it does
          </Link>
          <Link href="/#how" className="hidden text-muted transition-colors hover:text-ink sm:inline">
            How it works
          </Link>
          {TEAM_READY && (
            <Link href="/#team" className="hidden text-muted transition-colors hover:text-ink sm:inline">
              Team
            </Link>
          )}
          <Link href="/demo" className="hidden text-muted transition-colors hover:text-ink sm:inline">
            Sample briefing
          </Link>
          {app && (
            <Link href="/login" className="text-muted transition-colors hover:text-ink">
              Log in
            </Link>
          )}
          {app ? (
            <a href="/signup" className={btnPrimary}>
              Request access
            </a>
          ) : (
            <a href="/book" className={btnPrimary}>
              Book a free call
            </a>
          )}
        </nav>
      </header>
    </StickyHeader>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line px-6 py-10 sm:px-10">
      <div className="mx-auto grid max-w-6xl gap-8 text-sm text-muted sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-faint">Contact us</p>
          <ul className="mt-3 grid gap-1.5">
            {CONTACTS.map((c) => (
              <li key={c.email}>
                <span className="text-ink">{c.name}</span>
                <span className="text-faint"> · {c.role} · </span>
                <a href={`mailto:${c.email}`} className="break-all transition-colors hover:text-ink">
                  {c.email}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          {appEnabled() && (
            <a href="/guide" className="transition-colors hover:text-ink">
              Setup guide
            </a>
          )}
          <a href="/settings" className="transition-colors hover:text-ink">
            Settings
          </a>
          <a href="/security" className="transition-colors hover:text-ink">
            Security
          </a>
          <a href="/privacy" className="transition-colors hover:text-ink">
            Privacy Policy
          </a>
          <a href="/terms" className="transition-colors hover:text-ink">
            Terms of Service
          </a>
          <a href="/cookies" className="transition-colors hover:text-ink">
            Cookie Policy
          </a>
          <CookieSettingsLink className="transition-colors hover:text-ink" />
          <span>
            &copy; {new Date().getFullYear()} {SITE.name}
          </span>
        </div>
      </div>
    </footer>
  );
}
