// Cookie choice. Sign-in cookies are always on because the service cannot work without them. The one optional
// thing is error reporting from the browser, which is only started after someone accepts.
export type Consent = "all" | "essential";

const NAME = "tapdin_consent";
const YEAR = 60 * 60 * 24 * 365;

export function readConsent(): Consent | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${NAME}=`));
  const value = match?.split("=")[1];
  return value === "all" || value === "essential" ? value : null;
}

export function writeConsent(value: Consent) {
  document.cookie = `${NAME}=${value}; Max-Age=${YEAR}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
}

export const CONSENT_EVENT = "tapdin:cookie-settings";
