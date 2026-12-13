import type { Metadata } from "next";
import { AddToHomeScreenButton } from "@/components/add-to-home-screen-button";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { eyebrow } from "@/components/ui";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Settings | ${SITE.name}` };

export default function PublicSettingsPage() {
  return (
    <div className="min-h-svh">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-6 pb-40 pt-10 sm:px-10 sm:pt-16">
        <p className={eyebrow}>Settings</p>
        <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight text-ink sm:text-6xl">This device</h1>
        <section className="mt-10 rounded-3xl border border-line bg-card p-7 sm:p-8">
          <h2 className="text-lg font-semibold tracking-tight">Home screen</h2>
          <p className="mb-5 mt-1.5 max-w-lg text-muted">Put Tapd In on your home screen so it opens like an app.</p>
          <AddToHomeScreenButton />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
