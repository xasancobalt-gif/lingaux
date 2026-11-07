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
    const amountDisplay = order.currency === "USD"
      ? `$${(order.amount / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `₹${((order.amount + (order.coinsApplied || 0) * 100) / 100).toLocaleString("en-IN")}`;
    const name = order.user.name || "there";

    const subject = isPlatform
      ? `Welcome to LINGAUX — your lifetime access is active`
      : `Your LINGAUX purchase is confirmed — ${order.product.name}`;

    const text = isPlatform
      ? `Hi ${name},

Welcome aboard! Your purchase of LINGAUX — Public Speaking & Communication Academy is confirmed (${amountDisplay} paid).

Your lifetime access is already active:
${"https://lingaux.online/platform"}

What's inside:
• Unlimited recordings with AI Triple-Scan diagnosis
• 42-lesson structured Academy
• Daily drills, games, streaks and progress proof

Start with your first 90-second diagnostic — it takes one recording for the AI to name your highest-impact weakness.

Questions? Just reply to this email — a real person answers within 12 hours.

— Team LINGAUX`
      : `Hi ${name},

Thank you for your purchase! Payment of ${amountDisplay} is confirmed for "${order.product.name}".

Your download is ready right now:
${"https://lingaux.online/account"}

Order details
• Product: ${order.product.name}
• Format: ${order.product.format}
• License: ${order.product.license}
${order.coinsApplied ? `• Coins used: ${order.coinsApplied}\n` : ""}
Your download never expires — re-download anytime from My Account → Purchases.

Questions? Just reply to this email — a real person answers within 12 hours.

— Team LINGAUX`;

    const html = isPlatform
      ? `<div style="background:#06060A;color:#fff;font-family:Arial,sans-serif;padding:40px 24px;">
<div style="max-width:520px;margin:0 auto;background:#0d0d15;border:1px solid rgba(251,191,36,.25);border-radius:20px;overflow:hidden;">
<div style="background:linear-gradient(135deg,rgba(251,191,36,.16),rgba(251,191,36,.04));padding:28px 32px;border-bottom:1px solid rgba(255,255,255,.08);">
<h1 style="margin:0;font-size:22px;color:#fbbf24;">Welcome to LINGAUX</h1>
<p style="margin:8px 0 0;color:#fff;font-size:14px;">Your lifetime access is active.</p>
</div>
<div style="padding:28px 32px;">
<p style="font-size:14px;color:#fff;">Hi ${name},</p>
<p style="font-size:14px;color:rgba(255,255,255,.7);line-height:1.6;">Payment of <b style="color:#fff;">${amountDisplay}</b> is confirmed. Here's what's waiting for you:</p>
<ul style="font-size:14px;color:rgba(255,255,255,.7);line-height:1.9;padding-left:18px;margin:16px 0;">
<li>Unlimited recordings with AI Triple-Scan diagnosis</li>
<li>42-lesson structured Academy</li>
<li>Daily drills, games, streaks and progress proof</li>
</ul>
<a href="https://lingaux.online/platform" style="display:block;text-align:center;padding:15px;background:#fbbf24;color:#0f172a;border-radius:12px;text-decoration:none;font-weight:bold;font-size:15px;margin-top:20px;">Start training now</a>
<p style="font-size:12px;color:rgba(255,255,255,.45);margin-top:24px;">Questions? Reply to this email — a real person answers within 12 hours.<br/>Order ${order.providerId?.slice(0, 18) || ""}</p>
</div>
</div>
</div>`
      : `<div style="background:#06060A;color:#fff;font-family:Arial,sans-serif;padding:40px 24px;">
<div style="max-width:520px;margin:0 auto;background:#0d0d15;border:1px solid rgba(251,191,36,.25);border-radius:20px;overflow:hidden;">
<div style="background:linear-gradient(135deg,rgba(251,191,36,.16),rgba(251,191,36,.04));padding:28px 32px;border-bottom:1px solid rgba(255,255,255,.08);">
<h1 style="margin:0;font-size:22px;color:#fbbf24;">Payment confirmed</h1>
<p style="margin:8px 0 0;color:#fff;font-size:14px;">Thank you for your purchase!</p>
</div>
<div style="padding:28px 32px;">
<p style="font-size:14px;color:#fff;">Hi ${name},</p>
<p style="font-size:14px;color:rgba(255,255,255,.7);line-height:1.6;">Your payment of <b style="color:#fff;">${amountDisplay}</b> for <b style="color:#fff;">${order.product.name}</b> is confirmed. Your download is ready right now.</p>
<table style="width:100%;font-size:13px;color:rgba(255,255,255,.7);border-collapse:collapse;margin:18px 0;">
<tr><td style="padding:6px 0;color:rgba(255,255,255,.45);">Format</td><td style="text-align:right;color:#fff;">${order.product.format}</td></tr>
<tr><td style="padding:6px 0;color:rgba(255,255,255,.45);">License</td><td style="text-align:right;color:#fff;">${order.product.license}</td></tr>
${order.coinsApplied ? `<tr><td style="padding:6px 0;color:rgba(255,255,255,.45);">Coins used</td><td style="text-align:right;color:#fff;">${order.coinsApplied}</td></tr>` : ""}
</table>
<a href="https://lingaux.online/account" style="display:block;text-align:center;padding:15px;background:#fbbf24;color:#0f172a;border-radius:12px;text-decoration:none;font-weight:bold;font-size:15px;margin-top:20px;">Download my purchase</a>
<p style="font-size:12px;color:rgba(255,255,255,.45);margin-top:24px;">Your download never expires — re-download anytime from My Account → Purchases.<br/>Questions? Reply to this email — a real person answers within 12 hours.<br/>Order ${order.providerId?.slice(0, 18) || ""}</p>
</div>
</div>
</div>`;

    await sendEmail({ to: order.user.email!, subject, text, html });
  } catch (e: any) { console.error("[store order email]", e?.message || e); }

  return true;
}
