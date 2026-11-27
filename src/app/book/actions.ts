"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { BOOKING, isValidTimeZone, openSlots, slotEnd } from "@/lib/booking/schedule";
import { notifyBooking, type Booking } from "@/lib/booking/notify";
import { takenSlots } from "@/lib/booking/store";

export type BookState =
  | { status: "idle" }
  | { status: "error"; message: string; field?: string }
  | { status: "booked"; startsAt: string; email: string; meeting: "phone" | "video"; phone: string | null };

const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// US numbers become +1XXXXXXXXXX; anything else with a + is kept as typed digits.
function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  const just = digits.replace(/\+/g, "");
  if (just.length === 10) return `+1${just}`;
  if (just.length === 11 && just.startsWith("1")) return `+${just}`;
  if (digits.startsWith("+") && just.length >= 8 && just.length <= 15) return `+${just}`;
  return null;
}

export async function bookCall(_prev: BookState, form: FormData): Promise<BookState> {
  // Bots fill every field, people never see this one.
  if (clean(form.get("company_website"), 200)) return { status: "error", message: "Something went wrong. Please try again." };

  const startsAt = clean(form.get("slot"), 40);
  const name = clean(form.get("name"), 100);
  const business = clean(form.get("business"), 150);
  const email = clean(form.get("email"), 200).toLowerCase();
  const phoneRaw = clean(form.get("phone"), 40);
  const meeting = form.get("meeting") === "video" ? "video" : "phone";
  const notes = String(form.get("notes") ?? "").trim().slice(0, 1500) || null;
  const heardFrom = clean(form.get("heard_from"), 200) || null;
  const tzRaw = clean(form.get("time_zone"), 60);
  const timeZone = tzRaw && isValidTimeZone(tzRaw) ? tzRaw : BOOKING.timeZone;

  if (!startsAt) return { status: "error", message: "Pick a time first." };
  if (!name) return { status: "error", message: "Please add your name.", field: "name" };
  if (!business) return { status: "error", message: "Please add your business name.", field: "business" };
  if (!EMAIL.test(email)) return { status: "error", message: "That email doesn't look right.", field: "email" };
  const phone = phoneRaw ? normalizePhone(phoneRaw) : null;
  if (phoneRaw && !phone) return { status: "error", message: "That phone number doesn't look right.", field: "phone" };
  if (meeting === "phone" && !phone) return { status: "error", message: "Add a phone number so we can call you, or choose a video call.", field: "phone" };

  const taken = await takenSlots();
  if (!taken) return { status: "error", message: "Booking is having trouble right now. Please try again in a minute." };
  const iso = (() => {
    const d = new Date(startsAt);
    return Number.isNaN(d.getTime()) ? "" : d.toISOString();
  })();
  if (!openSlots(new Date(), taken).includes(iso)) {
    return { status: "error", message: "Sorry, that time was just taken or is no longer available. Please pick another." };
  }

  const db = createAdminClient();
  // Light abuse limits: one upcoming call per email, and at most 10 new bookings an hour overall.
  const [{ count: mine }, { count: lastHour }] = await Promise.all([
    db.from("bookings").select("id", { count: "exact", head: true }).eq("status", "booked").eq("email", email).gte("starts_at", new Date().toISOString()),
    db.from("bookings").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 3600_000).toISOString()),
  ]);
  if ((mine ?? 0) >= 1) {
    return { status: "error", message: "You already have a call booked with us. Reply to your confirmation email if you need a different time." };
  }
  if ((lastHour ?? 0) >= 10) return { status: "error", message: "Booking is busy right now. Please try again shortly." };

  const { data, error } = await db
    .from("bookings")
    .insert({ starts_at: iso, ends_at: slotEnd(iso), name, business, email, phone, meeting, notes, heard_from: heardFrom, time_zone: timeZone })
    .select("id, starts_at, name, business, email, phone, meeting, notes, heard_from, time_zone")
    .single();
  if (error) {
    if (error.code === "23505") return { status: "error", message: "Sorry, someone just booked that time. Please pick another." };
    console.error("booking insert failed:", error.message);
    return { status: "error", message: "Booking is having trouble right now. Please try again in a minute." };
  }

  const booking = { ...data, starts_at: new Date(data.starts_at).toISOString() } as Booking;
  const sent = await notifyBooking(booking);
  if (!sent.texts && !sent.emails) console.error("booking saved but no team alert went out:", booking.id);

  return { status: "booked", startsAt: booking.starts_at, email, meeting, phone };
}
