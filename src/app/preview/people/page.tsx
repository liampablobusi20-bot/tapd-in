import Link from "next/link";
import { notFound } from "next/navigation";
import { eyebrow } from "@/components/ui";
import { badgeFor, phoenixDay, type FactMessage } from "@/lib/inbox/person-facts";
import { PeopleList } from "@/app/dashboard/people/people-list";
import { InvoiceBlock } from "@/app/dashboard/people/person-facts-view";
import { MessageLine } from "@/app/dashboard/people/message-line";
import { Ask } from "@/app/dashboard/people/ask";
import { sample } from "./sample";
import { sampleAsk } from "./sample-ask";

// A look at the People screens with made-up data, for checking the design on this computer only.
// It does not exist on the live site.
export const metadata = { title: "Sample preview", robots: { index: false } };

const clock = () => Date.now();
const HREF = "/preview/people?person=";

export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ person?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { person: key } = await searchParams;
  const now = clock();
  const people = sample(now);
  const person = key ? people[key] : undefined;
  const today = phoenixDay(new Date(now).toISOString());

  const lines = (title: string, messages: FactMessage[], accent = false) =>
    messages.length > 0 && (
      <section className="mt-8">
        <p className={`${eyebrow} ${accent ? "text-accent" : ""}`}>{title}</p>
        <ul className={`mt-3 divide-y divide-line rounded-3xl border bg-card px-5 sm:px-6 ${accent ? "border-accent/25" : "border-line"}`}>
          {messages.map((m) => (
            <MessageLine key={m.id} m={m} today={today} demo side={accent ? "Today" : undefined} tone={accent ? "accent" : "plain"} />
          ))}
        </ul>
      </section>
    );

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10 sm:py-14">
      <p className="rounded-2xl bg-accent-soft px-5 py-3 text-sm">Sample preview with made-up people. Nothing here is saved, and it isn&apos;t on the live site.</p>
      {person ? (
        <>
          <Link href="/preview/people" className="mt-8 inline-block text-sm text-muted hover:text-ink">
            ← People
          </Link>
          <h1 className="mt-6 font-display text-4xl tracking-tight sm:text-5xl">{person.name}</h1>
          <p className="mt-2 text-sm text-muted">{person.contact}</p>
          {lines("Waiting on you", person.messages.filter((m) => m.needs_reply), true)}
          {lines("Timeline", person.messages.filter((m) => !m.needs_reply))}
          <InvoiceBlock key={key} personKey={key as string} billTo={person.name} contact={person.contact} messages={person.messages} billedAt={null} nowMs={now} demo />
          <div className="mt-8">
            <Ask key={key} personKey={key} personName={person.name} ask={sampleAsk} hrefBase={HREF} />
          </div>
        </>
      ) : (
        <>
          <h1 className="mt-8 font-display text-4xl tracking-tight sm:text-5xl">People</h1>
          <div className="mt-6">
            <Ask ask={sampleAsk} hrefBase={HREF} />
          </div>
          <div className="mt-6">
            <PeopleList
              demo
              hrefBase={HREF}
              people={Object.entries(people).map(([k, p]) => ({
                key: k,
                name: p.name,
                waiting: p.messages.filter((m) => m.needs_reply).length,
                meta: "Text",
                ...badgeFor(p.messages, null, now),
              }))}
            />
          </div>
        </>
      )}
    </div>
  );
}
