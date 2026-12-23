"use client";

// A short silent walkthrough: six scenes, each with one short line of text, that advance on their own.
// Play/pause, back, next and the progress bars all work. Optional quiet instrumental music (off until tapped).
// Everything shown is made up.
import { useEffect, useRef, useState, type ReactNode } from "react";

const SCENE_MS = 6500;

type Scene = { title: string; text: string; view: ReactNode };

const Bubble = ({ who, time, text, delay }: { who: string; time: string; text: string; delay: number }) => (
  <div className="slot-in rounded-2xl border border-line bg-card p-4 shadow-sm" style={{ animationDelay: `${delay}ms` }}>
    <p className="text-xs text-faint">
      {who} · {time}
    </p>
    <p className="mt-1 text-[15px] leading-snug">{text}</p>
  </div>
);

const Tag = ({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "alert" | "accent" }) => (
  <span
    className={`mr-2 rounded-full px-2 py-0.5 align-middle text-[11px] font-medium ${
      tone === "alert" ? "bg-alert-soft text-alert" : tone === "accent" ? "bg-accent-soft text-ink" : "bg-soft text-ink"
    }`}
  >
    {children}
  </span>
);

const SCENES: Scene[] = [
  {
    title: "Tapd In",
    text: "Your customer texts and emails, sorted into one short list.",
    view: (
      <div className="rise text-center">
        <p className="font-display text-6xl sm:text-8xl">Tapd In</p>
        <p className="mt-6 text-xs text-faint">Every name and message here is made up</p>
      </div>
    ),
  },
  {
    title: "The problem",
    text: "Texts pile up. By Friday, some are buried.",
    view: (
      <div className="flex w-full max-w-md flex-col gap-3">
        <Bubble who="Dana" time="7:02 PM" text="Can you send the revised quote?" delay={0} />
        <Bubble who="Ace Supply" time="Tue" text="I'll send the corrected invoice by Friday." delay={1200} />
        <Bubble who="Sam" time="Wed" text="Can you also add two outlets while you're there?" delay={2400} />
        <p className="slot-in text-center text-sm font-medium text-alert" style={{ animationDelay: "3800ms" }}>
          Friday: which of these did you answer?
        </p>
      </div>
    ),
  },
  {
    title: "You choose who counts",
    text: "Pick your customers, crew and suppliers. Anyone else's texts are thrown away, never saved.",
    view: (
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-6 shadow-sm">
        <p className="font-display text-2xl">Whose texts count</p>
        <ul className="mt-4 divide-y divide-line text-[15px]">
          {(
            [
              ["Dana Ruiz", "Customer", true],
              ["Marcus Lee", "Crew", true],
              ["Ace Supply", "Supplier", true],
              ["Mom", "Not kept", false],
              ["Group chat", "Not kept", false],
            ] as const
          ).map(([name, role, on], i) => (
            <li key={name} className="slot-in flex items-center justify-between py-3" style={{ animationDelay: `${i * 450}ms` }}>
              <span className={on ? "" : "text-faint line-through"}>{name}</span>
              <span className={on ? "text-ink" : "text-faint"}>{on ? `✓ ${role}` : role}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    title: "One short list",
    text: "Who's waiting on you, what's urgent, and who owes you.",
    view: (
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-6 shadow-sm">
        <p className="font-display text-2xl">Ray, here&apos;s your week</p>
        <ul className="mt-4 flex flex-col gap-4 text-[15px] leading-snug">
          <li className="slot-in" style={{ animationDelay: "0ms" }}>
            <Tag tone="alert">Urgent</Tag>
            <b>Marcus Lee</b>
            <span className="block text-muted">The inspection failed. Needs your go-ahead to reschedule.</span>
          </li>
          <li className="slot-in" style={{ animationDelay: "900ms" }}>
            <Tag tone="accent">Waiting 3 days</Tag>
            <b>Dana Ruiz</b>
            <span className="block text-muted">Asked for the revised quote.</span>
          </li>
          <li className="slot-in" style={{ animationDelay: "1800ms" }}>
            <Tag tone="accent">Waiting 2 days</Tag>
            <b>Sam Ortiz</b>
            <span className="block text-muted">Wants a price to add two outlets.</span>
          </li>
          <li className="slot-in" style={{ animationDelay: "2700ms" }}>
            <Tag>Owed to you</Tag>
            <b>Ace Supply</b>
            <span className="block text-muted">Promised the corrected invoice. 1 day late.</span>
          </li>
        </ul>
      </div>
    ),
  },
  {
    title: "Every Monday",
    text: "The same list arrives in one short email.",
    view: (
      <div className="rise w-full max-w-md rounded-3xl border border-line bg-card p-6 shadow-sm">
        <p className="text-xs text-faint">From Tapd In · Monday 7:00 AM</p>
        <p className="mt-2 font-semibold">Your week: 3 waiting on you, 1 owed to you</p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">Urgent first: Marcus Lee, the inspection. Then Dana, Sam and Ace Supply, longest wait first.</p>
      </div>
    ),
  },
  {
    title: "We're early",
    text: "Want to try it? Just reply yes or no to my email.",
    view: (
      <div className="rise text-center">
        <p className="font-display text-5xl sm:text-7xl">
          Reply <span className="hl">yes or no.</span>
        </p>
        <p className="mt-6 text-lg text-muted">tapdin.tech</p>
      </div>
    ),
  },
];

export function DemoVideo() {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [finished, setFinished] = useState(false);
  const [music, setMusic] = useState(false);
  const track = useRef<HTMLAudioElement>(null);

  // Music is only ever started or stopped straight from a tap (browsers, Safari especially, refuse it otherwise).
  const startMusic = () => {
    const el = track.current;
    if (!el) return;
    el.volume = 0.4;
    el.play().then(() => setMusic(true)).catch(() => setMusic(false));
  };
  const stopMusic = () => {
    track.current?.pause();
    setMusic(false);
  };
  const toggleMusic = () => (music ? stopMusic() : startMusic());

  // No auto-advance for people who prefer less motion: they use Back and Next instead.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads a browser setting that is unknown on the server
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing || finished) return;
    const id = window.setTimeout(() => {
      if (scene + 1 < SCENES.length) setScene(scene + 1);
      else {
        setFinished(true);
        setPlaying(false);
        track.current?.pause();
      }
    }, SCENE_MS);
    return () => window.clearTimeout(id);
  }, [scene, playing, finished]);

  const go = (i: number) => {
    setScene(Math.max(0, Math.min(SCENES.length - 1, i)));
    setFinished(false);
  };
  const again = () => {
    setScene(0);
    setFinished(false);
    setPlaying(true);
    if (music) track.current?.play().catch(() => setMusic(false));
  };
  const togglePlay = () => {
    if (finished) return again();
    const next = !playing;
    setPlaying(next);
    if (music) {
      if (next) track.current?.play().catch(() => setMusic(false));
      else track.current?.pause();
    }
  };

  const s = SCENES[scene];
  return (
    <div>
      <audio ref={track} src="/video/music.m4a" loop preload="auto" />
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-3xl border border-line bg-soft p-6 sm:p-10">
        <div key={scene} className="flex w-full items-center justify-center">
          {s.view}
        </div>
        {finished && (
          <button onClick={again} className="absolute inset-0 flex items-center justify-center bg-paper/60 backdrop-blur-[2px]" aria-label="Watch again">
            <span className="rounded-full bg-ink px-8 py-4 text-base font-medium text-paper">↻ Watch again</span>
          </button>
        )}
      </div>

      <div className="mt-4 flex gap-1.5" role="tablist" aria-label="Scenes">
        {SCENES.map((x, i) => (
          <button key={x.title} onClick={() => go(i)} role="tab" aria-selected={i === scene} aria-label={`Scene ${i + 1}: ${x.title}`} className="group h-4 flex-1">
            <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-line">
              <span
                className="absolute inset-y-0 left-0 bg-ink"
                style={
                  i < scene || (i === scene && finished)
                    ? { width: "100%" }
                    : i === scene
                      ? { animation: `fill ${SCENE_MS}ms linear forwards`, animationPlayState: playing ? "running" : "paused" }
                      : { width: "0%" }
                }
              />
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 min-h-[7rem]">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-faint">
          {scene + 1} of {SCENES.length} · {s.title}
        </p>
        <p className="mt-2 font-display text-2xl leading-snug sm:text-3xl">{s.text}</p>
      </div>

      <div className="mt-2 flex items-center gap-4 text-sm font-medium text-muted">
        <button onClick={() => go(scene - 1)} disabled={scene === 0} className="hover:text-ink disabled:opacity-30">
          ← Back
        </button>
        <button onClick={togglePlay} className="hover:text-ink">
          {finished ? "Watch again" : playing ? "Pause" : "Play"}
        </button>
        <button onClick={() => go(scene + 1)} disabled={scene === SCENES.length - 1} className="hover:text-ink disabled:opacity-30">
          Next →
        </button>
        <button onClick={toggleMusic} aria-pressed={music} className="ml-auto rounded-full border border-line px-4 py-1.5 hover:border-ink/40 hover:text-ink">
          {music ? "♪ Music on" : "♪ Music off"}
        </button>
      </div>
    </div>
  );
}
