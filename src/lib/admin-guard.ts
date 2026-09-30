import { auth } from "@/lib/auth";
import { isBootstrapSuperAdmin, type StaffRole } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function requireRole(allowed: StaffRole[]) {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase() || null;
  if (!session || !email) {
    return { error: NextResponse.json({ error: "Unauthorized — sign in" }, { status: 401 }), session: null, email: null, user: null };
  }

  let dbUser = null;
  try { dbUser = await prisma.user.findUnique({ where: { email } }); } catch {}
  if (!dbUser) {
    return { error: NextResponse.json({ error: "User not found" }, { status: 404 }), session, email, user: null };
  }

  // Bootstrap owner is always Super Admin even before first DB promotion.
  const effectiveRole = isBootstrapSuperAdmin(email) ? "super_admin" : (dbUser.role as StaffRole);
  if (!allowed.includes(effectiveRole)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }), session, email, user: dbUser };
  }
  return { error: null, session, email, user: { ...dbUser, role: effectiveRole } };
}

export async function requireAdmin() {
  return requireRole(["super_admin", "admin"]);
}

export async function requireModerator() {
  return requireRole(["super_admin", "admin", "moderator"]);
}

export async function requireSuperAdmin() {
  return requireRole(["super_admin"]);
}

export async function ensureAdminRole(email: string) {
  if (isBootstrapSuperAdmin(email)) {
    await prisma.user.update({
      where: { email: email.toLowerCase() },
      data: { role: "super_admin", plan: "pro" },
    }).catch(() => {});
  }
}
