import type { Metadata } from "next";
import Link from "next/link";
import { btnPrimary, btnSecondary, eyebrow } from "@/components/ui";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SITE } from "@/lib/site";
import { LiveBriefing, Marquee, Reveal } from "@/components/motion";
import { TEAM, TEAM_READY } from "@/lib/team";

export const metadata: Metadata = {
  title: `${SITE.name}: custom AI software for small businesses`,
  description:
    "We build simple, affordable dashboards, automations and customer portals with AI built in, so your team always knows what needs doing. You only pay for what you use, and it's built in weeks.",
};

const offers = [
  {
    title: "AI inbox briefing",
    body: "Every morning, one calm summary of the email and texts that matter: who's waiting on you, who owes you, and what's urgent.",
    good: "Owners who live in their inbox",
  },
  {
    title: "Team dashboard",
    body: "One screen showing every job, task and follow-up, with AI summaries pulled from your email, forms and spreadsheets.",
    good: 'Teams that keep asking "who\'s doing what?"',
  },
  {
    title: "Customer portal",
    body: "Your customers log in to see the status of their job and their documents. AI drafts answers to the usual questions for your staff to approve.",
    good: 'Businesses fielding "any update?" calls',
  },
  {
    title: "Automation",
    body: "One repeat task done for you, start to finish. An enquiry arrives, AI sorts it, the right person gets it, and a reminder goes out.",
    good: "Anything you do the same way every week",
  },
];

const steps = [
  { n: "01", title: "A free 20-minute call", body: "Tell us what slows your business down. No pitch and no jargon." },
  { n: "02", title: "A clear plan in writing", body: "A one-page plan with exactly what's included, how pricing works, and how long it takes." },
  { n: "03", title: "Built in weeks", body: "You see it working as we go, and your team tries it before it's finished." },
  { n: "04", title: "Pay for what you use", body: "Usage-based pricing covers hosting, AI and fixes, so you never pay for software sitting idle." },
];

const foundations = [
  "Secure sign-in, with optional two-step verification",
  "A history of who did what, in plain words",
  "Each customer's information kept separate from everyone else's",
  "Monitoring that tells us when something breaks, before you notice",
  "Your data deleted when you ask",
];

const audiences = ["Contractors and trades", "Property managers", "Small offices and clinics", "Service businesses with a team"];

const faqs = [
  {
    q: "Do I need to understand AI?",
    a: "No. You'll never see the word in the software, only the result: things sorted, summarized and put in front of the right person. We explain what it's doing in plain language, and you stay in charge of every decision.",
  },
  {
    q: "What if the AI gets something wrong?",
    a: "It can, so we build every tool with a person approving anything important. AI does the sorting and the first draft. Your team does the deciding.",
  },
  {
    q: "Is my business information safe?",
    a: "We keep each customer's information separate, use secure sign-in, and put in writing how we handle your data before we start. If you want it deleted, we delete it.",
  },
  {
    q: "How long does a project take?",
    a: "Most small builds take a few weeks once we've agreed what's included. We'll give you a realistic timeline before you commit.",
  },
  {
    q: "How much does it cost?",
    a: "Pricing is usage-based, so you only pay for what you actually use. After a free call you get a one-page plan showing how pricing works and roughly what to expect each month. If the plan changes, we agree the change first.",
  },
];

