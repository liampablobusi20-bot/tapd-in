// What the public website is called, how to reach us, and whether the Tapd In app is switched on.

export const SITE = {
  name: "Tapd In",
  tagline: "Customer texts and email, sorted, for small businesses that run on texts.",
  // Change this one place (or set NEXT_PUBLIC_CONTACT_EMAIL) when there's a company address.
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "liamotapdin@gmail.com",
};

// Shown in the footer and on the privacy policy and terms.
export const CONTACTS = [
  { name: "Liam", role: "Founder", email: "liamotapdin@gmail.com" },
  { name: "Jacob", role: "Sales", email: "jacobutapdin@gmail.com" },
  { name: "Lincoln", role: "Finance", email: "lincolndtapdin@gmail.com" },
];

export const mailto = (subject: string) => `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(subject)}`;

// The Tapd In app (sign-in, dashboard, texts, Outlook, billing, admin, and the background jobs behind
// them) is switched OFF unless TAPDIN_APP is "on". Its code and data are untouched. The public site is a
// front end only until there are client products for people to sign in to. See docs/TAPDIN-APP.md.
export const appEnabled = () => process.env.TAPDIN_APP === "on";

const APP_PAGES = ["/dashboard", "/login", "/signup", "/forgot-password", "/reset-password", "/auth", "/admin", "/guide", "/security"];
// Everything the app serves to browsers, phones and other services, except the scheduled jobs, which
// check the switch themselves so they can answer quietly.
const APP_FILES = ["/tapdin-texts.py"];

const under = (pathname: string, prefixes: string[]) => prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export const isAppPage = (pathname: string) => under(pathname, APP_PAGES);
export const isAppEndpoint = (pathname: string) =>
  (pathname.startsWith("/api/") && !pathname.startsWith("/api/cron")) || APP_FILES.includes(pathname);

// The ready-made iPhone shortcut, shared as an iCloud link from the Shortcuts app (Share, then Copy iCloud Link).
// Leave it empty and no download button is shown anywhere. Only put a link here after it has been tried on a phone.
export const SHORTCUT_URL = "";
