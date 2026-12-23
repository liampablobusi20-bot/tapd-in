import Link from "next/link";
import { ShortcutDownload } from "@/components/shortcut-download";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { eyebrow } from "@/components/ui";
import { PhoneSetup } from "../../texts-forms";
import { getConfig } from "@/lib/inbox/config-store";
import { TextsModeCard } from "../../texts-mode";

const steps = [
  { title: "Open this page on your iPhone", body: "Do the whole setup on the phone itself, in Safari, signed in to Tapd In." },
  { title: "Add your people first", body: "In Settings, under People whose texts count, add each person with their number and their name exactly as it appears in your iPhone Contacts, because that is how Tapd In recognizes their texts. You can add more people any time, and nothing on the phone has to change." },
  { title: "Make your private address", body: "Tap the button in the box below, then tap Copy address. This address is how your phone sends texts to Tapd In. Keep it to yourself." },
  { title: "Start a new shortcut", body: "Open the Shortcuts app (the blue and pink icon) and tap + to make a new shortcut. If it offers to build one for you, skip that and add the steps below yourself." },
  { title: "Add the trigger", body: "Search the actions for When I receive a message (it is in the Automation group) and tap it. It sits at the top. If you see a box at the very top that says Receive … from Nowhere, leave it alone." },
  { title: "Fill in the filter", body: "Under it, the row says Message contains Text. Tap the grey Text box and type a single space, then tap Done. Shortcuts won't switch the automation on while this is empty. Almost every text has a space in it, so this catches nearly all of them." },
  { title: "Make it run on its own", body: "Check that Automation is switched on and that Confirm Before Run is switched off. A small banner from Shortcuts may still appear when a text arrives. That's normal." },
  { title: "Add Get Contents of URL", body: "Search the actions for Get Contents of URL and tap it. Tap its URL, paste your private address, then tap the small arrow to show more options." },
  { title: "Choose how to send", body: "Set Method to POST and Request Body to Form." },
  { title: "Add who it's from", body: "Tap Add new field and choose Text. Key: from. For the value, tap the blue pill and choose Sender." },
  { title: "Add what they said", body: "Add another Text field. Key: text. For the value choose Content. The two fields must be different: Sender for from, Content for text." },
  { title: "Save it", body: "Name it Tapd In texts and tap Done. You should see one automation in your list." },
  { title: "Check it's connected", body: "Tap the play button once. It should answer No text was sent. That is the good result: your phone reached Tapd In and only the message was missing. A different error usually means the pasted address is wrong." },
  { title: "Test it", body: "Ask someone on your list to text you. Within a minute, \"Last text received\" above should change and the text will appear in your briefing. A text from someone not on your list will not appear anywhere. That is the point." },
];

