import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

// ============================================================================
// LINGAUX reminder engine — daily catch-up emails via Gmail SMTP.
// Morning (8am IST): review-unlocked + course nudge + weekly recap (Sundays)
// Evening (7pm IST): streak keeper
// Dedupe: ReminderLog (userId, type, day) — one email per type per day.
// Opt-in: User.reminderOptIn (default true) — toggle lives in Profile.
// ============================================================================

export function istToday(): string {
  const d = new Date(Date.now() + 5.5 * 3600 * 1000); // IST = UTC+5:30
  return d.toISOString().slice(0, 10);
}

function isSundayIST(): boolean {
  return new Date(Date.now() + 5.5 * 3600 * 1000).getUTCDay() === 0;
}

async function alreadySent(userId: string, type: string): Promise<boolean> {
  const hit = await prisma.reminderLog.findUnique({
    where: { userId_type_day: { userId, type, day: istToday() } },
  }).catch(() => null);
  return !!hit;
}

async function mark(userId: string, type: string): Promise<void> {
  await prisma.reminderLog.create({ data: { userId, type, day: istToday() } }).catch(() => {});
}

const BRAND = `<div style="color:#888;font-size:12px;margin-top:24px;">— Team LINGAUX<br/>Manage reminders: toggle them off in your Profile. Emails can land in spam — mark us "Not spam" once and we land in your inbox after.</div>`;

// App URL from env — follows the domain (lingaux.online) automatically when
// NEXTAUTH_URL/AUTH_URL are updated in Vercel. No hardcoded links.
const APP_URL = process.env.NEXTAUTH_URL || process.env.AUTH_URL || "https://lingaux.online";

// ===== 1) Review unlocked: recording's 24h lock passed, still unreviewed =====
export async function sendReviewUnlockedReminders(): Promise<number> {
  const since = new Date(Date.now() - 48 * 3600 * 1000);
  const recs = await prisma.recording.findMany({
    where: { reviewUnlockAt: { lte: new Date(), gte: since }, review: null },
    include: { user: { select: { id: true, email: true, name: true, reminderOptIn: true } } },
    take: 200,
    orderBy: { recordedAt: "desc" },
  }).catch(() => []);

  let sent = 0;
  for (const r of recs) {
    const u = r.user as any;
    if (!u?.email || u.reminderOptIn === false) continue;
    if (await alreadySent(u.id, "review_unlocked")) continue;
    try {
      await sendEmail({
        to: u.email!,
        subject: "Your review is ready — the 24h detachment is complete",
        text: `Hi ${u.name || "there"},\n\nYesterday's recording ("${r.topic.slice(0, 60)}") has finished its 24-hour detachment lock. You judge yourself objectively only after a day — the wait is over.\n\nOpen Review now: play it muted (body), listen (fillers), read the transcript (structure). Then fix ONE weakness this week.\n\n${"``"}\nLINGAUX — Speak • Learn • Progress`,
        html: `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">Your review is ready</h1><p>Hi ${u.name || "there"},</p><p>Yesterday's recording has finished its <b>24-hour detachment</b>. The wait is over — you'll judge it objectively now.</p><a href="${APP_URL}/platform?tab=review" style="display:inline-block;padding:14px 32px;background:#fff;color:#000;border-radius:999px;text-decoration:none;font-weight:bold;">Open Review</a>${BRAND}</div>`,
      });
      await mark(u.id, "review_unlocked");
      sent++;
    } catch (e) { console.error("[reminder review]", e); }
  }
  return sent;
}

// ===== 2) Streak keeper: streak >= 2, nothing recorded today (IST) =====
export async function sendStreakReminders(): Promise<number> {
  const users = await prisma.user.findMany({
    where: { reminderOptIn: true, streak: { gte: 2 } },
    select: { id: true, email: true, name: true, streak: true },
    take: 300,
  }).catch(() => []);

  const istDayStart = new Date(Date.now() + 5.5 * 3600 * 1000);
  istDayStart.setUTCHours(0, 0, 0, 0);
  const dayStartUTC = new Date(istDayStart.getTime() - 5.5 * 3600 * 1000);

  let sent = 0;
  for (const u of users) {
    const todayRecs = await prisma.recording.count({ where: { userId: u.id, recordedAt: { gte: dayStartUTC } } }).catch(() => 0);
    if (todayRecs > 0) continue; // already recorded today — no nudge
    if (await alreadySent(u.id, "streak")) continue;
    try {
      await sendEmail({
        to: u.email!,
        subject: `${u.streak}-day streak on the line — record today`,
        text: `Hi ${u.name || "there"},\n\nYour ${u.streak}-day streak is alive — but nothing recorded today yet. Streaks die on day two of silence, not day one.\n\nOne 5-minute impromptu keeps it: open Studio, random topic, camera on. The discomfort is the data.\n\nLINGAUX — Speak • Learn • Progress`,
        html: `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">Your ${u.streak}-day streak is on the line</h1><p>Nothing recorded today yet. Streaks die on day two of silence — not day one.</p><a href="${APP_URL}/platform?tab=studio" style="display:inline-block;padding:14px 32px;background:#fff;color:#000;border-radius:999px;text-decoration:none;font-weight:bold;">Keep the streak — record now</a>${BRAND}</div>`,
      });
      await mark(u.id, "streak");
      sent++;
    } catch (e) { console.error("[reminder streak]", e); }
  }
  return sent;
}

