export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { isBootstrapSuperAdmin } from "@/lib/admin";
const schema = z.object({
  name: z.string().min(1).max(50),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  track: z.string().optional(),
  refCode: z.string().optional(), // referral code e.g. LINGAUX-AARAV-8X2K
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });

    const { name, email, password, track, refCode } = parsed.data;
    const lower = email.toLowerCase();
    // Privileged addresses must be provisioned through verified-email auth,
    // never first-claimable via an unauthenticated password signup.
    if(isBootstrapSuperAdmin(lower)) return NextResponse.json({error:"This address cannot be registered using password signup. Use verified email sign-in."},{status:403});

    const { rateLimit, clientIp } = await import("@/lib/rate-limit");
    if (!rateLimit(`register:ip:${clientIp(req)}`, 10, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests — try again later." }, { status: 429 });
    }

    const existing = await prisma.user.findUnique({ where: { email: lower } });
    if (existing) return NextResponse.json({ error: "Email already registered. Please sign in." }, { status: 409 });

    const hashed = await bcrypt.hash(password, 12);
    // Generate referral code for new user
    const { generateReferralCode } = await import("@/lib/referral");
    let newCode = generateReferralCode(name || email);
    // Ensure unique
    for(let i=0;i<3;i++){
      const exists = await prisma.user.findUnique({ where: { referralCode: newCode } });
      if(!exists) break;
      newCode = generateReferralCode(name || email);
    }

    const user = await prisma.user.create({
      data: {
        name,
        email: lower,
        password: hashed,
        track: track || null,
        plan: "free",
        role: "user",
        referralCode: newCode,
      },
      select: { id: true, email: true, name: true, role: true, referralCode: true },
    });

    // Associate referrer now; rewards are credited only at verified milestones.
    if (refCode) {
      try {
        const { claimReferral } = await import("@/lib/referral");
        await claimReferral(refCode.toUpperCase().trim(), user.id);
      } catch {}
    }

    // Brief welcome email (best-effort — never blocks signup)
    try {
      const { sendWelcomeEmail } = await import("@/lib/email");
      await sendWelcomeEmail(lower, name);
    } catch {}

    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch (e) {
    console.error("[register]", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
