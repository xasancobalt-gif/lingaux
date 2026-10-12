export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { sendReviewUnlockedReminders, sendCourseNudgeReminders, sendWeeklyRecaps } from "@/lib/reminders";

// GET /api/cron/morning — Vercel Cron, daily 8am IST (2:30 UTC).
// Review-unlocked catch-up + course nudges + weekly recap (Sundays).
// Protected by CRON_SECRET (Vercel sends it as a Bearer header automatically).
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) {
    console.error("[cron] CRON_SECRET is missing or weak; refusing request.");
    return NextResponse.json({error:"Cron unavailable."},{status:503});
  }
  const auth=req.headers.get("authorization")||"";
  if(auth!==`Bearer ${secret}`)return NextResponse.json({error:"Unauthorized"},{status:401});
  const [reviews, courses, recaps] = await Promise.all([
    sendReviewUnlockedReminders(),
    sendCourseNudgeReminders(),
    sendWeeklyRecaps(),
  ]);
  return NextResponse.json({ ok: true, run: "morning", sent: { reviews, courses, recaps }, ts: new Date().toISOString() });
}
