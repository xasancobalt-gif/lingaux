import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

// Marketplace order activation — called by payment webhooks/capture flows once
// a payment is VERIFIED server-side. Idempotent by (provider, providerId).
export async function activateProductOrder(provider: string, providerId: string): Promise<boolean> {
  const order = await prisma.productOrder.findUnique({ where: { providerId }, include: { product: true, user: true } }).catch(() => null);
  if (!order) return false; // not a product order (may be a subscription)
  if (order.status === "paid") return true;

  await prisma.productOrder.update({ where: { id: order.id }, data: { status: "paid" } });

  // The LINGAUX platform itself is sold as a digital product: one payment = lifetime access.
  if (order.product.slug === "lingaux-platform") {
    await prisma.user
      .update({ where: { id: order.userId }, data: { plan: "lifetime", planExpiresAt: null, lifetimeAccess: true } })
      .catch((e: any) => console.error("[platform grant]", e?.message || e));
  }

  try {
    const isPlatform = order.product.slug === "lingaux-platform";
    await sendEmail({
      to: order.user.email!,
      subject: isPlatform ? `Welcome to LINGAUX — lifetime access unlocked` : `Your download is ready — ${order.product.name}`,
      text: isPlatform
        ? `Hi ${order.user.name || "there"},\n\nPayment confirmed — your LINGAUX lifetime access is now active.\n\nStart training now: https://lingaux.online/train\n\nQuestions? lingauxofficial@gmail.com\n\n— Team LINGAUX`
        : `Hi ${order.user.name || "there"},\n\nPayment confirmed for "${order.product.name}".\n\nDownload it anytime from your account: lingaux.online (My Account → Purchases).\n\nFile format: ${order.product.format}\nLicense: ${order.product.license}\n\nQuestions? lingauxofficial@gmail.com\n\n— Team LINGAUX`,
      html: isPlatform
        ? `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">Welcome to LINGAUX</h1><p>Payment confirmed — your <b>lifetime access</b> is now active.</p><a href="https://lingaux.online/train" style="display:inline-block;padding:14px 32px;background:#fff;color:#000;border-radius:999px;text-decoration:none;font-weight:bold;">Start training</a><p style="color:#888;font-size:12px;margin-top:24px;">Questions: lingauxofficial@gmail.com</p></div>`
        : `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">Your download is ready</h1><p>Payment confirmed for <b>${order.product.name}</b>.</p><a href="https://lingaux.online/account" style="display:inline-block;padding:14px 32px;background:#fff;color:#000;border-radius:999px;text-decoration:none;font-weight:bold;">Open my downloads</a><p style="color:#888;font-size:12px;margin-top:24px;">Format: ${order.product.format} • License: ${order.product.license} • Questions: lingauxofficial@gmail.com</p></div>`,
    });
  } catch (e: any) { console.error("[store order email]", e?.message || e); }

  return true;
}
