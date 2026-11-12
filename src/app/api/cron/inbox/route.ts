import { NextResponse } from "next/server";
import { appEnabled } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { processPending } from "@/lib/inbox/process";
import { syncAllMicrosoft } from "@/lib/inbox/microsoft-sync";
import { lastFullWeek } from "@/lib/inbox/digest";
import { sendDigest } from "@/lib/inbox/send-digest";
import { runHealthCheck } from "@/lib/inbox/health-check";
import { purgeExpired } from "@/lib/inbox/retention-job";
import { pausedOwnerIds } from "@/lib/inbox/access";
import { sendUrgentAlerts } from "@/lib/inbox/urgent";

export const maxDuration = 300;

// A problem with alerts must never stop mail from being read and sorted.
async function alertsSafely() {
  try {
    return await sendUrgentAlerts();
  } catch (err) {
    console.error("Urgent alerts failed:", err instanceof Error ? err.message : "unknown error");
    return null;
  }
}

// Called by Vercel Cron (see vercel.json). Vercel sends the CRON_SECRET as a
// bearer token; anything else is refused.
//   ?job=sync     read new mail from connected Microsoft mailboxes, then sort it
//   ?job=process  safety net: sort anything still waiting
//   ?job=digest   Monday morning: send last week's update to every inbox owner
//   ?job=health   every 15 minutes: email the administrator if something is wrong
//   ?job=retention  daily: delete summaries older than each owner chose to keep
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // The Tapd In app is switched off: the schedule keeps calling, and nothing is read, sorted, or emailed.
  if (!appEnabled()) return NextResponse.json({ disabled: true });

  const job = new URL(request.url).searchParams.get("job");

  if (job === "sync") {
    const synced = await syncAllMicrosoft();
    const sorted = await processPending(50);
    const urgent = await alertsSafely();
    return NextResponse.json({ synced, sorted, urgent });
  }

  if (job === "process") {
    const sorted = await processPending(50);
    return NextResponse.json({ ...sorted, urgent: await alertsSafely() });
  }

  if (job === "digest") {
    await syncAllMicrosoft();
    await processPending(50);
    const week = lastFullWeek(Date.now());
    const supabase = createAdminClient();
    const { data: owners } = await supabase.from("users").select("id").eq("inbox_enabled", true);
    const results: Record<string, number> = { sent: 0, "already-sent": 0, failed: 0 };
    const paused = await pausedOwnerIds((owners ?? []).map((o) => o.id));
    for (const owner of owners ?? []) {
      if (paused.has(owner.id)) continue;
      results[await sendDigest(owner.id, week, week.weekStart)]++;
    }
    return NextResponse.json(results);
  }

  if (job === "health") {
    return NextResponse.json(await runHealthCheck());
  }

  if (job === "retention") {
    return NextResponse.json(await purgeExpired());
  }

  return NextResponse.json({ error: "Unknown job" }, { status: 400 });
}
