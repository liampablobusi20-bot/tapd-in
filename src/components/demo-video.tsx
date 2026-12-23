"use client";

// A short animated walkthrough with an AI-generated voice. Each scene has its own audio clip; when one
// ends the next begins, so picture and voice always stay in step. Everything shown is made up.
import { useRef, useState, type ReactNode } from "react";

type Scene = { audio: string; caption: string; view: ReactNode };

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
      tone === "alert" ? "bg-alert-soft text-alert" : tone === "accent" ? "bg-accent-soft text-accent" : "bg-soft text-ink"
    }`}
  >
    {children}
  </span>
);

const SCENES: Scene[] = [
  {
    audio: "/video/scene1.m4a",
    caption: "Hi. This is a quick look at Tapd In, an early tool for small businesses that run on customer texts and emails. Everything you'll see is made up.",
    view: (
      <div className="rise text-center">
        <p className="font-display text-6xl tracking-tight sm:text-8xl">Tapd In</p>
        <p className="mt-4 text-lg text-muted sm:text-2xl">Your customer texts and emails, sorted.</p>
        <p className="mt-8 text-xs text-faint">AI voice · made-up examples</p>
      </div>
    ),
  },
  {
    audio: "/video/scene2.m4a",
    caption:
      "A customer texts at seven at night asking for a quote. A supplier promises a corrected invoice. Someone asks if you can also do one more thing while you're there. By Friday, some of it is buried.",
    view: (
      <div className="flex w-full max-w-md flex-col gap-3">
        <Bubble who="Dana" time="7:02 PM" text="Can you send the revised quote?" delay={0} />
        <Bubble who="Ace Supply" time="Tue" text="I'll send the corrected invoice by Friday." delay={1800} />
        <Bubble who="Sam" time="Wed" text="Can you also add two outlets while you're there?" delay={3600} />
        <p className="slot-in text-center text-sm font-medium text-alert" style={{ animationDelay: "6200ms" }}>
          Friday: which of these did you answer?
        </p>
      </div>
    ),
  },
  {
    audio: "/video/scene3.m4a",
    caption: "With Tapd In, you choose the customers, crew and suppliers whose texts count. Texts from anyone else are never kept.",
    view: (
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-6 shadow-sm">
        <p className="font-display text-2xl tracking-tight">Whose texts count</p>
        <ul className="mt-4 divide-y divide-line text-[15px]">
          {[
            ["Dana Ruiz", "Customer", true],
            ["Marcus Lee", "Crew", true],
            ["Ace Supply", "Supplier", true],
            ["Mom", "Not kept", false],
            ["Group chat", "Not kept", false],
          ].map(([name, role, on], i) => (
            <li key={String(name)} className="slot-in flex items-center justify-between py-3" style={{ animationDelay: `${i * 450}ms` }}>
              <span className={on ? "" : "text-faint line-through"}>{name}</span>
              <span className={on ? "text-accent" : "text-faint"}>{on ? `✓ ${role}` : String(role)}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    audio: "/video/scene4.m4a",
    caption: "Then you get one short list. Who's waiting on you, what's urgent, and who owes you something, with the longest wait first.",
    view: (
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-6 shadow-sm">
        <p className="font-display text-2xl tracking-tight">Ray, here&apos;s your week</p>
        <ul className="mt-4 flex flex-col gap-4 text-[15px] leading-snug">
          <li className="slot-in" style={{ animationDelay: "0ms" }}>
            <Tag tone="alert">Urgent</Tag>
            <b>Marcus Lee</b>
            <span className="block text-muted">The inspection failed. Needs your go-ahead to reschedule.</span>
          </li>
          <li className="slot-in" style={{ animationDelay: "1100ms" }}>
            <Tag tone="accent">Waiting 3 days</Tag>
            <b>Dana Ruiz</b>
            <span className="block text-muted">Asked for the revised quote.</span>
          </li>
          <li className="slot-in" style={{ animationDelay: "2200ms" }}>
            <Tag tone="accent">Waiting 2 days</Tag>
            <b>Sam Ortiz</b>
            <span className="block text-muted">Wants a price to add two outlets.</span>
          </li>
          <li className="slot-in" style={{ animationDelay: "3300ms" }}>
            <Tag>Owed to you</Tag>
            <b>Ace Supply</b>
            <span className="block text-muted">Promised the corrected invoice. 1 day late.</span>
          </li>
        </ul>
      </div>
    ),
  },
  {
    audio: "/video/scene5.m4a",
    caption: "The whole week also arrives in one short email, every Monday.",
    view: (
      <div className="rise w-full max-w-md rounded-3xl border border-line bg-card p-6 shadow-sm">
        <p className="text-xs text-faint">From Tapd In · Monday 7:00 AM</p>
        <p className="mt-2 font-semibold">Your week: 3 waiting on you, 1 owed to you</p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">Urgent first: Marcus Lee, the inspection. Then Dana, Sam and Ace Supply, longest wait first.</p>
      </div>
    ),
  },
  {
    audio: "/video/scene6.m4a",
    caption: "We're early, and looking for a few businesses to try it. If it sounds useful, just reply to my email with a yes or no. Thanks for watching.",
    view: (
      <div className="rise text-center">
        <p className="font-display text-5xl tracking-tight sm:text-7xl">
          Reply <span className="italic text-accent">yes or no.</span>
        </p>
        <p className="mt-6 text-lg text-muted">tapdin.tech</p>
      </div>
    ),
  },
];

export function DemoVideo() {
  const [scene, setScene] = useState(0);
  const [state, setState] = useState<"idle" | "playing" | "paused" | "done" | "blocked">("idle");
  const audio = useRef<HTMLAudioElement>(null);

  // Starts a scene's narration. This is always called straight from a tap or from the previous clip ending,
  // never from an effect, because Safari and iPhones only allow sound when play() comes straight from the tap.
  const playScene = (i: number) => {
    const el = audio.current;
    if (!el) return;
    setScene(i);
    el.src = SCENES[i].audio;
    el.load();
    const p = el.play();
    setState("playing");
    if (p) p.catch(() => setState("blocked"));
  };

  const next = () => {
    if (scene + 1 < SCENES.length) playScene(scene + 1);
    else setState("done");
  };
  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (state === "playing") {
      el.pause();
      setState("paused");
    } else if (state === "paused" || state === "blocked") {
      const p = el.play();
      setState("playing");
      if (p) p.catch(() => setState("blocked"));
    }
  };

  return (
    <div>
      <audio ref={audio} onEnded={next} onError={() => setState("blocked")} preload="auto" playsInline />
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-3xl border border-line bg-soft p-6 sm:p-10">
        <div key={`${scene}-${state === "idle"}`} className="flex w-full items-center justify-center">
          {state === "idle" ? SCENES[0].view : SCENES[scene].view}
        </div>
        {(state === "idle" || state === "done") && (
          <button
            onClick={() => playScene(0)}
            className="absolute inset-0 flex items-center justify-center bg-paper/60 backdrop-blur-[2px]"
            aria-label={state === "idle" ? "Play the video" : "Watch again"}
          >
            <span className="rounded-full bg-ink px-8 py-4 text-base font-medium text-paper">{state === "idle" ? "▶ Play (35 seconds, with sound)" : "↻ Watch again"}</span>
          </button>
        )}
        {state === "blocked" && (
          <button onClick={toggle} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-paper/70 px-6 text-center backdrop-blur-[2px]">
            <span className="rounded-full bg-ink px-8 py-4 text-base font-medium text-paper">▶ Tap to play the sound</span>
            <span className="text-sm text-muted">Your browser paused the sound. Turn your volume up and tap again.</span>
          </button>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex gap-1.5" aria-hidden>
          {SCENES.map((_, i) => (
            <span key={i} className={`h-1.5 w-8 rounded-full ${i <= scene && state !== "idle" ? "bg-ink" : "bg-line"}`} />
          ))}
        </div>
        {(state === "playing" || state === "paused") && (
          <button onClick={toggle} className="text-sm font-medium text-muted hover:text-ink">
            {state === "playing" ? "Pause" : "Resume"}
          </button>
        )}
      </div>
      <p className="mt-5 min-h-[3.5rem] text-center text-[15px] leading-relaxed text-muted">{state === "idle" ? "" : SCENES[scene].caption}</p>
    </div>
  );
}
