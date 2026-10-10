export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasAtLeast, effectiveAccessTier } from "@/lib/plans";

// GET /api/courses/lesson?lessonId=... — on-demand lesson content.
// Gated: free lessons (free course or order<=3) open for everyone; the rest
// require Pro. Keeping bodies out of the catalog response prevents content
// leaks AND keeps that payload tiny.
export async function GET(req: NextRequest) {
  const lessonId = req.nextUrl.searchParams.get("lessonId") || "";
  if (!lessonId) return NextResponse.json({ error: "lessonId required" }, { status: 400 });

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { course: { select: { free: true, minPlan: true, title: true, slug: true } } },
  });
  if (!lesson) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });

  const isFree = lesson.course.free || lesson.order <= 3;
  if (!isFree) {
    const session = await auth().catch(() => null);
    const user = session?.user?.email ? await prisma.user.findUnique({
      where: { email: session.user.email.toLowerCase() },
      select: { plan: true, planExpiresAt: true, lifetimeAccess: true },
    }) : null;
    const plan = user ? effectiveAccessTier(user.plan, user.planExpiresAt, user.lifetimeAccess) : "free";
    const allowed = lesson.course.minPlan === "plus" ? hasAtLeast(plan, "plus") : hasAtLeast(plan, "pro");
    if (!allowed) {
      return NextResponse.json({
        error: lesson.course.minPlan === "pro" ? "Pro required" : "Plus or higher required",
        code: "PAYWALL",
        requiredPlan: lesson.course.minPlan,
      }, { status: 402 });
    }
  }

  return NextResponse.json({
    lesson: {
      id: lesson.id,
      order: lesson.order,
      title: lesson.title,
      body: lesson.body,
      drill: lesson.drill,
      videoUrl: lesson.videoUrl,
      minutes: lesson.minutes,
      courseTitle: lesson.course.title,
      courseSlug: lesson.course.slug,
    },
  });
}
