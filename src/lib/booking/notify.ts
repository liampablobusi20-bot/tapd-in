import { sendEmail } from "@/lib/email";
import { BOOKING, formatSlot, slotEnd, zoneName } from "@/lib/booking/schedule";

// Who hears about a new booking. Set on Vercel (comma-separated):
//   BOOKING_ALERT_PHONES  e.g. +15205550101,+15205550102   (texts via Twilio)
//   BOOKING_ALERT_EMAILS  e.g. liam@...,jacob@...           (emails via Resend)
const list = (v: string | undefined) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export type Booking = {
  id: string;
  starts_at: string;
  name: string;
  business: string;
  email: string;
  phone: string | null;
  meeting: "phone" | "video";
  notes: string | null;
  heard_from: string | null;
  time_zone: string | null;
};

async function sendSms(to: string, body: string): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const service = process.env.TWILIO_MESSAGING_SERVICE_SID;
  if (!sid || !token || !service) {
    console.warn("Twilio env vars not set; skipping booking text");
    return false;
  }
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, MessagingServiceSid: service, Body: body }),
    });
    if (!res.ok) console.error("Twilio booking text failed:", res.status, (await res.text()).slice(0, 300));
    return res.ok;
  } catch (err) {
    console.error("Twilio booking text error:", err);
    return false;
  }
}

// ---------- calendar file ----------
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
const icsTime = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// Lines longer than 75 bytes must be folded (RFC 5545).
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 73) {
    out.push(rest.slice(0, 73));
    rest = " " + rest.slice(73);
  }
  out.push(rest);
  return out.join("\r\n");
}

export function bookingIcs(b: Booking, summary: string, description: string): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Tapd In//Free call//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${b.id}@tapdin.tech`,
    `DTSTAMP:${icsTime(new Date().toISOString())}`,
    `DTSTART:${icsTime(b.starts_at)}`,
    `DTEND:${icsTime(slotEnd(b.starts_at))}`,
    `SUMMARY:${icsText(summary)}`,
    `DESCRIPTION:${icsText(description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

const googleCalLink = (b: Booking, title: string, details: string) =>
  "https://calendar.google.com/calendar/render?" +
  new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${icsTime(b.starts_at)}/${icsTime(slotEnd(b.starts_at))}`,
    details,
  }).toString();

// ---------- messages ----------
const howLine = (b: Booking) =>
  b.meeting === "video" ? "Video call (we'll email a Google Meet link)" : `Phone call to ${b.phone ?? "(no number given)"}`;

export async function notifyBooking(b: Booking): Promise<{ texts: number; emails: number; confirmation: boolean }> {
  const teamTime = `${formatSlot(b.starts_at, BOOKING.timeZone)} (AZ)`;
  const theirZone = b.time_zone || BOOKING.timeZone;
  const theirTime = `${formatSlot(b.starts_at, theirZone)} ${zoneName(theirZone)}`;

  // Text to the team: short, all the essentials.
  const sms = [
    `New Tapd In call booked: ${teamTime}`,
    `${b.name}, ${b.business}`,
    b.meeting === "video" ? `Video call. Send a Meet link to ${b.email}` : `Phone: ${b.phone ?? "none"}`,
    `Email: ${b.email}`,
    b.notes ? `Notes: ${b.notes.slice(0, 200)}${b.notes.length > 200 ? "…" : ""}` : "",
  ].filter(Boolean).join("\n");

  // Email to the team: everything they entered, plus a calendar file.
  const teamBody = [
    `${b.name} from ${b.business} booked a free 20-minute call.`,
    "",
    `When: ${teamTime}  (their time: ${theirTime})`,
    `How: ${howLine(b)}`,
    `Email: ${b.email}`,
    `Phone: ${b.phone || "not given"}`,
    `What they'd like help with: ${b.notes || "not given"}`,
    `How they heard about us: ${b.heard_from || "not given"}`,
    "",
    b.meeting === "video"
      ? "Next step: create a Google Meet link and email it to them before the call."
      : "Next step: decide who's calling and call them at that time.",
    "Reply to this email to answer them directly. The attached file adds the call to your calendar.",
  ].join("\n");

  const teamIcs = bookingIcs(b, `Tapd In call: ${b.name} (${b.business})`, teamBody);
  const phones = list(process.env.BOOKING_ALERT_PHONES);
  const teamEmails = list(process.env.BOOKING_ALERT_EMAILS);

  // Confirmation to the person who booked.
  const replyTo = teamEmails.length ? teamEmails : undefined;
  const confirmBody = [
    `Hi ${b.name.split(" ")[0]},`,
    "",
    `Thanks for booking a free call with Tapd In. You're all set for ${theirTime}.`,
    "",
    b.meeting === "video"
      ? "It's a video call. We'll email you a Google Meet link before we start."
      : `We'll call you at ${b.phone}.`,
    "It's 20 minutes, with no pitch and no obligation. We'll ask how your business runs day to day and where time gets lost.",
    "",
    `Add it to Google Calendar: ${googleCalLink(b, "Free call with Tapd In", "20-minute call with the Tapd In team.")}`,
    "(Or open the attached file to add it to any calendar.)",
    "",
    "Need a different time? Just reply to this email.",
    "",
    "The Tapd In team",
    "tapdin.tech",
  ].join("\n");
  const confirmIcs = bookingIcs(b, "Free call with Tapd In", "20-minute call with the Tapd In team. Reply to the confirmation email to change the time.");
  const asAttachment = (ics: string) => [{ filename: "tapd-in-call.ics", content: Buffer.from(ics).toString("base64"), contentType: "text/calendar" }];

  const results = await Promise.allSettled([
    ...phones.map((p) => sendSms(p, sms)),
    teamEmails.length
      ? sendEmail(teamEmails, `New call booked: ${b.name}, ${b.business}, ${formatSlot(b.starts_at, BOOKING.timeZone)} AZ`, teamBody, {
          replyTo: b.email,
          attachments: asAttachment(teamIcs),
        })
      : Promise.resolve(false),
    sendEmail(b.email, `You're booked: free call with Tapd In, ${theirTime}`, confirmBody, {
      replyTo,
      attachments: asAttachment(confirmIcs),
    }),
  ]);
  const ok = results.map((r) => r.status === "fulfilled" && r.value === true);
  return {
    texts: ok.slice(0, phones.length).filter(Boolean).length,
    emails: ok[phones.length] ? teamEmails.length : 0,
    confirmation: ok[phones.length + 1],
  };
}
