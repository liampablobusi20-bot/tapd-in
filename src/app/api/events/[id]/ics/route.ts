import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildIcs, cleanEvent } from "@/lib/inbox/events";

// The "Add to calendar" button posts here. It sends back a calendar file for that one event, which the
// phone or computer opens in the owner's own calendar. Nothing is added unless they tap Add there.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Read as the signed-in person, so another account's message can never be fetched.
  const { data: row } = await supabase
    .from("inbox_messages")
    .select("id, event_title, event_start, event_end, summary, sender_name")
    .eq("id", id)
    .maybeSingle();
  if (!row?.event_title || !row.event_start) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const event = cleanEvent({ title: row.event_title, start: row.event_start, end: row.event_end }, Date.now());
  // An event whose date has since passed by more than a day can no longer be added.
  if (!event) return NextResponse.json({ error: "That event is no longer valid." }, { status: 410 });

  const file = buildIcs({ id: row.id, title: event.title, start: event.start, end: event.end, note: row.summary });
  await createAdminClient().from("inbox_messages").update({ event_status: "added" }).eq("id", row.id).eq("owner_id", user.id);

  return new NextResponse(file, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // Inline lets an iPhone offer "Add to Calendar" straight away; computers save the file.
      "Content-Disposition": 'inline; filename="tapd-in-event.ics"',
      "Cache-Control": "no-store",
    },
  });
}
