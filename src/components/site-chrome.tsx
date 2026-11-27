import Link from "next/link";
import { Wordmark, btnPrimary } from "@/components/ui";
import { SITE } from "@/lib/site";
import { StickyHeader } from "@/components/motion";
import { TEAM_READY } from "@/lib/team";

// The header and footer of the public website.
export function SiteHeader() {
  return (
    <StickyHeader>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5 sm:px-10">
        <Wordmark />
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/#what" className="hidden text-muted transition-colors hover:text-ink sm:inline">
            What we build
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
            Our first product
          </Link>
          <a href="/book" className={btnPrimary}>
            Book a free call
          </a>
        </nav>
      </header>
    </StickyHeader>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line px-6 py-8 sm:px-10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm text-muted">
        <span>
          &copy; {new Date().getFullYear()} {SITE.name}
        </span>
        <div className="flex flex-wrap gap-6">
          <a href={`mailto:${SITE.contactEmail}`} className="transition-colors hover:text-ink">
            {SITE.contactEmail}
          </a>
          <a href="/privacy" className="transition-colors hover:text-ink">
            Privacy Policy
          </a>
          <a href="/terms" className="transition-colors hover:text-ink">
            Terms of Service
          </a>
        </div>
      </div>
    </footer>
  );
}
