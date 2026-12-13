"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { btnPrimary } from "@/components/ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// What the browser can tell us. The server can't know, so it renders "other" and the phone corrects it.
const never = () => () => {};
const device = () => {
  if (window.matchMedia("(display-mode: standalone)").matches) return "installed";
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return "ios";
  return /Android/.test(ua) ? "android" : "other";
};

const HELP = {
  ios: "In Safari, tap the Share button, scroll down, then tap “Add to Home Screen.”",
  android: "Open your browser's menu, then choose “Add to Home screen” or “Install app.”",
  other: "Open tapdin.tech on your phone to add it to your home screen. On a computer, look for “Install” in your browser's menu.",
};

export function AddToHomeScreenButton() {
  const platform = useSyncExternalStore(never, device, () => "other" as const);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [added, setAdded] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Android and desktop Chrome offer a one-tap install; keep hold of the offer until the button is pressed.
  useEffect(() => {
    function onOffer(e: Event) {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    }
    function onInstalled() {
      setAdded(true);
      setInstallEvent(null);
    }
    window.addEventListener("beforeinstallprompt", onOffer);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onOffer);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!showHelp) return;
    function onClickAway(e: MouseEvent) {
      if (!box.current?.contains(e.target as Node)) setShowHelp(false);
    }
    document.addEventListener("mousedown", onClickAway);
    return () => document.removeEventListener("mousedown", onClickAway);
  }, [showHelp]);

  async function handleClick() {
    if (!installEvent) {
      setShowHelp((v) => !v);
      return;
    }
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === "accepted") setAdded(true);
    setInstallEvent(null);
  }

  if (added || platform === "installed") {
    return <p className="text-sm text-muted">Tapd In is on your home screen.</p>;
  }

  return (
    <div ref={box} className="relative inline-block">
      <button type="button" onClick={handleClick} className={btnPrimary} aria-expanded={showHelp}>
        Add to Home Screen
      </button>
      {showHelp && !installEvent && (
        <div role="status" className="absolute left-0 top-full z-50 mt-3 w-64 rounded-2xl bg-ink px-4 py-3 text-sm leading-relaxed text-white shadow-lg">
          <div className="absolute -top-1.5 left-6 h-3 w-3 rotate-45 bg-ink" />
          <p className="relative">{HELP[platform]}</p>
        </div>
      )}
    </div>
  );
}
