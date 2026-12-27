import type { FactMessage } from "@/lib/inbox/person-facts";

// Made-up people for looking at the screens on this computer.
const ago = (now: number, days: number) => new Date(now - days * 86_400_000).toISOString();
const soon = (now: number, days: number, time: string) => `${new Date(now + days * 86_400_000 - 7 * 3_600_000).toISOString().slice(0, 10)}T${time}`;

export function sample(now: number): Record<string, { name: string; contact: string; messages: FactMessage[] }> {
  return {
    "dana ruiz": {
      name: "Dana Ruiz",
      contact: "(520) 555-0123",
      messages: [
        { id: "1", source: "sms", received_at: ago(now, 0.1), needs_reply: true, summary: "Asks to meet at 12:45 to walk the yard, and gives the address.", details: { items: [], address: "418 E Palm St", tag: "Meeting" }, event_title: "Meeting with Dana", event_start: soon(now, 2, "12:45"), event_status: "suggested" },
        { id: "2", source: "sms", received_at: ago(now, 1), summary: "Asked for 3 bags of mulch for the front beds and said $100 is fine.", details: { items: [{ label: "3 bags of mulch", amount: 100 }], address: null, tag: "Mulch" } },
        { id: "3", source: "sms", received_at: ago(now, 4), summary: "Asked whether the back patio can be done while you're there. No price yet.", details: { items: [{ label: "Back patio", amount: null }], address: null } },
      ],
    },
    "marcus lee": {
      name: "Marcus Lee",
      contact: "(520) 555-0144",
      messages: [{ id: "4", source: "sms", received_at: ago(now, 0.5), summary: "Quoted $100 to deliver the gravel.", details: { items: [{ label: "Gravel delivery", amount: 100 }], address: null, tag: "Quote" } }],
    },
    "sam ortiz": {
      name: "Sam Ortiz",
      contact: "(520) 555-0188",
      // An older message, sorted before tags existed: its tab comes from the note.
      messages: [{ id: "5", source: "sms", received_at: ago(now, 9), summary: "Quoted $50 to haul the old pavers away.", details: null }],
    },
  };
}
