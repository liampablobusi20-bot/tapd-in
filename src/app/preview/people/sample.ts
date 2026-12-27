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
        { id: "1", source: "sms", received_at: ago(now, 0.1), needs_reply: true, summary: "Asks to meet at 12:45 to walk the yard, and gives the address.", details: { items: [], address: "418 E Palm St", title: "Walk the front yard" }, event_title: "Meeting with Dana", event_start: soon(now, 2, "12:45"), event_status: "suggested" },
        { id: "2", source: "sms", received_at: ago(now, 1), summary: "Asked for 3 bags of mulch for the front beds and said $100 is fine.", details: { items: [{ label: "3 bags of mulch", amount: 100 }], address: null, title: "Mulch for front beds" } },
        { id: "3", source: "sms", received_at: ago(now, 4), summary: "Asked whether the back patio can be done while you're there. No price yet.", details: { items: [{ label: "Back patio", amount: null }], address: null, title: "Question about back patio" } },
        { id: "6", source: "sms", received_at: ago(now, 5), summary: "Asked which day the monthly subscription payment comes out.", details: { items: [], address: null, title: "Question about subscription payment" } },
        { id: "7", source: "sms", received_at: ago(now, 6), summary: "Asked whether the invoice can go to a Gmail address instead.", details: { items: [], address: null, title: "Question about sending to Gmail" } },
      ],
    },
    "marcus lee": {
      name: "Marcus Lee",
      contact: "(520) 555-0144",
      messages: [{ id: "4", source: "sms", received_at: ago(now, 0.5), summary: "Quoted $100 to deliver the gravel.", details: { items: [{ label: "Gravel delivery", amount: 100 }], address: null, title: "Gravel delivery quote" } }],
    },
    "sam ortiz": {
      name: "Sam Ortiz",
      contact: "(520) 555-0188",
      messages: [{ id: "5", source: "sms", received_at: ago(now, 9), summary: "Quoted $50 to haul the old pavers away.", details: { items: [{ label: "Haul old pavers", amount: 50 }], address: null, title: "Quote to haul pavers" } }],
    },
  };
}
