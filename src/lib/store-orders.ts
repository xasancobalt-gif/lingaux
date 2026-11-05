import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

// Marketplace order activation — called by payment webhooks/capture flows once
// a payment is VERIFIED server-side. Idempotent by (provider, providerId).
export async function activateProductOrder(provider: string, providerId: string): Promise<boolean> {
  const order = await prisma.productOrder.findUnique({ where: { providerId }, include: { product: true, user: true } }).catch(() => null);
  if (!order) return false; // not a product order (may be a subscription)
  if (order.status === "paid") return true;

  await prisma.productOrder.update({ where: { id: order.id }, data: { status: "paid" } });

  try {
    await sendEmail({
      to: order.user.email!,
      subject: `Your download is ready — ${order.product.name}`,
      text: `Hi ${order.user.name || "there"},\n\nPayment confirmed for "${order.product.name}".\n\nDownload it anytime from your account: lingaux.online (Profile → My purchases).\n\nFile format: ${order.product.format}\nLicense: ${order.product.license}\n\nQuestions? lingauxofficial@gmail.com\n\n— Team LINGAUX`,
      html: `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">Your download is ready</h1><p>Payment confirmed for <b>${order.product.name}</b>.</p><a href="https://lingaux.online/account" style="display:inline-block;padding:14px 32px;background:#fff;color:#000;border-radius:999px;text-decoration:none;font-weight:bold;">Open my downloads</a><p style="color:#888;font-size:12px;margin-top:24px;">Format: ${order.product.format} • License: ${order.product.license} • Questions: lingauxofficial@gmail.com</p></div>`,
    });
  } catch (e: any) { console.error("[store order email]", e?.message || e); }

  return true;
}
