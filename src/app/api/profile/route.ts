export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// Completion counts these five editable fields (email is always present).
function completionOf(u: { name?: string|null; image?: string|null; phone?: string|null; birthDate?: Date|null; address?: string|null }) {
  const fields = [u.name, u.image, u.phone, u.birthDate, u.address];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { email: session.user.email.toLowerCase() },
    select: { id: true, name: true, email: true, image: true, phone: true, birthDate: true, address: true, track: true, plan: true, planExpiresAt: true, lifetimeAccess: true, reminderOptIn: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json({ profile: user, completion: completionOf(user) });
}

const patchSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  image: z.string().max(600).regex(/^https:\/\//).optional().or(z.literal("")),
  phone: z.string().regex(/^\+?\d{10,15}$/).optional().or(z.literal("")),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  address: z.string().max(200).optional(),
  track: z.enum(["career", "social", "creator", "leadership"]).optional(),
  reminderOptIn: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });
  const d = parsed.data;

  const data: Record<string, any> = {};
  if (d.name !== undefined) data.name = d.name.trim();
  if (d.image !== undefined) data.image = d.image || null;
  if (d.phone !== undefined) data.phone = d.phone || null;
  if (d.address !== undefined) data.address = d.address.trim() || null;
  if (d.birthDate !== undefined) data.birthDate = d.birthDate ? new Date(d.birthDate + "T00:00:00Z") : null;
  if (d.track !== undefined) data.track = d.track;
  if (d.reminderOptIn !== undefined) data.reminderOptIn = d.reminderOptIn;
  if (Object.keys(data).length === 0) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: { id: true, name: true, image: true, phone: true, birthDate: true, address: true, track: true },
  });
  return NextResponse.json({ ok: true, profile: updated, completion: completionOf(updated) });
}
