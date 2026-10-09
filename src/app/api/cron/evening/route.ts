export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { sendStreakReminders } from "@/lib/reminders";

// GET /api/cron/evening — Vercel Cron, daily 7pm IST (13:30 UTC).
// Streak keeper: nudge users with a live streak who haven't recorded today.
// Protected by CRON_SECRET (Vercel sends it as a Bearer header automatically).
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) {
    console.error("[cron] CRON_SECRET is missing or weak; refusing request.");
    return NextResponse.json({error:"Cron unavailable."},{status:503});
  }
  const auth=req.headers.get("authorization")||"";
  if(auth!==`Bearer ${secret}`)return NextResponse.json({error:"Unauthorized"},{status:401});
  const streaks = await sendStreakReminders();
  return NextResponse.json({ ok: true, run: "evening", sent: { streaks }, ts: new Date().toISOString() });
}
