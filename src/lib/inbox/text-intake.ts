// Deciding what happens to a text that reaches the server. Pure, so the privacy promise
// (nothing about a text from someone not on the list is ever kept) can be tested.

import { normalizeHandle } from "@/lib/inbox/texts";

export type TextsMode = "private" | "easy";

// "store": keep it and summarize it. "drop": throw it away before anything is saved.
// Someone on the list is always kept. Anyone else is dropped when the account is in easy mode
// (the phone sends every text) or when the phone asked for the list to be checked (?v=2).
// In private mode the phone has already chosen whose texts to send, so they're trusted.
export function intakeDecision(opts: { mode: TextsMode; phoneAskedForCheck: boolean; onList: boolean }): "store" | "drop" {
  if (opts.onList) return "store";
  return opts.mode === "easy" || opts.phoneAskedForCheck ? "drop" : "store";
}

// The sender's address as a phone number or email, from whichever field has it. A plain name
// has no address, so it can't be matched to anyone on the list.
export function senderHandle(number: string, from: string): string | null {
  return normalizeHandle(number) ?? normalizeHandle(from);
}

// Some senders arrive as a name only (a text notification shows the contact's name, not their number).
// A name matches a person on the list when it is the same name, ignoring capitals and extra spaces.
export type ListedPerson = { name: string; handle: string };

function normalizeName(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

// The person on the owner's list this text is from, or null. A phone number or email is matched first;
// then the name. Nothing is guessed: a different spelling is not a match.
export function matchListedPerson(people: ListedPerson[], number: string, from: string): ListedPerson | null {
  const handle = senderHandle(number, from);
  if (handle) {
    const byHandle = people.find((p) => p.handle === handle);
    if (byHandle) return byHandle;
  }
  const name = normalizeName(from);
  if (!name) return null;
  return people.find((p) => normalizeName(p.name) === name) ?? null;
}