export default async function PhoneGuidePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: last } = await supabase
    .from("inbox_messages")
    .select("sender_name, received_at")
    .eq("source", "sms")
    .order("received_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const config = await getConfig(user.id);
  const easy = config.textsMode === "easy";
  const guide = steps;
  const { data: keyRows } = await supabase
    .from("inbox_text_keys")
    .select("id, key_prefix, created_at, last_used_at")
    .is("revoked_at", null)
    .order("created_at", { ascending: false });
  const lastCheckIn = [...(keyRows ?? [])].map((k) => k.last_used_at).filter(Boolean).sort().pop() ?? null;
  const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const card = "mt-5 rounded-3xl border border-line bg-card p-7 sm:p-8";

  // The steps below send every text to Tapd In, which keeps only the people on the list. An account must
  // have agreed to that first, so nobody follows them while still set up to trust whatever the phone sends.
  if (!easy) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-14 sm:py-20">
        <Link href="/dashboard/settings" className="text-sm text-muted hover:text-ink">
          ← Settings
        </Link>
        <p className={`${eyebrow} mt-8`}>Texts</p>
        <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">Set up texts on your iPhone</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">First, choose how your texts are checked. Then we&apos;ll walk you through the iPhone steps.</p>
        <div className={card}>
          <TextsModeCard mode={config.textsMode} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-14 sm:py-20">
      <div className="flex items-center justify-between gap-4">
        <Link href="/dashboard/settings" className="text-sm text-muted hover:text-ink">
          ← Settings
        </Link>
        <div className="flex items-center gap-5 text-sm">
          <Link href="/guide/iphone" className="text-muted underline underline-offset-4 hover:text-ink">
            One-page cheat sheet
          </Link>
          <Link href="/guide#texts" className="text-muted underline underline-offset-4 hover:text-ink">
            Full setup guide
          </Link>
        </div>
      </div>
      <p className={`${eyebrow} mt-8`}>Texts</p>
      <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">Set up texts on your iPhone</h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
        About ten minutes, once. After that, texts from the people on your list show up in your briefing on their own. Your iPhone sends Tapd In the
        texts it gets, and Tapd In immediately discards any that aren&apos;t from someone on your list: not saved, not summarized, not sent to
        the AI. For people on your list, the text is held only until it&apos;s summarized, then deleted. We keep a short summary.
      </p>
      <p className="mt-4 max-w-xl rounded-2xl bg-alert-soft px-5 py-3 text-sm text-alert">
        This guide is new. If a step doesn&apos;t match what you see on your iPhone, tell us which one so we can fix it.
      </p>

      <div className={card}>
        <p className="font-medium">Last text received</p>
        <p className="mt-1 text-sm text-muted">
          {last
            ? `${last.sender_name ?? "Someone"} · ${new Date(last.received_at).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Phoenix" })}`
            : "None yet. This will update the first time a text comes through."}
        </p>
      </div>

      {easy && (
        <div className={card}>
          <p className="font-medium">Phone last checked in</p>
          <p className="mt-1 text-sm text-muted">
            {lastCheckIn
              ? new Date(lastCheckIn).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Phoenix" })
              : "Not yet. This updates when your phone sends its first text."}
            {" "}This shows your phone is working even when the text was from someone not on your list, which Tapd In doesn&apos;t keep.
          </p>
        </div>
      )}

      <div className={card}>
        <p className="font-medium">Your private address</p>
        <div className="mt-4">
          <PhoneSetup origin={origin} keys={keyRows ?? []} />
        </div>
      </div>

      <ol className="mt-10 flex flex-col gap-4">
        {guide.map((step, i) => (
          <li key={step.title} className="flex gap-5 rounded-3xl border border-line bg-card p-6">
            <span className="font-display text-4xl text-ink/25">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <p className="font-semibold tracking-tight">{step.title}</p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <ShortcutDownload className="mt-12" />

      <section className="mt-12">
        <h2 className="text-lg font-semibold tracking-tight">When someone new texts you</h2>
        <p className="mt-3 text-muted">
          Add them to the list in Settings, with their number and their name exactly as it appears in your Contacts. That&apos;s all: their next text will show up in
          your briefing, and nothing on your phone needs to change. Texts from anyone not on the list are discarded.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-semibold tracking-tight">If you see a banner when a text arrives</h2>
        <p className="mt-3 text-muted">
          That&apos;s Shortcuts telling you it ran, and it&apos;s harmless. To hide it, turn off its notifications in the shortcut or in Settings. It can&apos;t always be
          hidden completely.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-semibold tracking-tight">If texts stop showing up</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
          <li>Open Shortcuts and check your shortcut&apos;s main toggle is on and that it is set to run without asking. An iPhone update can change that.</li>
          <li>Low Power Mode and Focus modes can delay or stop automations. Try turning them off to test.</li>
          <li>The person must be on your list here, with their name spelled exactly as in your Contacts. A different spelling is not matched.</li>
          <li>If a one-word text such as &quot;Yes&quot; never shows up, that is expected: the filter is a single space. Make a second shortcut with the letter e in the filter to catch those.</li>
        </ul>
      </section>
    </div>
  );
}
