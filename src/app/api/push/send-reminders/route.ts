import { NextRequest, NextResponse } from "next/server";
import { listUsersWithPendingTasksToday } from "@/lib/repo";
import { notifyUser, isPushConfigured } from "@/lib/webPush";

/**
 * Sends a "you have N tasks today" push to every student with pending
 * tasks for today. Meant to be hit once a day by Vercel Cron (see
 * vercel.json) — protected by CRON_SECRET so it can't be triggered by
 * anyone who finds the URL.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const provided = req.headers.get("authorization")?.replace("Bearer ", "");
  if (secret && provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isPushConfigured()) {
    return NextResponse.json({ sent: 0, note: "Push not configured (VAPID keys missing) — nothing sent." });
  }

  const users = await listUsersWithPendingTasksToday();
  let sent = 0;
  for (const u of users) {
    await notifyUser(u.userId, {
      title: "Today's study plan",
      body: `You have ${u.taskCount} task${u.taskCount === 1 ? "" : "s"} scheduled today.`,
      url: "/today",
    });
    sent++;
  }

  return NextResponse.json({ sent });
}
