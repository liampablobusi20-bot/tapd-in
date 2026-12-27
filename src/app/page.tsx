import type { Metadata } from "next";
import { SHORTCUT_URL } from "@/lib/site";
import Link from "next/link";
import { redirect } from "next/navigation";
import { btnPrimary, btnSecondary, eyebrow } from "@/components/ui";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { appEnabled, SITE } from "@/lib/site";
import { HeroGlow, LiveBriefing, Marquee, Reveal, RotatingWord } from "@/components/motion";
import { TEAM, TEAM_READY } from "@/lib/team";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: `${SITE.name}: know who's waiting on you, before they call twice`,
  description:
    "Tapd In reads the texts and emails from the customers, staff and suppliers you choose, and tells small business owners who is waiting on them, who owes them, and what can't wait.",
};

const features = [
  {
    title: "Waiting on you",
    body: "Everyone who asked for a quote, a date or a go-ahead and hasn't heard back, longest wait first. They drop off when you answer.",
    good: "The customer who texted twice already",
  },
  {
    title: "Owed to you",
    body: "Promises people made to you: the supplier's corrected invoice, a vendor's paperwork, a customer's deposit. Late ones are flagged, with a nudge ready to send.",
    good: "Chasing paperwork and payment",
  },
  {
    title: "Your people, in one place",
    body: "Every customer, team member and supplier, with their texts and emails side by side. Open a name and see where things stand before you call.",
    good: "Calling back without scrolling through threads",
  },
  {
    title: "Only who you choose",
    body: "You build a contacts list of the people whose texts count as business. A text from anyone else, family and friends included, is thrown away the moment it arrives: unsaved and unread by the AI.",
    good: "Keeping personal texts personal",
  },
];

const steps = [
  {
    n: "01",
    title: "Build your list",
    body: "Add the customers, team and suppliers whose texts count. Paste a whole list from a spreadsheet in one go.",
  },
  {
    n: "02",
    title: "Set up your iPhone, once",
    body: SHORTCUT_URL
      ? "Add our shortcut, or follow the step-by-step guide. It takes about ten minutes, and you don't change your number."
      : "Follow the step-by-step guide. It takes about ten minutes, and you don't change your number.",
  },
  {
    n: "03",
    title: "Read it over coffee",
    body: "Your briefing is waiting in Tapd In, and the whole week arrives by email every Monday. Urgent things come first.",
  },
];

const principles = [
  { title: "Only the people you pick", body: "Texts come through only from the contacts you add. Anyone else's text is discarded the moment it arrives." },
  { title: "Summaries, not archives", body: "Once a message is summarized, its words are deleted. We keep the summary, who it was from, and key facts such as meeting times, amounts and addresses." },
  { title: "Read-only email", body: "Connecting Outlook lets Tapd In read your inbox. It can never send, delete or change anything." },
  { title: "Written by an AI, said plainly", body: "Summaries come from Claude, an AI model from Anthropic. You reply from your own phone and inbox, as you always have." },
];

const audiences = ["Contractors", "Landscapers", "Cleaning services", "Property managers", "Salons & studios", "Pool services", "Repair shops", "Photographers"];

const faqs = [
  {
    q: "Do I have to change my phone number?",
    a: "No. Your customers keep texting the number they already have. A one-time setup on your iPhone sends the texts from the people you chose to Tapd In.",
  },
  {
    q: "What do I need for it to work?",
    a: "For texts, an iPhone. Apple doesn't let apps read texts directly, so the setup uses a built-in iPhone feature called Shortcuts. For email, an Outlook or Microsoft 365 account. Gmail isn't supported yet, and Android phones aren't either. You can use email or texts alone.",
  },
  {
    q: "Can it see all my texts?",
    a: "No. Only texts from the people on your list are kept. Your phone sends us its texts, and one from anyone else is thrown away the moment it arrives: not saved, not read by the AI. If you'd rather your phone did the filtering, we can set that up with you.",
  },
  {
    q: "What if the AI gets something wrong?",
    a: "It can. It reads messages and writes a short summary, and it sometimes misses context. That's why every line names the person, and you reply from your own phone, not from us. Treat it as a very fast assistant, not the final word.",
  },
  {
    q: "What does it cost?",
    a: "We're onboarding a small group of small businesses right now and pricing is usage-based, so you only pay for what you use. Ask for access and we'll tell you exactly what to expect before you pay anything.",
  },
  {
    q: "Can you build something else for my business?",
    a: "Maybe. We're a small team that builds custom tools too. Book a free call and tell us what eats your week.",
  },
];

