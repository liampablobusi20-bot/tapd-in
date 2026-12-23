import * as Sentry from "@sentry/nextjs";
import { scrubBreadcrumb, scrubEvent } from "@/lib/sentry-scrub";

let started = false;

// Browser error reporting. Only called after someone has accepted. Errors are reported without what people
// wrote, who they are, or any keys.
export function startErrorReporting() {
  if (started || !process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  started = true;
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    sendDefaultPii: false,
    tracesSampleRate: 0.1,
    beforeSend: scrubEvent,
    beforeSendTransaction: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  });
}

export function stopErrorReporting() {
  if (!started) return;
  started = false;
  void Sentry.close();
}
