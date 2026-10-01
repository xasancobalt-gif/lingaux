export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getBootstrapSuperAdminEmails } from "@/lib/admin";

// GET /api/debug/auth — ADMIN-ONLY self-diagnosis (no secrets returned).
// 403 for everyone else; unauthenticated callers get 401. (Production hardening:
// config details are never public — log in as an admin to view.)
export async function GET() {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;
  const email = guard.email!;

  const out: Record<string, any> = { ts: new Date().toISOString(), buildSha: process.env.VERCEL_GIT_COMMIT_SHA || null };

  const maskHost = (u?: string) => {
    if (!u) return null;
    try {
      const p = new URL(u.replace(/^[a-z]+:\/\//i, "postgresql://"));
      return { user: p.username || null, host: p.hostname, port: p.port || 5432 };
    } catch { return { raw: "unparseable" }; }
  };

  out.env = {
    DATABASE_URL: maskHost(process.env.DATABASE_URL),
    DIRECT_URL: maskHost(process.env.DIRECT_URL),
    AUTH_URL: process.env.AUTH_URL || null,
    AUTH_SECRET_set: !!process.env.AUTH_SECRET,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || null,
    SUPER_ADMIN_EMAILS: getBootstrapSuperAdminEmails().length + " bootstrap configured",
    host: process.env.VERCEL_ENV ? `vercel(${process.env.VERCEL_ENV})` : "local",
    isAdminOf: (globalThis as any).__remoteEmail ? false : undefined,
  };

  // 2) Live DB ping
  try {
    const { prisma } = await import("@/lib/prisma");
    const r = await prisma.$queryRaw`SELECT 1 as ok`;
    out.db = { ok: true, result: r };
  } catch (e: any) {
    out.db = { ok: false, code: e?.code || "", message: ((e?.message || "") + "").slice(0, 400) };
  }

  // 3) Count users (proves DB has data + connect works from Vercel)
  if (out.db?.ok) {
    try {
      const { prisma } = await import("@/lib/prisma");
      out.db.userCount = await prisma.user.count();
    } catch { out.db.userCount = "n/a"; }
  }

  // 3b) Schema check — do the auth-critical tables/columns exist on THIS DB?
  if (out.db?.ok) {
    try {
      const { prisma } = await import("@/lib/prisma");
      const schema: any[] = await prisma.$queryRawUnsafe(
        `SELECT table_name, column_name FROM information_schema.columns
         WHERE table_schema='public' AND (
           (table_name='User' AND column_name IN ('sessionVersion','planExpiresAt','lifetimeAccess'))
           OR (table_name='Subscription' AND column_name IN ('billingPeriod','coinsApplied'))
           OR (table_name='Course' AND column_name='minPlan')
           OR table_name='PasswordResetToken'
         ) ORDER BY table_name`
      );
      out.db.schema = {
        hasSessionVersion: schema.some((r: any) => r.table_name === "User" && r.column_name === "sessionVersion"),
        hasPlanExpiresAt: schema.some((r: any) => r.table_name === "User" && r.column_name === "planExpiresAt"),
        hasLifetimeAccess: schema.some((r: any) => r.table_name === "User" && r.column_name === "lifetimeAccess"),
        hasBillingPeriod: schema.some((r: any) => r.table_name === "Subscription" && r.column_name === "billingPeriod"),
        hasCoinsApplied: schema.some((r: any) => r.table_name === "Subscription" && r.column_name === "coinsApplied"),
        hasCourseMinPlan: schema.some((r: any) => r.table_name === "Course" && r.column_name === "minPlan"),
        resetTableCols: schema.filter((r: any) => r.table_name === "PasswordResetToken").map((r: any) => r.column_name),
      };
    } catch (e: any) {
      out.db.schema = { error: ((e?.message || "") + "").slice(0, 200) };
    }
  }

  // 4) Auth config sanity (no secrets)
  out.auth = {
    strategy: "jwt",
    adapter: "prisma",
    providers: ["credentials", ...(process.env.GOOGLE_CLIENT_ID ? ["google"] : []), ...(process.env.APPLE_CLIENT_ID ? ["apple"] : []), ...(process.env.LINKEDIN_CLIENT_ID ? ["linkedin"] : [])],
    signInPath: "/api/auth/callback/credentials registered: true",
  };

  out.adminCheck = {
    currentRole: guard.user?.role || null,
    bootstrapSuperAdmins: getBootstrapSuperAdminEmails().length,
    envVarListHint: "set SUPER_ADMIN_EMAILS only for bootstrap owners; assign normal staff roles from /admin",
  };

  // 5) Payment config sanity (booleans only — NO secrets)
  out.payments = {
    cashfree: !!process.env.CASHFREE_APP_ID && !!process.env.CASHFREE_SECRET_KEY,
    cashfreeEnv: process.env.CASHFREE_ENV || "unset",
    razorpay: !!process.env.RAZORPAY_KEY_ID,
    paypal: !!process.env.PAYPAL_CLIENT_ID && !!process.env.PAYPAL_SECRET,
    paypalWebhookVerification: !!process.env.PAYPAL_WEBHOOK_ID,
    paypalLifetimeUsdConfigured: !!process.env.PAYPAL_LIFETIME_USD,
  };

  // 5b) Storage (avatars + recordings) — booleans only, NO keys returned
  out.storage = {
    urlSet: !!process.env.SUPABASE_URL,
    serviceSet: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    urlProjectRef: (() => { try { return new URL(process.env.SUPABASE_URL || "").hostname.split(".")[0]; } catch { return null; } })(),
    geminiSet: !!process.env.GEMINI_API_KEY,
    paytmSet: !!process.env.PAYTM_MID && !!process.env.PAYTM_KEY_SECRET,
    paytmEnv: process.env.PAYTM_ENV || "unset",
  };
  if (out.storage.urlSet && out.storage.serviceSet) {
    try {
      const { supabaseAdmin } = await import("@/lib/supabase");
      const buckets = await supabaseAdmin!.storage.listBuckets();
      const names = (buckets.data || []).map((b: any) => b.name);
      out.storage.allBuckets = names;
      out.storage.bucketRecordings = { exists: names.includes("recordings"), public: (buckets.data?.find((b: any) => b.name === "recordings") as any)?.public ?? null };
    } catch (e: any) {
      out.storage.bucketRecordings = { error: ((e?.message || "") + "").slice(0, 120) };
    }
  }

  // 6) Full DB audit — table counts + orphans (no sensitive values)
  if (out.db?.ok) {
    try {
      const { prisma } = await import("@/lib/prisma");
      const counts: Record<string, any> = {};
      for (const t of ["User","Recording","Review","CommunityPost","Comment","Subscription","Referral","CoinTransaction","Ticket","Product","Course","Lesson","LessonProgress","EmailOtp","PasswordResetToken","PeerQueue","PeerSession","PeerMessage","GamePlay"]) {
        try {
          (counts as any)[t] = await (prisma as any)[t.charAt(0).toLowerCase() + t.slice(1)].count();
        } catch { counts[t] = "n/a"; }
      }
      out.audit = { counts };

      // Orphans / integrity (all counts, no data)
      const orphans: Record<string, any> = {};
      try {
        orphans.recordingsNoUser = (await prisma.$queryRawUnsafe(`SELECT count(*)::int AS c FROM "Recording" r LEFT JOIN "User" u ON u.id=r."userId" WHERE u.id IS NULL`) as any[])[0].c;
        orphans.reviewsNoRecording = (await prisma.$queryRawUnsafe(`SELECT count(*)::int AS c FROM "Review" v LEFT JOIN "Recording" r ON r.id=v."recordingId" WHERE r.id IS NULL`) as any[])[0].c;
        orphans.lessonsNoCourse = (await prisma.$queryRawUnsafe(`SELECT count(*)::int AS c FROM "Lesson" l LEFT JOIN "Course" c ON c.id=l."courseId" WHERE c.id IS NULL`) as any[])[0].c;
        orphans.usersNoRefCode = (await prisma.$queryRawUnsafe(`SELECT count(*)::int AS c FROM "User" u WHERE u."referralCode" IS NULL`) as any[])[0].c;
        orphans.expiredLiveOtps = (await prisma.$queryRawUnsafe(`SELECT count(*)::int AS c FROM "EmailOtp" WHERE "usedAt" IS NULL AND "expiresAt" < NOW()`) as any[])[0].c;
      } catch (e: any) {
        orphans.error = ((e?.message || "") + "").slice(0, 200);
      }
      out.audit.orphans = orphans;

      // Course content coverage (lessons per course)
      try {
        const perCourse: any[] = await prisma.$queryRawUnsafe(`SELECT c.slug, count(l.id)::int AS lessons FROM "Course" c LEFT JOIN "Lesson" l ON l."courseId"=c.id GROUP BY c.slug ORDER BY c.slug`);
        out.audit.courses = perCourse;
      } catch {}

      // Lesson v2 content check: expanded sections + videoUrl column present?
      try {
        const check: any[] = await prisma.$queryRawUnsafe(
          `SELECT
             count(*)::int AS withScript,
             (SELECT count(*)::int FROM information_schema.columns WHERE table_name='Lesson' AND column_name='videoUrl') AS hasVideoUrl,
             MAX(length("body")) AS longestBody
           FROM "Lesson" WHERE "body" LIKE '%SCRIPT TO STEAL%'`
        ) as any[];
        out.audit.lessonV2 = { withScriptSection: check[0]?.withscript ?? 0, hasVideoUrlCol: (check[0]?.hasvideourl ?? 0) > 0, longestBodyChars: check[0]?.longestbody ?? 0 };
      } catch (e: any) {
        out.audit.lessonV2 = { error: ((e?.message || "") + "").slice(0, 150) };
      }
    } catch (e: any) {
      out.audit = { error: ((e?.message || "") + "").slice(0, 300) };
    }
  }

  return NextResponse.json(out);
}