import * as Sentry from "@sentry/nextjs";
import { readConsent } from "@/lib/consent";
import { startErrorReporting } from "@/lib/sentry-client";

// Nothing is sent from the browser unless the visitor accepted. See components/cookie-banner.tsx.
if (readConsent() === "all") startErrorReporting();

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
