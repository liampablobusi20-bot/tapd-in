import { createAdminClient } from "@/lib/supabase/admin";

// Booked slots from now on, as ISO strings. Null if the database can't be reached.
export async function takenSlots(): Promise<Set<string> | null> {
  const { data, error } = await createAdminClient()
    .from("bookings")
    .select("starts_at")
    .eq("status", "booked")
    .gte("starts_at", new Date().toISOString());
  if (error) {
    console.error("bookings read failed:", error.message);
    return null;
  }
  return new Set(data.map((r) => new Date(r.starts_at).toISOString()));
}