export default async function Home() {
  const app = appEnabled();
  if (app) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) redirect("/dashboard");
  }
  const primaryHref = app ? "/signup" : "/book";
  const primaryLabel = app ? "Request access" : "Book a free 20-minute call";

  return (
    <div className="min-h-svh">
      <SiteHeader />

      <main>
        <HeroGlow>
          <section className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-10 sm:px-10 sm:pb-28 sm:pt-16 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="rise">
              <p className={eyebrow}>
                For <RotatingWord words={["small businesses", "contractors", "landscapers", "cleaning crews", "property managers", "repair shops", "salons"]} /> that run on texts
              </p>
              <h1 className="mt-6 font-display text-[44px] leading-[1.02] tracking-tight sm:text-7xl lg:text-[80px]">
                Know who&apos;s waiting on you, <span className="hl">before they call twice.</span>
              </h1>
              <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
                Tapd In reads the texts and emails from the customers, staff and suppliers you choose, and puts one calm list in front of you: who&apos;s
                waiting, who owes you, and what can&apos;t wait. No new phone number, and nothing to send.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-3">
                <a href={primaryHref} className={`${btnPrimary} px-7 py-3.5 text-[15px]`}>
                  {primaryLabel}
                </a>
                <Link href="/demo" className={`${btnSecondary} px-7 py-3.5 text-[15px]`}>
                  See a sample briefing
                </Link>
              </div>
              <p className="mt-6 text-sm text-faint">iPhone for texts · Outlook for email · Pay for what you use</p>
            </div>

            <LiveBriefing />
          </section>
        </HeroGlow>

        <section id="what" className="border-y border-line bg-soft px-6 py-20 sm:px-10 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <p className={eyebrow}>What it does</p>
            <h2 className="mt-5 max-w-2xl font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">
              The texts you&apos;d forget by Friday, <span className="hl">in one list.</span>
            </h2>
            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {features.map((o, i) => (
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
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-6 py-20 sm:px-10 sm:py-28">
          <p className={eyebrow}>How it works</p>
          <div className="mt-10 grid gap-12 sm:grid-cols-3 lg:gap-14">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 120}>
                <p className="font-display text-5xl text-ink/25">{s.n}</p>
                <div className="mt-4 h-px w-full bg-line" />
                <h3 className="mt-5 text-lg font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
              </Reveal>
            ))}
          </div>
          {app && (
            <Reveal>
              <div className="mt-14 flex flex-col gap-6 rounded-3xl border border-line bg-card p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
                <div>
                  <h3 className="font-display text-2xl tracking-tight">Already have an account?</h3>
                  <p className="mt-2 max-w-lg leading-relaxed text-muted">
                    Get your iPhone set up with the step-by-step guide. It takes about ten minutes, once.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {SHORTCUT_URL && (
                    <a href={SHORTCUT_URL} className={btnPrimary}>
                      Add the shortcut
                    </a>
                  )}
                  <Link href="/guide#texts" className={SHORTCUT_URL ? btnSecondary : btnPrimary}>
                    Step-by-step guide
                  </Link>
                </div>
              </div>
            </Reveal>
          )}
        </section>

        <section className="border-y border-line bg-soft px-6 py-20 sm:px-10 sm:py-28">
          <Reveal>
            <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
              <div>
                <p className={eyebrow}>Your customers&apos; texts, handled carefully</p>
                <h2 className="mt-5 font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">
                  Built to read less, <span className="hl">not more.</span>
                </h2>
                <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
                  You&apos;re trusted with your customers&apos; names and phone numbers. So it only reads from the contacts you add, and it forgets the words
                  once it has the point.
                </p>
              </div>
              <ul className="flex flex-col gap-5">
                {principles.map((p) => (
                  <li key={p.title} className="flex gap-4 border-b border-line pb-5 last:border-0">
                    <span aria-hidden className="mt-2.5 h-1.5 w-1.5 flex-none rounded-full bg-accent" />
                    <span>
                      <span className="block text-[17px] font-semibold tracking-tight">{p.title}</span>
                      <span className="mt-1 block leading-relaxed text-muted">{p.body}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </section>

        {TEAM_READY && (
          <section id="team" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-20 sm:px-10 sm:py-28">
            <Reveal>
              <p className={eyebrow}>Meet the team</p>
              <h2 className="mt-5 max-w-2xl font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">
                The people you&apos;ll <span className="hl">actually talk to.</span>
              </h2>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
                We&apos;re a small team of students. If something breaks on your phone, you can reach us, and we&apos;ll sort it out fast.
              </p>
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
              If your day runs on texts from customers, staff and suppliers, and some of them slip through, this is for you.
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
                Stop losing customers to a text you missed.
              </h2>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-paper/75">
                {app
                  ? "Ask for access and we'll switch your briefing on. Prefer to talk first? Book a free 20-minute call."
                  : "A free 20-minute call. No pitch, and no obligation. You'll leave knowing what's possible and roughly what it would take."}
              </p>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={primaryHref}
                  className="inline-flex items-center justify-center rounded-full bg-paper px-8 py-3.5 text-[15px] font-medium text-ink transition-opacity hover:opacity-90"
                >
                  {app ? "Request access" : "Book a free call"}
                </a>
                {app && (
                  <a
                    href="/book"
                    className="inline-flex items-center justify-center rounded-full border border-paper/30 px-8 py-3.5 text-[15px] font-medium text-paper transition-colors hover:border-paper/60"
                  >
                    Book a free call
                  </a>
                )}
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
