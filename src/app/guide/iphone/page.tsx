import type { Metadata } from "next";
import Link from "next/link";
import { eyebrow, Wordmark } from "@/components/ui";
import { PrintButton } from "./print-button";

export const metadata: Metadata = {
  title: "iPhone texts cheat sheet",
  description: "One page: the exact taps to send business texts from an iPhone to Tapd In.",
};

const steps: [string, string][] = [
  ["Open Tapd In on the iPhone", "In Safari, signed in. Go to Settings → Set up texts on your iPhone. Choose the standard way if it asks."],
  ["Add your people in Tapd In first", "Settings → People whose texts count. Add each person's number and their name exactly as it appears in Contacts."],
  ["Make and copy your private address", "Tap the button, then Copy address. Keep it private."],
  ["Shortcuts app → + (new shortcut)", "Blue and pink icon. If it offers to build one for you, describe it with the placeholder example.com, and paste your real address yourself."],
  ["Add the trigger: When I receive a notification → Messages", "Action library → Automation category. It sits at the top of the shortcut."],
  ["Add one filter that matches every text", "Title does not contain: zzzqq. Shortcuts needs a filter to switch it on. Tapd In does the choosing."],
  ["Add Get Contents of URL → paste your address", "Then tap the small arrow to show more options."],
  ["Method: POST. Request Body: Form.", ""],
  ["Add new field → Text. Key: from", "Value: the notification's Title (the sender's name)."],
  ["Add new field → Text. Key: text", "Value: the notification's Message (the words). Use a different value from the first field."],
  ["Run without asking, notifications off, toggle on", "Name it Tapd In texts and save it."],
  ["Settings → Notifications → Messages → Show Previews: Always", "Otherwise a notification may arrive without the words."],
];

export default function IphoneCheatSheetPage() {
  return (
    <div className="min-h-svh print:min-h-0">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-6 print:hidden">
        <Wordmark />
        <Link href="/guide" className="text-sm text-muted transition-colors hover:text-ink">
          Full setup guide
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-6 pb-20 pt-4 print:max-w-none print:px-0 print:pb-0 print:pt-0">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={eyebrow}>iPhone cheat sheet</p>
            <h1 className="mt-3 font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl print:text-3xl">Send business texts to Tapd In</h1>
          </div>
          <div className="print:hidden">
            <PrintButton />
          </div>
        </div>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted print:mt-2 print:text-sm">
          About ten minutes, once. Your iPhone sends Tapd In its text notifications, and Tapd In immediately discards any that aren&apos;t from someone on your
          list: not saved, not summarized, not sent to the AI. Works the same with one line or two (dual SIM), because it goes by who texted you.
        </p>

        <ol className="mt-8 grid gap-3 print:mt-4 print:gap-1.5">
          {steps.map(([title, body], i) => (
            <li key={title} className="flex gap-4 rounded-2xl border border-line bg-card px-5 py-3.5 print:break-inside-avoid print:rounded-lg print:px-3 print:py-1.5">
              <span className="w-7 flex-none font-display text-2xl text-ink/30 print:text-lg">{i + 1}</span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tracking-tight print:text-sm">{title}</p>
                {body && <p className="mt-0.5 text-sm leading-relaxed text-muted print:text-xs">{body}</p>}
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 print:mt-3 print:gap-2">
          <section className="rounded-2xl border border-line bg-card px-5 py-4 print:break-inside-avoid print:rounded-lg print:px-3 print:py-2">
            <h2 className="text-sm font-semibold tracking-tight">Test it</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted print:text-xs">
              Ask someone on your list to text you. Within a minute &quot;Last text received&quot; changes in Tapd In, and the text shows in your briefing.
            </p>
          </section>
          <section className="rounded-2xl border border-line bg-card px-5 py-4 print:break-inside-avoid print:rounded-lg print:px-3 print:py-2">
            <h2 className="text-sm font-semibold tracking-tight">Adding someone later</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted print:text-xs">
              Add them in Tapd In (number, and name exactly as in Contacts). Nothing on the phone changes.
            </p>
          </section>
          <section className="rounded-2xl border border-line bg-card px-5 py-4 sm:col-span-2 print:break-inside-avoid print:rounded-lg print:px-3 print:py-2">
            <h2 className="text-sm font-semibold tracking-tight">What to tell a client</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted print:text-xs">
              Their phone sends every text notification, personal ones included. Tapd In checks each against their list and throws away the rest the moment it
              arrives: not saved, not read by the AI. For people on the list, the text is held only until it is summarized, then deleted, and a short summary is kept.
              Prefer the phone to do the filtering? We can set that up together, with more steps.
            </p>
          </section>
          <section className="rounded-2xl border border-line bg-card px-5 py-4 sm:col-span-2 print:break-inside-avoid print:rounded-lg print:px-3 print:py-2">
            <h2 className="text-sm font-semibold tracking-tight">If texts stop showing up</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted print:text-xs">
              <li>Open the shortcut: the main toggle must be on and it must run without asking. An iPhone update can change that.</li>
              <li>Low Power Mode and Focus can delay or hide notifications, which stops the trigger. Turn them off to test.</li>
              <li>The person must be on the list in Tapd In, with their name spelled exactly as in Contacts. A small Shortcuts banner is normal and harmless.</li>
            </ul>
          </section>
        </div>

        <p className="mt-6 text-center text-xs text-faint print:mt-3">Tapd In · tapdin.tech/guide/iphone</p>
      </main>
    </div>
  );
}
