"use server";

import Anthropic from "@anthropic-ai/sdk";
import { askModel, type Note } from "@/lib/inbox/assistant";
import type { AskResult } from "@/lib/actions/assistant";
import { sample } from "./sample";

// The assistant over the made-up people, for this computer only. It does nothing on the live site.
export async function sampleAsk(question: string, onlyPerson?: string): Promise<AskResult> {
  if (process.env.NODE_ENV === "production") return { ok: false, error: "Not available." };
  const notes: Note[] = Object.entries(sample(Date.now()))
    .filter(([key]) => !onlyPerson || key === onlyPerson)
    .flatMap(([key, p]) =>
      p.messages.map((m) => ({
        personKey: key,
        person: p.name,
        at: m.received_at,
        source: m.source,
        summary: m.summary ?? "",
        waiting: Boolean(m.needs_reply),
        promise: null,
        details: m.details ?? null,
        meeting: m.event_title && m.event_start ? { title: m.event_title, start: m.event_start } : null,
      }))
    );
  const answer = await askModel(new Anthropic(), String(question).slice(0, 500), notes, new Date().toISOString());
  if (answer) return { ok: true, ...answer };
  // No working AI key here: a fixed example, so the layout can still be seen. Labeled so it isn't taken for real.
  return {
    ok: true,
    answer: "EXAMPLE ONLY, not from the AI (the AI key on this computer doesn't work). The real answer goes here.",
    sheet: {
      title: "Expense sheet",
      rows: [
        { person: "Marcus Lee", label: "Gravel delivery", amount: 100, date: "Dec 26" },
        { person: "Sam Ortiz", label: "Haul old pavers", amount: 50, date: "Dec 17" },
      ],
    },
    open: null,
    go: false,
  };
}
