// LINGAUX — games XP ledger: converts local game rounds into DB XP + level.
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { entitlementsFor } from "@/lib/plans";
import { z } from "zod";

export const dynamic = "force-dynamic";

const XP_PER_CORRECT = 5;
const DAILY_CAP = 60;

const schema = z.object({
  game: z.enum(["scramble", "match", "quiz", "hangman", "memory", "flash", "review"]),
  score: z.number().int().min(0),
  correct: z.number().int().min(0),
  total: z.number().int().min(0),
  perfect: z.boolean(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid payload" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() } });
  if (!user) {
    return NextResponse.json({ ok: false, error: "no user" }, { status: 404 });
  }

  const basicGames = new Set(["scramble", "match", "quiz"]);
  if (entitlementsFor(user.plan).gamesLevel === "basic" && !basicGames.has(parsed.data.game)) {
    return NextResponse.json(
      { ok: false, error: "Plus or higher unlocks the full communication-games library.", code: "PAYWALL" },
      { status: 403 }
    );
  }

  const xp = Math.min(parsed.data.correct * XP_PER_CORRECT, DAILY_CAP);

  await prisma.gamePlay.create({
    data: {
      userId: user.id,
      game: parsed.data.game,
      correct: parsed.data.correct,
      total: parsed.data.total,
      xp,
      perfect: parsed.data.perfect,
    },
  });

  const newXp = user.xp + xp;
  const newLevel = Math.floor(newXp / 1000) + 1;
  await prisma.user.update({ where: { id: user.id }, data: { xp: newXp, level: newLevel } });

  return NextResponse.json({
    ok: true,
    xp,
    level: newLevel,
    totalXp: newXp,
    capped: parsed.data.correct * XP_PER_CORRECT > DAILY_CAP,
  });
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const user = await prisma.user.findUnique({
    where: { email: session.user.email.toLowerCase() },
    include: { gamePlays: { orderBy: { createdAt: "desc" }, take: 100 } },
  });
  if (!user) return NextResponse.json({ ok: false, error: "no user" }, { status: 404 });

  const byGame: Record<string, { plays: number; correct: number; total: number; xp: number }> = {};
  for (const p of user.gamePlays) {
    const g = byGame[p.game] || (byGame[p.game] = { plays: 0, correct: 0, total: 0, xp: 0 });
    g.plays++;
    g.correct += p.correct;
    g.total += p.total;
    g.xp += p.xp;
  }

  return NextResponse.json({ ok: true, xp: user.xp, level: user.level, byGame });
}