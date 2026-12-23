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
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      const room = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(room > 0 ? Math.min(1, window.scrollY / room) : 0);
    };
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
      <div aria-hidden className="absolute bottom-[-1px] left-0 h-[2px] w-full origin-left bg-ink" style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

// One word in a sentence that swaps every couple of seconds. Stays on the first word for people who prefer less motion.
export function RotatingWord({ words, every = 2200 }: { words: string[]; every?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (prefersLessMotion()) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % words.length), every);
    return () => window.clearInterval(id);
  }, [words.length, every]);
  return (
    <span key={i} className="word-in font-bold text-ink">
      {words[i]}
    </span>
  );
}

// The top of the homepage: a faint grid, and a soft glow that follows the pointer across it.
export function HeroGlow({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || prefersLessMotion()) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
    el.style.setProperty("--glow", "1");
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={() => ref.current?.style.setProperty("--glow", "0")} className="relative">
      <div aria-hidden className="blueprint pointer-events-none absolute inset-0" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: "var(--glow, 0)",
          background: "radial-gradient(420px circle at var(--mx, 50%) var(--my, 30%), rgba(255,255,255,0.09), transparent 70%)",
        }}
      />
      {children}
    </div>
  );
}

type Row = { tag: string; tone: "alert" | "plain" | "done"; who: string; what: string };

// Made-up examples only.
const ROWS: Row[] = [
  { tag: "Urgent", tone: "alert", who: "Henderson account", what: "The signed permit is due Friday or the schedule slips a week." },
  { tag: "Waiting on you", tone: "plain", who: "Dana Ruiz", what: "Asked for the revised quote. Waiting 3 days." },
  { tag: "Waiting on you", tone: "plain", who: "Sam Ortiz", what: "Asked if you can also do the back patio while you're there. Wants a price." },
  { tag: "Owed to you", tone: "plain", who: "Ace Supply", what: "Promised the corrected invoice by Tuesday. Now 1 day late." },
  { tag: "Handled", tone: "done", who: "Patel residence", what: "Customer confirmed Thursday's install. You replied." },
  { tag: "Urgent", tone: "alert", who: "Marcus (team)", what: "Van broke down on the way to the appointment. Needs a call back." },
  { tag: "Owed to you", tone: "plain", who: "Jordan Lee", what: "Said he'd send the signed paperwork Friday. Due today." },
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
  const [done, setDone] = useState<Set<string>>(new Set());
  const hovering = useRef(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersLessMotion()) return;
    let visible = true;
    const io = new IntersectionObserver((e) => (visible = e.some((x) => x.isIntersecting)));
    if (ref.current) io.observe(ref.current);
    const id = window.setInterval(() => {
      if (!visible || document.hidden || hovering.current) return;
      setStart((s) => (s - 1 + ROWS.length) % ROWS.length);
      setTick((t) => t + 1);
    }, 3600);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, []);
  const rows = [0, 1, 2].map((i) => ROWS[(start + i) % ROWS.length]);
  const toggle = (key: string) =>
    setDone((d) => {
      const n = new Set(d);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  return (
    <div
      ref={ref}
      onPointerEnter={() => (hovering.current = true)}
      onPointerLeave={() => (hovering.current = false)}
      className="rise rounded-3xl border border-line bg-card p-7 shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_30px_60px_-30px_rgba(255,255,255,0.12)] sm:p-9"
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
        <p className="text-xs text-faint">Illustrative example · tap a row</p>
      </div>
      <ul className="mt-5 flex min-h-[15.5rem] flex-col gap-4 text-[15px] leading-relaxed" aria-live="off">
        {rows.map((r, i) => {
          const key = `${r.who}-${r.tag}`;
          const isDone = done.has(key);
          return (
            <li key={`${tick}-${i}`} className={i === 0 && tick > 0 ? "slot-in" : ""}>
              <button
                type="button"
                onClick={() => toggle(key)}
                aria-pressed={isDone}
                className={`block w-full rounded-xl text-left transition-opacity duration-300 hover:bg-soft ${isDone ? "opacity-45" : ""}`}
              >
                <span className={`mr-2 rounded-full px-2 py-0.5 align-middle text-[11px] font-medium ${isDone ? tagClass.done : tagClass[r.tone]}`}>
                  {isDone ? "Done ✓" : r.tag}
                </span>
                <span className="font-semibold">{r.who}</span>
                <span className={`block text-muted ${isDone ? "line-through" : ""}`}>{r.what}</span>
              </button>
            </li>
          );
        })}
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
