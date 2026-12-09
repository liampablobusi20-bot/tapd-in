import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";
import { SITE } from "@/lib/site";

// The reliable timer for outreach: Vercel Cron (see vercel.json) calls this on weekday mornings, and it asks
// GitHub to run the private sender. The sender itself enforces the sending window, holidays and daily caps,
// so calling it more than once a day is harmless. This does not depend on the Tapd In app switch.
const WORKFLOW = "https://api.github.com/repos/liampablobusi20-bot/tapdin-outreach/actions/workflows/send.yml/dispatches";

async function start(token: string): Promise<string | null> {
  let problem = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(WORKFLOW, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: JSON.stringify({ ref: "main", inputs: { mode: "send" } }),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) return null;
      problem = `GitHub answered ${res.status}`;
    } catch (err) {
      problem = err instanceof Error ? err.message : "network error";
    }
    await new Promise((resolve) => setTimeout(resolve, 5_000));
  }
  return problem;
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = process.env.OUTREACH_GITHUB_TOKEN;
  const problem = token ? await start(token) : "OUTREACH_GITHUB_TOKEN is not set";
  if (!problem) return NextResponse.json({ started: true });

  console.error("Outreach timer failed:", problem);
  await sendEmail(
    SITE.contactEmail,
    "Outreach did not start",
    `The timer could not start today's outreach emails: ${problem}.\n\nIf this says 401 or 403, the GitHub access key has expired or lost its permission.`,
  );
  return NextResponse.json({ started: false, problem }, { status: 502 });
}
