import { prisma } from "@/lib/prisma";

export function generateReferralCode(nameOrEmail: string): string {
  const base = nameOrEmail.split("@")[0].replace(/[^a-z0-9]/gi, "").slice(0,6).toUpperCase() || "LINGAUX";
  const rand = Math.random().toString(36).slice(2,6).toUpperCase();
  return `LINGAUX-${base}-${rand}`;
}

export async function ensureReferralCode(userId: string, nameOrEmail: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user?.referralCode) return user.referralCode;
  for (let i = 0; i < 5; i++) {
    const code = generateReferralCode(nameOrEmail);
    try {
      const updated = await prisma.user.update({ where: { id: userId }, data: { referralCode: code } });
      return updated.referralCode!;
    } catch {
      // retry unique collision
    }
  }
  throw new Error("Failed to generate referral code");
}

export type ReferralMilestone = "email_verified" | "first_recording" | "upgrade";

const MILESTONE_COINS: Record<ReferralMilestone, number> = {
  email_verified: 20,
  first_recording: 20,
  upgrade: 40,
};

export async function claimReferral(referrerCode: string, newUserId: string) {
  const referrer = await prisma.user.findUnique({ where: { referralCode: referrerCode } });
  if (!referrer || referrer.id === newUserId) return null;

  const existing = await prisma.referral.findUnique({ where: { referredId: newUserId } });
  if (existing) return existing;

  try {
    const referral = await prisma.$transaction(async (tx) => {
      const created = await tx.referral.create({
        data: { referrerId: referrer.id, referredId: newUserId, coins: 0 },
      });
      await tx.user.update({
        where: { id: newUserId },
        data: { referredById: referrer.id },
      });
      return created;
    });

    // If the account is already verified (OTP/OAuth), award milestone 1 now.
    const referred = await prisma.user.findUnique({ where: { id: newUserId }, select: { emailVerified: true } });
    if (referred?.emailVerified) await awardReferralMilestone(newUserId, "email_verified");
    return referral;
  } catch (e: any) {
    if (e?.code === "P2002") {
      return prisma.referral.findUnique({ where: { referredId: newUserId } });
    }
    throw e;
  }
}

export async function awardReferralMilestone(referredUserId: string, milestone: ReferralMilestone) {
  const referral = await prisma.referral.findUnique({ where: { referredId: referredUserId } });
  if (!referral) return null;

  const amount = MILESTONE_COINS[milestone];
  const eventKey = `referral:${referral.id}:${milestone}`;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.coinTransaction.create({
        data: {
          userId: referral.referrerId,
          amount,
          reason: `referral_${milestone}`,
          meta: referredUserId,
          eventKey,
        },
      });
      await tx.user.update({
        where: { id: referral.referrerId },
        data: { coins: { increment: amount } },
      });
      await tx.referral.update({
        where: { id: referral.id },
        data: { coins: { increment: amount } },
      });
    });
    return { awarded: amount, milestone };
  } catch (e: any) {
    // Unique eventKey means the milestone was already awarded.
    if (e?.code === "P2002") return { awarded: 0, milestone };
    throw e;
  }
}