// ===== 3) Course nudge: 3+ lessons done, stalled 4-14 days, course unfinished =====
export async function sendCourseNudgeReminders(): Promise<number> {
  const users = await prisma.user.findMany({
    where: { reminderOptIn: true },
    select: { id: true, email: true, name: true },
    take: 300,
  }).catch(() => []);

  const staleFrom = new Date(Date.now() - 14 * 24 * 3600 * 1000);
  const staleTo = new Date(Date.now() - 4 * 24 * 3600 * 1000);

  let sent = 0;
  for (const u of users) {
    const progress = await prisma.lessonProgress.findMany({
      where: { userId: u.id, doneAt: { gte: staleFrom, lte: staleTo } },
      include: { lesson: { select: { order: true, course: { select: { id: true, title: true, slug: true } } } } },
    }).catch(() => []);
    if (progress.length === 0) continue;

    // Group by course; only nudge if the course isn't finished
    const byCourse = new Map<string, { title: string; slug: string; maxOrder: number; done: number }>();
    for (const p of progress) {
      const c = (p.lesson as any).course;
      const entry = byCourse.get(c.id) || { title: c.title, slug: c.slug, maxOrder: 0, done: 0 };
      entry.maxOrder = Math.max(entry.maxOrder, (p.lesson as any).order);
      entry.done++;
      byCourse.set(c.id, entry);
    }
    const course = byCourse.values().next().value;
    if (!course) continue;
    const totalLessons = await prisma.lesson.count({ where: { courseId: (progress[0].lesson as any).course.id } }).catch(() => 0);
    if (course.maxOrder >= totalLessons) continue; // finished — no nudge
    if (await alreadySent(u.id, "course")) continue;

    try {
      await sendEmail({
        to: u.email!,
        subject: `${course.done} lessons into "${course.title}" — finish what you started`,
        text: `Hi ${u.name || "there"},\n\nYou're ${course.done} lessons into "${course.title}" — the next one takes ~10 minutes. Momentum is the whole game: one lesson today keeps the streak of learning alive.\n\nLINGAUX — Speak • Learn • Progress`,
        html: `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">You're ${course.done} lessons in</h1><p>"${course.title}" — the next lesson takes ~10 minutes. Momentum is the whole game.</p><a href="${APP_URL}/platform?tab=academy" style="display:inline-block;padding:14px 32px;background:#fff;color:#000;border-radius:999px;text-decoration:none;font-weight:bold;">Continue the course</a>${BRAND}</div>`,
      });
      await mark(u.id, "course");
      sent++;
    } catch (e) { console.error("[reminder course]", e); }
  }
  return sent;
}

// ===== 4) Weekly recap: Sundays — activity in the last 7 days =====
export async function sendWeeklyRecaps(): Promise<number> {
  if (!isSundayIST()) return 0;
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const users = await prisma.user.findMany({
    where: { reminderOptIn: true },
    select: { id: true, email: true, name: true, xp: true, level: true },
    take: 300,
  }).catch(() => []);

  let sent = 0;
  for (const u of users) {
    const [recs, games, lessons] = await Promise.all([
      prisma.recording.count({ where: { userId: u.id, recordedAt: { gte: weekAgo } } }).catch(() => 0),
      prisma.gamePlay.count({ where: { userId: u.id, createdAt: { gte: weekAgo } } }).catch(() => 0),
      prisma.lessonProgress.count({ where: { userId: u.id, doneAt: { gte: weekAgo } } }).catch(() => 0),
    ]);
    if (recs + games + lessons === 0) continue; // inactive week — no recap (streak reminder covers them)
    if (await alreadySent(u.id, "recap")) continue;
    try {
      await sendEmail({
        to: u.email!,
        subject: "Your week in LINGAUX — effort over outcome",
        text: `Hi ${u.name || "there"},\n\nThis week: ${recs} recording(s), ${lessons} lesson(s), ${games} game round(s). Level ${u.level} • ${u.xp} XP total.\n\nEffort over outcome — every rep compounds. Keep the loop running.\n\nLINGAUX — Speak • Learn • Progress`,
        html: `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">Your week in LINGAUX</h1><p>${recs} recording(s) • ${lessons} lesson(s) • ${games} game round(s)</p><p>Level ${u.level} • ${u.xp} XP total. Effort over outcome — every rep compounds.</p>${BRAND}</div>`,
      });
      await mark(u.id, "recap");
      sent++;
    } catch (e) { console.error("[reminder recap]", e); }
  }
  return sent;
}
