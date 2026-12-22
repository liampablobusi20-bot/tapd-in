import type { Metadata } from "next";
import { btnPrimary, btnSecondary, eyebrow, Wordmark } from "@/components/ui";
import { DemoVideo } from "@/components/demo-video";
import Link from "next/link";

export const metadata: Metadata = {
  title: "A 35-second look at Tapd In",
  description: "A short animated walkthrough of Tapd In, with an AI voice and made-up examples.",
};

export default function VideoPage() {
  return (
    <div className="min-h-svh">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
        <Wordmark />
        <a href="/book" className={btnPrimary}>
          Talk to us
        </a>
      </header>
      <main className="mx-auto max-w-4xl px-6 pb-24 pt-6 sm:pt-12">
        <p className={eyebrow}>35 seconds</p>
        <h1 className="mt-4 font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">What Tapd In does.</h1>
        <p className="mt-4 max-w-xl text-muted">An animated walkthrough narrated by an AI voice. Every name and message in it is made up.</p>
        <div className="mt-10">
          <DemoVideo />
        </div>
        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/demo" className={btnSecondary}>
            See a full sample briefing
          </Link>
          <Link href="/" className={btnSecondary}>
            Back to the homepage
          </Link>
        </div>
      </main>
    </div>
  );
}
