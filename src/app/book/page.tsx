import type { Metadata } from "next";
import { connection } from "next/server";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { btnPrimary, eyebrow } from "@/components/ui";
import { SITE, mailto } from "@/lib/site";
import { openSlots } from "@/lib/booking/schedule";
import { takenSlots } from "@/lib/booking/store";
import { BookingWidget } from "./booking-widget";

export const metadata: Metadata = {
  title: `Book a free call | ${SITE.name}`,
  description: "Pick a time for a free 20-minute call with the Tapd In team. No pitch and no jargon.",
};

export default async function BookPage() {
  await connection(); // always show live availability
  const taken = await takenSlots();
  const slots = taken ? openSlots(new Date(), taken) : null;

  return (
    <div className="min-h-svh">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-6 pb-24 pt-10 sm:px-10 sm:pt-16">
        <p className={eyebrow}>Free call</p>
        <h1 className="mt-4 max-w-2xl font-display text-5xl leading-[1.02] tracking-tight text-ink sm:text-6xl">
          Book a free <span className="italic">20-minute</span> call.
        </h1>
        <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
          Tell us what slows your business down. No pitch, no jargon and no obligation. Pick a time below and you&apos;ll get a confirmation straight away.
        </p>

        <div className="mt-10">
          {slots && slots.length > 0 ? (
            <BookingWidget slots={slots} />
          ) : (
            <div className="rounded-3xl border border-line bg-soft p-8 sm:p-10">
              <p className="font-display text-3xl text-ink">
                {slots ? "Every time is booked right now." : "Booking is taking a short break."}
              </p>
              <p className="mt-3 max-w-lg text-muted">
                Send us a quick email with a couple of times that work for you, and we&apos;ll get back to you the same day.
              </p>
              <a href={mailto("Free call")} className={`${btnPrimary} mt-6`}>
                Email us
              </a>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
