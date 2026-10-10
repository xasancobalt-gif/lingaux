export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasAtLeast, effectiveAccessTier } from "@/lib/plans";

export async function GET() {
  const courses = await prisma.course.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    include: {
      items: { orderBy: { order: "asc" }, select: { id: true, order: true, title: true, minutes: true, free: true } },
    },
  });

  // Per-user progress + current access tier.
  let done: string[] = [];
  let userTier = "free";
  const session = await auth().catch(() => null);
  if (session?.user?.email) {
    const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() }, select: { id: true, plan: true, planExpiresAt: true, lifetimeAccess: true } }).catch(() => null);
    if (user) {
      userTier = effectiveAccessTier(user.plan, user.planExpiresAt, user.lifetimeAccess);
      const rows = await prisma.lessonProgress.findMany({ where: { userId: user.id }, select: { lessonId: true } }).catch(() => []);
      done = rows.map((r) => r.lessonId);
    }
  }

  const canOpenCourse = (minPlan: string, free: boolean) =>
    free || minPlan === "free" || (minPlan === "plus" ? hasAtLeast(userTier, "plus") : hasAtLeast(userTier, "pro"));

  const out = courses.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    track: c.track,
    lessons: c.lessons,
    duration: c.duration,
    free: c.free,
    minPlan: c.minPlan,
    locked: !canOpenCourse(c.minPlan, c.free),
    image: c.image,
    description: c.description,
    items: c.items.map((l) => ({
      ...l,
      free: c.free || l.order <= 3,
      locked: !(c.free || l.order <= 3) && !canOpenCourse(c.minPlan, c.free),
    })),
    doneLessonIds: done.filter((d) => c.items.some((l) => l.id === d)),
  }));

  return NextResponse.json({ courses: out });
}
