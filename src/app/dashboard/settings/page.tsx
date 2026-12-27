import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureInboxToken } from "@/lib/actions/inbox";
import { createAdminClient } from "@/lib/supabase/admin";
import Link from "next/link";
import { AddToHomeScreenButton } from "@/components/add-to-home-screen-button";
import { btnPrimary, btnSecondary, eyebrow } from "@/components/ui";
import { CategoryForm, CopyAddress, NameForm, RemoveButton, TestDigestButton } from "../inbox-forms";
import { ContactForm, KeyMaker, RemoveItem, SuggestionRow, SuggestionsToggle } from "../texts-forms";
import { formatPhone } from "@/lib/inbox/texts";
import { DeleteDataForm } from "../delete-data";
import { RemovedPeople } from "../removed-people";
import { TwoStepCard } from "../two-step";
import { BillingCard } from "../billing-card";
import { TextsModeCard } from "../texts-mode";
import { ContactImportForm, RemoveEveryone } from "../contact-import-form";
import { getConfig } from "@/lib/inbox/config-store";
import { trialState } from "@/lib/inbox/trial";
import { billingConfigured } from "@/lib/billing/stripe";

const nowMs = () => Date.now();
import { RetentionSelect, UrgentAlertsToggle } from "../retention-select";

const CONNECT_ERRORS: Record<string, string> = {
  "needs-admin":
    "Your organization needs an administrator to approve Tapd In first. Ask your IT team to approve it, or forward your email to your Tapd In address below instead.",
  declined: "The connection wasn't approved, so nothing was connected.",
  "not-configured": "Connecting Microsoft isn't set up yet.",
  failed: "Something went wrong connecting. Please try again.",
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; connect_error?: string }>;
}) {
  const { connected, connect_error } = await searchParams;
  const microsoftClientId = process.env.MICROSOFT_CLIENT_ID;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const adminApprovalLink =
    microsoftClientId && siteUrl
      ? `https://login.microsoftonline.com/organizations/adminconsent?client_id=${microsoftClientId}&redirect_uri=${encodeURIComponent(`${siteUrl}/api/connect/microsoft/callback`)}`
      : null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const token = await ensureInboxToken();
  const domain = process.env.INBOX_DOMAIN;

  // Tokens live in this table, so it is read only on the server and only these columns.
  const { data: connections } = await createAdminClient()
    .from("inbox_connections")
    .select("id, account_email, status, last_synced_at, calendar_enabled")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true });

  const [{ data: profile }, { data: categories }, { data: contacts }, { data: keys }, { data: suggestions }] = await Promise.all([
    supabase.from("users").select("display_name, text_suggestions, retention_days, urgent_alerts, subscription_status, trial_ends_at, stripe_subscription_id, stripe_customer_id, billing_issue_at, monthly_price_cents").eq("id", user.id).single(),
    supabase.from("inbox_categories").select("id, name, description").order("sort_order", { ascending: true }),
    supabase.from("inbox_text_contacts").select("id, name, handle").order("name", { ascending: true }),
    supabase
      .from("inbox_text_keys")
      .select("id, key_prefix, created_at, last_used_at")
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("inbox_text_suggestions")
      .select("id, handle, seen_count")
      .eq("status", "new")
      .order("last_seen", { ascending: false })
      .limit(50),
  ]);

  const config = await getConfig(user.id);
  const trial = trialState(profile ?? {}, nowMs());
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const twoStepOn = (factors?.totp?.length ?? 0) > 0;

  const card = "mt-5 rounded-3xl border border-line bg-card p-7 sm:p-8";

  return (
    <div className="mx-auto max-w-3xl px-6 py-14 sm:py-20">
      <p className={eyebrow}>Settings</p>
      <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">Your inbox</h1>
      <p className="mt-4 text-sm text-muted">
        New here?{" "}
        <Link href="/guide" className="font-medium text-ink underline underline-offset-4">
          Read the step-by-step setup guide
        </Link>
        .
      </p>

      <BillingCard
        state={trial}
        priceCents={profile?.monthly_price_cents ?? null}
        hasCustomer={Boolean(profile?.stripe_customer_id)}
        billing={billingConfigured()}
        card={card}
      />

      <section className="mt-14">
        <h2 className="text-lg font-semibold tracking-tight">Connect your email</h2>
        <p className="mt-1.5 max-w-lg text-muted">
          Connect Outlook or Microsoft 365 and new mail is sorted automatically. Access is read-only: Tapd In
          can&apos;t send, delete, or change anything in your mailbox, and you can disconnect at any time.
        </p>
        {connected && (
          <p className="mt-5 rounded-2xl bg-accent-soft px-5 py-3 text-sm text-accent">
            {connected === "calendar"
              ? "Meeting briefs are on. Your next meetings will show under Coming up on the People page."
              : "Connected. Your recent mail will show up under People within a few minutes."}
          </p>
        )}
        {connect_error && (
          <p className="mt-5 rounded-2xl bg-alert-soft px-5 py-3 text-sm text-alert">
            {CONNECT_ERRORS[connect_error] ?? CONNECT_ERRORS.failed}
          </p>
        )}
        {connect_error === "needs-admin" && adminApprovalLink && (
          <div className="mt-4 rounded-2xl border border-line bg-card p-5">
            <p className="text-sm font-medium">Send this link to your IT administrator</p>
            <p className="mt-1 text-sm text-muted">
              It lets them approve Tapd In for your whole organization in one step. After that, connect again.
            </p>
            <div className="mt-3">
              <CopyAddress address={adminApprovalLink} />
            </div>
          </div>
        )}
        <div className={card}>
          {connections && connections.length > 0 && (
            <ul className="mb-5 divide-y divide-line border-b border-line pb-1">
              {connections.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-4 pb-4 pt-4 first:pt-0">
                  <div className="text-sm">
                    <p className="font-medium">{c.account_email}</p>
                    <p className={c.status === "active" ? "text-xs text-faint" : "text-xs text-alert"}>
                      {c.status === "active"
                        ? c.last_synced_at
                          ? `Connected · checked ${new Date(c.last_synced_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Phoenix" })}`
                          : "Connected · first check coming up"
                        : "Needs to be reconnected"}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    {c.status !== "active" && (
                      <a href="/api/connect/microsoft/start" className="text-xs font-medium text-ink underline underline-offset-4">
                        Reconnect
                      </a>
                    )}
                    <RemoveItem id={c.id} kind="connection" label="Disconnect" />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <a href="/api/connect/microsoft/start" className={btnPrimary}>
            Connect Outlook / Microsoft 365
          </a>
        </div>
      </section>

      {config.features.meetingBriefs && connections && connections.some((c) => c.status === "active") && (
        <section className="mt-14">
          <h2 className="text-lg font-semibold tracking-tight">Meeting briefs</h2>
          <p className="mt-1.5 max-w-lg text-muted">
            Optional. Before a meeting, the People page shows what you know about the people coming: what you owe them, what they owe you,
            and the latest from them. It needs one more permission, to read your calendar. Tapd In only reads the title, time, and
            attendees of the next day or so, never notes or attachments, and stores none of it.
          </p>
          <div className={card}>
            {connections.some((c) => c.calendar_enabled) ? (
              <ul className="divide-y divide-line">
                {connections
                  .filter((c) => c.calendar_enabled)
                  .map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                      <div className="text-sm">
                        <p className="font-medium">{c.account_email}</p>
                        <p className="text-xs text-faint">Meeting briefs are on</p>
                      </div>
                      <RemoveItem id={c.id} kind="calendar" label="Turn off" />
                    </li>
                  ))}
              </ul>
            ) : (
              <a href="/api/connect/microsoft/start?feature=calendar" className={btnSecondary}>
                Turn on meeting briefs
              </a>
            )}
          </div>
        </section>
      )}

      <section className="mt-14">
        <h2 className="text-lg font-semibold tracking-tight">Or forward your email</h2>
        <p className="mt-1.5 max-w-lg text-muted">
          Prefer not to connect? Forward the email you want included to this address. Keep it private: anyone who has it can add
          messages.
        </p>
        <div className={card}>
          {domain ? (
            <CopyAddress address={`${token}@${domain}`} />
          ) : (
            <p className="text-sm text-alert">The receiving address isn&apos;t set up yet.</p>
          )}
        </div>
      </section>

      {config.features.texts && (
      <section className="mt-14">
        <h2 className="text-lg font-semibold tracking-tight">Text messages</h2>
        <p className="mt-1.5 max-w-lg text-muted">
          {config.textsMode === "easy"
            ? "Choose the people whose texts count as business. Your iPhone sends the texts it gets, and Tapd In keeps only the ones from the people on this list. Everything else is discarded the moment it arrives. Type each person's name exactly as it appears in your iPhone Contacts, and add their number."
            : "Choose the people whose texts count as business on your iPhone. Only their texts are ever sent. Everyone else's stay on your phone. Add their names here so they show up by name."}
        </p>

        <div className={card}>
          <p className="font-medium">How texts are sent</p>
          <div className="mt-4">
            <TextsModeCard mode={config.textsMode} />
          </div>
        </div>

        <div className={card}>
          <div className="flex items-center justify-between gap-4">
            <p className="font-medium">
              People whose texts count{(contacts?.length ?? 0) > 0 && <span className="ml-2 text-sm font-normal text-faint">{contacts?.length}</span>}
            </p>
            <RemoveEveryone count={contacts?.length ?? 0} />
          </div>
          <ul className="mt-4 divide-y divide-line">
            {contacts?.slice(0, 8).map((contact) => (
              <li key={contact.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-medium">{contact.name}</p>
                  <p className="mt-0.5 text-sm text-muted">{formatPhone(contact.handle)}</p>
                </div>
                <RemoveItem id={contact.id} kind="contact" label="Remove" />
              </li>
            ))}
            {(contacts?.length ?? 0) > 8 && (
              <li className="pt-4">
                <details>
                  <summary className="cursor-pointer text-sm font-medium text-muted hover:text-ink">Show {(contacts?.length ?? 0) - 8} more</summary>
                  <ul className="mt-4 divide-y divide-line">
                    {contacts?.slice(8).map((contact) => (
                      <li key={contact.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="font-medium">{contact.name}</p>
                          <p className="mt-0.5 text-sm text-muted">{formatPhone(contact.handle)}</p>
                        </div>
                        <RemoveItem id={contact.id} kind="contact" label="Remove" />
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            )}
            {contacts?.length === 0 && (
              <li className="text-sm text-muted">
                {config.textsMode === "easy" ? "No one yet. Nothing is kept until you add someone." : "No one yet. Nothing is sent until you add someone."}
              </li>
            )}
          </ul>
          <ContactForm />
          <ContactImportForm mode={config.textsMode} />
        </div>

        {(profile?.text_suggestions || config.textsMode === "easy") && (
        <div className={card}>
          <div className="flex items-start justify-between gap-5">
            <div>
              <p className="font-medium">{config.textsMode === "easy" ? "Offer new numbers" : "Suggest new numbers"}</p>
              <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
                {config.textsMode === "easy"
                  ? "Off by default. When it's on, Tapd In keeps the phone number, never the message, of anyone not on your list who texts you, so you can tap Add or Ignore. Everything else about those texts is still discarded. That does mean we keep the numbers of people who text you, including friends and family."
                  : "Off by default. When it's on, your phone tells Tapd In the phone number, never the message, of anyone not on your list who texts you, so you can tap Add or Ignore. That means Tapd In will see the numbers of people who text you, including friends and family, though never what they say."}
              </p>
            </div>
            <SuggestionsToggle on={Boolean(profile?.text_suggestions)} />
          </div>
          {profile?.text_suggestions && (
            <div className="mt-5 border-t border-line pt-5">
              {suggestions && suggestions.length > 0 ? (
                <ul className="divide-y divide-line">
                  {suggestions.map((item) => (
                    <SuggestionRow key={item.id} id={item.id} label={formatPhone(item.handle)} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No new numbers yet. They&apos;ll appear here when someone not on your list texts you.</p>
              )}
            </div>
          )}
        </div>
        )}

        <div className={card}>
          <Link href="/dashboard/settings/phone" className={btnPrimary}>
            Set up texts on your iPhone
          </Link>
        </div>

        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-medium text-muted hover:text-ink">Advanced: use a Mac instead</summary>
        <div className={card}>
          <p className="font-medium">Your Mac</p>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
            A small helper on your Mac sends texts from the people above to your inbox. It needs your iPhone
            texts to show up in Messages on your Mac, and the Mac has to be on.
          </p>
          {keys && keys.length > 0 && (
            <ul className="mt-5 divide-y divide-line border-t border-line">
              {keys.map((key) => (
                <li key={key.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="text-sm">
                    <p className="font-medium">
                      <span className="font-mono text-xs text-muted">{key.key_prefix}…</span> Mac key
                    </p>
                    <p className="text-xs text-faint">
                      {key.last_used_at
                        ? `Last used ${new Date(key.last_used_at).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Phoenix" })}`
                        : "Not used yet"}
                    </p>
                  </div>
                  <RemoveItem id={key.id} kind="key" label="Disconnect" />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 border-t border-line pt-5">
            <KeyMaker />
          </div>
        </div>
        </details>
      </section>
      )}

      {config.features.urgentAlerts && (
      <section className="mt-14">
        <h2 className="text-lg font-semibold tracking-tight">Urgent alerts</h2>
        <div className={card}>
          <div className="flex items-start justify-between gap-5">
            <div>
              <p className="font-medium">Email me right away when something urgent arrives</p>
              <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
                A short email with who it&apos;s from and a one-line summary. Several at once are bundled into one email. Quiet from 10 pm to
                6 am Arizona time, and off unless you turn it on. Urgent means it needs action today or has a deadline within days.
              </p>
            </div>
            <UrgentAlertsToggle on={Boolean(profile?.urgent_alerts)} />
          </div>
        </div>
      </section>
      )}

      {config.removedPeople.length > 0 && (
        <section className="mt-14">
          <h2 className="text-lg font-semibold tracking-tight">Removed people</h2>
          <p className="mt-1.5 max-w-lg text-muted">New messages from them are thrown away and never summarized.</p>
          <div className={card}>
            <RemovedPeople people={config.removedPeople.map((p) => ({ id: p.id, name: p.name }))} />
          </div>
        </section>
      )}

      <section className="mt-14">
        <h2 className="text-lg font-semibold tracking-tight">Topics</h2>
        <p className="mt-1.5 max-w-lg text-muted">
          Messages are sorted into these. A short description helps each one land in the right place.
        </p>
        <div className={card}>
          <ul className="divide-y divide-line">
            {categories?.map((category) => (
              <li key={category.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-medium">{category.name}</p>
                  {category.description && <p className="mt-0.5 text-sm text-muted">{category.description}</p>}
                </div>
                <RemoveButton id={category.id} kind="category" label="Remove" className="text-xs text-faint" />
              </li>
            ))}
            {categories?.length === 0 && (
              <li className="text-sm text-muted">No topics yet. Messages will go under &quot;Other&quot;.</li>
            )}
          </ul>
          <CategoryForm />
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-lg font-semibold tracking-tight">Your name</h2>
        <p className="mt-1.5 max-w-lg text-muted">Used to greet you in your weekly email.</p>
        <div className={card}>
          <NameForm defaultValue={profile?.display_name ?? ""} />
          <div className="mt-5">
            <TestDigestButton />
          </div>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-lg font-semibold tracking-tight">Home screen</h2>
        <p className="mt-1.5 max-w-lg text-muted">Put Tapd In on your phone so it opens like an app.</p>
        <div className={card}>
          <AddToHomeScreenButton />
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-lg font-semibold tracking-tight">Sign-in security</h2>
        <div className={card}>
          <TwoStepCard enabled={twoStepOn} />
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-lg font-semibold tracking-tight">Your data</h2>
        <p className="mt-1.5 max-w-lg text-muted">
          Summaries are deleted automatically after the time you choose. The text of each message is already deleted once it&apos;s summarized.
        </p>
        <div className={card}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="font-medium">Keep summaries for</p>
            <RetentionSelect days={profile?.retention_days ?? 180} />
          </div>
          <p className="mt-5 border-t border-line pt-5 text-sm">
            <Link href="/dashboard/settings/activity" className="font-medium text-ink underline underline-offset-4">
              See recent account activity
            </Link>
          </p>
        </div>
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-medium text-muted hover:text-ink">Delete all my data</summary>
          <div className={card}>
            <p className="max-w-md text-sm leading-relaxed text-muted">
              This permanently deletes every message summary, the people whose texts count, your phone keys, and your connected email.
              Your forwarding address changes, and any custom settings we made for you are removed. Your topics, your name, and your account are kept. It can&apos;t be undone. To fully remove
              Tapd In&apos;s access to Outlook, also remove it at myapps.microsoft.com.
            </p>
            <div className="mt-5">
              <DeleteDataForm />
            </div>
          </div>
        </details>
      </section>
    </div>
  );
}
