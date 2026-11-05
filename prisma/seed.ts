import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main(){
  // SECURITY: no hardcoded fallback — if ADMIN_SEED_PASSWORD is missing, a
  // random password is generated and printed ONCE here (seed runs locally).
  // Admins should rotate to a strong password via /forgot-password after.
  const crypto = await import("crypto");
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || crypto.randomBytes(24).toString("base64url");
  const adminHash = await bcrypt.hash(adminPassword, 12);
  if (!process.env.ADMIN_SEED_PASSWORD) {
    console.log(`Generated one-time admin password (rotate it after seeding): ${adminPassword}`);
  }

  // Bootstrap Super Admin only. Additional staff roles are assigned in /admin.
  const ownerEmail = "xasancobalt@gmail.com";
  await prisma.user.upsert({
    where:{ email: ownerEmail },
    update:{ role:"super_admin", plan:"pro" },
    create:{
      email: ownerEmail,
      name: ownerEmail.split("@")[0],
      password: adminHash,
      role: "super_admin",
      plan: "pro",
      xp: 0,
      level: 1,
      streak: 0,
    }
  });
  if (process.env.NODE_ENV !== "production") {
    console.log(`Super Admin ensured: ${ownerEmail}`);
  }

  // NOTE: No demo users, demo recordings, demo posts or demo messages are
  // seeded on purpose — every account must see only its own real data
  // (or an honest empty state). Catalog below is real product content.

  // Courses — LINGAUX Academy (full lesson content from course-content.json).
  // Idempotent: refreshes titles/descriptions and upserts every lesson body,
  // so content edits land on re-seed without duplicating rows.
  const fs = await import("fs");
  const path = await import("path");
  const contentFile = path.join(__dirname, "course-content.json");
  const catalog = JSON.parse(fs.readFileSync(contentFile, "utf-8")) as {
    courses: {
      slug: string; title: string; track: string; free: boolean; duration: string;
      image: string; videoUrl: string | null; description: string;
      lessons: { o: number; t: string; min: number; body: string; drill: string }[];
    }[];
  };

  let lessonCount = 0;
  for (const c of catalog.courses) {
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: { title: c.title, track: c.track, free: c.free, minPlan: c.free ? "free" : c.track.toLowerCase()==="leadership" ? "pro" : "plus", duration: c.duration, image: c.image, videoUrl: c.videoUrl, description: c.description, lessons: c.lessons.length, isActive: true },
      create: { title: c.title, slug: c.slug, track: c.track, free: c.free, minPlan: c.free ? "free" : c.track.toLowerCase()==="leadership" ? "pro" : "plus", duration: c.duration, image: c.image, videoUrl: c.videoUrl, description: c.description, lessons: c.lessons.length, isActive: true },
    });
    for (const l of c.lessons) {
      // Free rule: free courses fully free; paid courses keep first 3 lessons free.
      const isFree = c.free || l.o <= 3;
      await prisma.lesson.upsert({
        where: { courseId_order: { courseId: course.id, order: l.o } },
        update: { title: l.t, body: l.body, drill: l.drill, minutes: l.min, free: isFree },
        create: { courseId: course.id, order: l.o, title: l.t, body: l.body, drill: l.drill, minutes: l.min, free: isFree },
      });
      lessonCount++;
    }
  }
  console.log(`Courses seeded: ${catalog.courses.length}, lessons: ${lessonCount}`);

  // Marketplace products are managed through the admin dashboard — nothing to seed.
  console.log("Seed done: admins + catalog ensured, no demo users created");
}

main().then(()=>process.exit(0)).catch(e=>{ console.error(e); process.exit(1); });
