# The Tapd In app (stored, switched off)

The public website is a company site (custom AI software for small businesses). The original Tapd In
product (Outlook email + texts briefing, sign-in, billing, admin) is still in this repository,
untouched, but **switched off**. Nothing about it is reachable until it is switched on.

## The switch

`TAPDIN_APP=on` (an environment variable). Anything else, or unset, means off.

- **Off (default):** `/login`, `/signup`, `/dashboard`, `/admin`, `/guide`, `/security` and the other app
  pages redirect to the homepage. The app's endpoints (`/api/ingest`, `/api/connect`, `/api/webhooks`,
  and the phone files `/TapdIn.shortcut`, `/tapdin-texts.py`) answer 404. The scheduled jobs
  (`/api/cron/inbox`) keep being called by Vercel but do nothing and return `{"disabled": true}`.
  No database work happens for the public pages.
- **On:** everything works as it did.

Turn it on (production):

    vercel env add TAPDIN_APP production      # type: on
    vercel deploy --prod --yes

Turn it off again: `vercel env rm TAPDIN_APP production --yes`, then deploy.
Locally, add `TAPDIN_APP=on` to `.env.local` and restart the dev server.

The switch lives in `src/lib/site.ts` and is enforced in `src/proxy.ts` and the cron route.

## What is NOT changed by the switch

- The database (Supabase) and everything in it: accounts, summaries, settings, history.
- Stored sign-ins to Outlook, text keys, the Stripe test setup, environment variables in Vercel.
- The code. A git tag, `tapd-in-app-v1`, marks the last commit before the site became a company site.

## While it is off

- Texts from the iPhone automation get 404s, nothing is saved, and no Monday email or urgent alert is sent.
  Turn the automation off on the phone to stop its banners.
- Outlook is not read. (The connection also currently needs reconnecting: sign in again from Settings
  once the app is back on.)
- The admin status page, alerts, and `tools/account-config.mts` settings tool are unavailable through
  the website. The tool still works from the command line against the database.

## Where things are

- Public site: `src/app/page.tsx` (home), `src/app/demo/page.tsx` (sample briefing, "our first product"),
  `src/components/site-chrome.tsx` (header, footer), `src/lib/site.ts` (name, contact email).
- Legal pages: `public/privacy.html`, `public/terms.html`. They still describe the Tapd In service and need
  rewriting for the company before client work starts.
- The app: `src/app/dashboard`, `src/app/admin`, `src/app/login`, `src/app/api`, `src/lib/inbox`,
  `src/lib/billing`, `supabase/migrations`.
- Reusable foundations for client builds (see the plan): sign-in with two-step, admin page, activity log,
  trials/billing, per-account settings, alerts. Start new client products from these.
