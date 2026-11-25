"use client";

// Small bits of motion for the public website. Each one respects "reduce motion" in the visitor's settings.
import { useEffect, useRef, useState, type ReactNode } from "react";

const prefersLessMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Fades its contents up the first time they scroll into view.
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => (el.dataset.shown = "true");
    if (prefersLessMotion() || !("IntersectionObserver" in window)) {
      show();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          show();
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${className}`} style={{ ["--reveal-delay" as string]: `${delay}ms` }}>
      {children}
    </div>
  );
}

// Keeps the header at the top; adds a thin line and a frosted background once the page has scrolled.
export function StickyHeader({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div
      className={`sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled ? "border-b border-line bg-paper/80 backdrop-blur-md" : "border-b border-transparent bg-paper/0"
      }`}
    >
      {children}
    </div>
  );
}

type Row = { tag: string; tone: "alert" | "plain" | "done"; who: string; what: string };

// Made-up examples only.
const ROWS: Row[] = [
  { tag: "Urgent", tone: "alert", who: "Henderson job", what: "The inspector needs the signed permit by Friday or the schedule slips a week." },
  { tag: "Waiting on you", tone: "plain", who: "Dana Ruiz", what: "Asked for the revised quote. Waiting 3 days." },
  { tag: "Assigned to Marcus", tone: "plain", who: "New enquiry", what: "Kitchen remodel request from the website. Reminder set for tomorrow morning." },
  { tag: "Owed to you", tone: "plain", who: "Ace Supply", what: "Promised the corrected invoice by Tuesday. Now 1 day late." },
  { tag: "Handled", tone: "done", who: "Patel residence", what: "Customer confirmed Thursday's install. Calendar updated." },
  { tag: "Urgent", tone: "alert", who: "Water leak, unit 4B", what: "Tenant reported a leak at 7:12 am. On-call tech notified." },
  { tag: "Waiting on you", tone: "plain", who: "Jordan Lee", what: "Wants to know if Saturday works for the walkthrough." },
];

const tagClass = {
  alert: "bg-alert-soft text-alert",
  plain: "bg-accent-soft text-ink",
  done: "border border-line text-muted",
};

// The "Today" card in the hero: every few seconds a new item arrives at the top, like a live briefing.
export function LiveBriefing() {
  const [start, setStart] = useState(0);
  const [tick, setTick] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersLessMotion()) return;
    let visible = true;
    const io = new IntersectionObserver((e) => (visible = e.some((x) => x.isIntersecting)));
    if (ref.current) io.observe(ref.current);
    const id = window.setInterval(() => {
      if (!visible || document.hidden) return;
      setStart((s) => (s - 1 + ROWS.length) % ROWS.length);
      setTick((t) => t + 1);
    }, 3600);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, []);
  const rows = [0, 1, 2].map((i) => ROWS[(start + i) % ROWS.length]);
  return (
    <div
      ref={ref}
      className="rise rounded-3xl border border-line bg-card p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_30px_60px_-30px_rgba(0,0,0,0.28)] sm:p-9"
      style={{ ["--rise-delay" as string]: "250ms" }}
    >
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
        <p className="flex items-center gap-2.5 font-display text-2xl tracking-tight">
          <span className="relative inline-flex h-2 w-2" aria-hidden>
            <span className="live-ping absolute inline-flex h-full w-full rounded-full bg-ink/40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ink" />
          </span>
          Today
        </p>
        <p className="text-xs text-faint">Illustrative example</p>
      </div>
      <ul className="mt-5 flex min-h-[15.5rem] flex-col gap-4 text-[15px] leading-relaxed" aria-live="off">
        {rows.map((r, i) => (
          <li key={`${tick}-${i}`} className={i === 0 && tick > 0 ? "slot-in" : ""}>
            <span className={`mr-2 rounded-full px-2 py-0.5 align-middle text-[11px] font-medium ${tagClass[r.tone]}`}>{r.tag}</span>
            <span className="font-semibold">{r.who}</span>
            <span className="block text-muted">{r.what}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// A slow row of words that loops forever. Pauses on hover; still for people who prefer less motion.
export function Marquee({ items }: { items: string[] }) {
  const row = (hidden: boolean) =>
    items.map((a) => (
      <span key={`${hidden}-${a}`} aria-hidden={hidden || undefined} className="flex items-center gap-10 whitespace-nowrap pr-10">
        <span className="font-display text-3xl tracking-tight sm:text-5xl">{a}</span>
        <span className="h-1.5 w-1.5 rounded-full bg-ink/25" />
      </span>
    ));
  return (
    <div className="marquee relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div className="marquee-track flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
