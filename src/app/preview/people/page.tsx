import Link from "next/link";
import { notFound } from "next/navigation";
import { eyebrow } from "@/components/ui";
import { badgeFor, type FactMessage } from "@/lib/inbox/person-facts";
import { PeopleList } from "@/app/dashboard/people/people-list";
import { PersonFactsView } from "@/app/dashboard/people/person-facts-view";

// A look at the People screens with made-up data, for checking the design on this computer only.
// It does not exist on the live site.
export const metadata = { title: "Sample preview", robots: { index: false } };

const clock = () => Date.now();
const ago = (now: number, days: number) => new Date(now - days * 86_400_000).toISOString();
const soon = (now: number, days: number, time: string) => `${new Date(now + days * 86_400_000 - 7 * 3_600_000).toISOString().slice(0, 10)}T${time}`;

function sample(now: number): Record<string, { name: string; contact: string; messages: FactMessage[] }> {
  return {
    "dana ruiz": {
      name: "Dana Ruiz",
      contact: "(520) 555-0123",
      messages: [
        { id: "1", source: "sms", received_at: ago(now, 0.1), summary: "Wants to move the walkthrough to 2 PM and confirms the address.", details: { items: [], address: "418 E Palm St" }, event_title: "Walkthrough with Dana", event_start: soon(now, 2, "14:00"), event_status: "suggested" },
        { id: "2", source: "sms", received_at: ago(now, 1), summary: "Asked for 3 bags of mulch for the front beds and said $100 is fine.", details: { items: [{ label: "3 bags of mulch", amount: 100 }], address: null } },
        { id: "3", source: "sms", received_at: ago(now, 4), summary: "Asked whether the back patio can be done while you're there. No price yet.", details: { items: [{ label: "Back patio", amount: null }], address: null } },
      ],
    },
    "marcus lee": {
      name: "Marcus Lee",
      contact: "(520) 555-0144",
      messages: [{ id: "4", source: "sms", received_at: ago(now, 0.5), summary: "Sent the supplier total for the gravel order.", details: { items: [{ label: "Gravel, 2 yards", amount: 185.5 }], address: null } }],
    },
    "sam ortiz": {
      name: "Sam Ortiz",
      contact: "(520) 555-0188",
      messages: [{ id: "5", source: "sms", received_at: ago(now, 9), summary: "Said thanks and that the yard looks great.", details: null }],
    },
  };
}

export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ person?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { person: key } = await searchParams;
  const now = clock();
  const people = sample(now);
  const person = key ? people[key] : undefined;

  return (
    <div className="mx-auto max-w-3xl px-6 py-14 sm:py-20">
      <p className="rounded-2xl bg-accent-soft px-5 py-3 text-sm">Sample preview with made-up people. Nothing here is saved, and it isn&apos;t on the live site.</p>
      {person ? (
        <>
          <Link href="/preview/people" className="mt-8 inline-block text-sm text-muted hover:text-ink">
            ← People
          </Link>
          <h1 className="mt-6 font-display text-5xl tracking-tight">{person.name}</h1>
          <PersonFactsView key={key} personKey={key as string} billTo={person.name} contact={person.contact} messages={person.messages} billedAt={null} nowMs={now} demo />
        </>
      ) : (
        <>
          <p className={`${eyebrow} mt-10`}>Last 90 days</p>
          <h1 className="mt-4 font-display text-5xl tracking-tight">People</h1>
          <div className="mt-8">
            <PeopleList
              hrefBase="/preview/people?person="
              people={Object.entries(people).map(([k, p]) => ({ key: k, name: p.name, waiting: 0, meta: "Text", ...badgeFor(p.messages, null, now) }))}
            />
          </div>
        </>
      )}
    </div>
  );
}