export default function Home() {
  return (
    <div className="min-h-svh">
      <SiteHeader />

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-10 sm:px-10 sm:pb-28 sm:pt-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rise">
            <p className={eyebrow}>Custom software for small businesses</p>
            <h1 className="mt-6 font-display text-[44px] leading-[1.02] tracking-tight sm:text-7xl lg:text-[80px]">
              Work like you&apos;re in the future&hellip; <span className="italic">because you are.</span>
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
              We build simple, affordable dashboards, automations and customer portals with AI built in, so everyone knows what needs doing and
              nothing slips. No jargon and no giant invoice.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <a href="/book" className={`${btnPrimary} px-7 py-3.5 text-[15px]`}>
                Book a free 20-minute call
              </a>
              <Link href="/demo" className={`${btnSecondary} px-7 py-3.5 text-[15px]`}>
                See something we built
              </Link>
            </div>
            <p className="mt-6 text-sm text-faint">Pay for what you use · Built in weeks</p>
          </div>

          <LiveBriefing />
        </section>

        <section id="what" className="border-y border-line bg-soft px-6 py-20 sm:px-10 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <p className={eyebrow}>What we build</p>
            <h2 className="mt-5 max-w-2xl font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">
              Four simple tools, each with AI doing the tedious part.
            </h2>
            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {offers.map((o, i) => (
                <Reveal key={o.title} delay={i * 90}>
                  <div className="group h-full rounded-3xl border border-line bg-card p-7 transition-all duration-500 hover:-translate-y-1 hover:border-ink hover:bg-ink hover:text-paper sm:p-8">
                    <h3 className="font-display text-2xl tracking-tight">{o.title}</h3>
                    <p className="mt-3 leading-relaxed text-muted transition-colors duration-500 group-hover:text-paper/75">{o.body}</p>
                    <p className="mt-5 border-t border-line pt-4 text-sm text-faint transition-colors duration-500 group-hover:border-paper/20 group-hover:text-paper/55">
                      Good for: {o.good}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
            <p className="mt-8 max-w-2xl text-muted">
              Not sure which fits? Tell us what eats your week and we&apos;ll point you to the simplest thing that fixes it.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-20 sm:px-10 sm:py-28">
          <Reveal>
            <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
              <div>
                <p className={eyebrow}>AI, in plain English</p>
                <h2 className="mt-5 font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">
                  It does the sorting. Your people do the deciding.
                </h2>
              </div>
              <div className="flex flex-col gap-7 text-lg leading-relaxed text-muted">
                <p>
                  Think of it as a very fast assistant that reads everything that comes in, works out what matters, and puts it in front of the right
                  person. It never replaces a person&apos;s judgment.
                </p>
                <p>
                  It does make mistakes, so we always build in a person approving anything important. You get the speed without handing over the
                  steering wheel.
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        <section id="how" className="border-y border-line bg-soft px-6 py-20 sm:px-10 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <p className={eyebrow}>How it works</p>
            <div className="mt-10 grid gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
              {steps.map((s, i) => (
                <Reveal key={s.n} delay={i * 120}>
                  <p className="font-display text-5xl italic text-ink/25">{s.n}</p>
                  <div className="mt-4 h-px w-full bg-line" />
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-20 sm:px-10 sm:py-28">
          <Reveal>
            <div className="grid items-center gap-12 rounded-3xl border border-line bg-card p-8 sm:p-12 lg:grid-cols-[1fr_auto] lg:gap-16">
              <div>
                <p className={eyebrow}>Our first product</p>
                <h2 className="mt-5 font-display text-3xl leading-[1.05] tracking-tight sm:text-4xl">
                  Tapd In: your inbox and texts, as one calm briefing.
                </h2>
                <p className="mt-5 max-w-2xl leading-relaxed text-muted">
                  We built it to prove the idea. It reads email and chosen texts, sorts them by topic, and tells you who is waiting on you, who owes
                  you, and what&apos;s urgent. Take a look at a sample with made-up messages.
                </p>
              </div>
              <Link href="/demo" className={`${btnPrimary} px-7 py-3.5 text-[15px]`}>
                See the sample
              </Link>
            </div>
          </Reveal>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-20 sm:px-10 sm:pb-28">
          <Reveal>
            <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
              <div>
                <p className={eyebrow}>Why a small team</p>
                <h2 className="mt-5 font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">Small team, solid foundations.</h2>
                <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
                  Every build starts from the same tested base, so you get the careful basics without paying for them to be reinvented.
                </p>
              </div>
              <ul className="flex flex-col gap-4 text-[17px] leading-relaxed">
                {foundations.map((f) => (
                  <li key={f} className="flex gap-4 border-b border-line pb-4 last:border-0">
                    <span aria-hidden className="mt-2.5 h-1.5 w-1.5 flex-none rounded-full bg-ink" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </section>

        {TEAM_READY && (
          <section id="team" className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-20 sm:px-10 sm:pb-28">
            <Reveal>
              <p className={eyebrow}>Meet the team</p>
              <h2 className="mt-5 max-w-2xl font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">
                The people you&apos;ll <span className="italic">actually talk to.</span>
              </h2>
            </Reveal>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {TEAM.map((m, i) => (
                <Reveal key={m.title} delay={i * 110}>
                  <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-card">
                    <div className="flex h-24 items-start justify-end bg-ink px-7 pt-5 text-paper">
                      <span className="font-display text-xl tracking-tight">Tapd In</span>
                    </div>
                    <div className="-mt-14 px-7">
                      <div className="h-28 w-28 overflow-hidden rounded-full border-[5px] border-card bg-accent-soft">
                        {m.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.photo} alt={`${m.name}, ${m.title}`} className="h-full w-full object-cover" />
                        ) : (
                          <span aria-hidden className="flex h-full w-full items-center justify-center font-display text-5xl">
                            {m.name.charAt(0)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col px-7 pb-7 pt-4">
                      <h3 className="font-display text-3xl tracking-tight">{m.name}</h3>
                      <p className="mt-1 text-sm font-medium text-muted">{m.title}</p>
                      <p className="mt-5 border-t border-line pt-5 leading-relaxed text-muted">{m.about}</p>
                      <ul className="mt-auto flex flex-wrap gap-2 pt-6" aria-label={`${m.name}'s role`}>
                        {m.roles.map((r) => (
                          <li key={r} className="rounded-full border border-ink px-3 py-1 text-[13px] font-medium">
                            {r}
                          </li>
                        ))}
                      </ul>
                      <a
                        href={`mailto:${m.email}`}
                        className="mt-5 break-all border-t border-line pt-4 text-sm text-muted transition-colors hover:text-ink"
                      >
                        {m.email}
                      </a>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        <section className="border-y border-line bg-soft px-6 py-20 sm:px-10 sm:py-24">
          <div className="mx-auto max-w-6xl">
            <p className={eyebrow}>Who it&apos;s for</p>
          </div>
          <div className="-mx-6 mt-10 sm:-mx-10">
            <Marquee items={audiences} />
          </div>
          <div className="mx-auto max-w-6xl">
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-muted">
              If you run a business with a team and a pile of email and texts, we should talk.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-6 py-20 sm:py-28">
          <p className={eyebrow}>Questions</p>
          <Reveal>
            <div className="mt-8 divide-y divide-line border-y border-line">
              {faqs.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium tracking-tight">
                    {f.q}
                    <span aria-hidden className="text-2xl font-light text-faint transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-28 sm:px-10 sm:pb-36">
          <Reveal>
            <div className="rounded-3xl bg-ink px-8 py-14 text-center text-paper sm:px-14 sm:py-20">
              <h2 className="mx-auto max-w-2xl font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
                Tell us what slows your business down.
              </h2>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-paper/75">
                A free 20-minute call. No pitch, and no obligation. You&apos;ll leave knowing what&apos;s possible and roughly what it would take.
              </p>
              <div className="mt-10">
                <a
                  href="/book"
                  className="inline-flex items-center justify-center rounded-full bg-paper px-8 py-3.5 text-[15px] font-medium text-ink transition-opacity hover:opacity-90"
                >
                  Book a free call
                </a>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
