import nodemailer from "nodemailer";

// ============================================================================
// Shared email transport — Gmail SMTP via nodemailer (App Password).
// Replace the old Resend path. Env:
//   GMAIL_USER  — the Gmail address that sends (e.g. ghalmenandkumar@gmail.com)
//   GMAIL_PASS  — a 16-char Google App Password (myaccount.google.com → App
//                 Passwords; requires 2-Step Verification on the account)
// Deprecated env that is no longer read: RESEND_API_KEY, EMAIL_FROM.
// ============================================================================

export function isEmailConfigured(): boolean {
  const user = (process.env.GMAIL_USER || "").trim();
  const pass = (process.env.GMAIL_PASS || "").trim();
  return user.includes("@") && pass.length >= 8 && !pass.includes("...");
}

function makeTransporter() {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: (process.env.GMAIL_USER || "").trim(),
      pass: (process.env.GMAIL_PASS || "").trim(),
    },
  });
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  if (!isEmailConfigured()) return;
  const from = `LINGAUX <${(process.env.GMAIL_USER || "").trim()}>`;
  try {
    const transporter = makeTransporter();
    await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
      // Deliverability: one-click unsubscribe signal (RFC 8058) + list headers
      // reduce Gmail's spam scoring for transactional auth mails.
      headers: {
        "List-Unsubscribe": "<mailto:lingauxofficial@gmail.com?subject=unsubscribe>",
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
  } catch (err) {
    console.error("sendEmail (Gmail SMTP) error:", err);
    throw new Error("Failed to send email");
  }
}

// ============================================================================
// Product emails — brief welcome (signup) + unlock confirmation (upgrade).
// Best-effort: never break the caller if mail fails.
// ============================================================================

export async function sendWelcomeEmail(email: string, name?: string | null): Promise<void> {
  const hi = name ? `Hi ${name},` : "Hi there,";
  try {
    await sendEmail({
      to: email,
      subject: "Welcome to LINGAUX — your 30-day system starts now",
      text: `${hi}

Welcome to LINGAUX — the 30-day communication OS. Here is your fast start:

1) STUDIO — record your Day-1 video today (5 min, no script). It becomes your before/after proof.
2) REVIEW — unlocks after 24h by design (detachment makes judgment fair).
3) ACADEMY — start "The 30-Day Game Plan" (free, 8 lessons + drills).

Tips: emails can land in spam — check there too. Referral rewards unlock in stages: 20 coins after email verification, 20 after the first valid recording, and 40 after the first paid upgrade.

Need help? Use the chat bubble in the app, or reply to this mail.

— Team LINGAUX`,
      html: `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">Welcome to LINGAUX</h1><p>${hi}</p><p>Your 30-day communication OS is ready. Fast start:</p><ol><li><b>Studio</b> — record your Day-1 video today (5 min, no script)</li><li><b>Review</b> — unlocks after 24h by design</li><li><b>Academy</b> — start the free 30-Day Game Plan</li></ol><p style="color:#888;font-size:12px;">Tip: emails can land in spam — check there too. Referral rewards unlock at verification, first recording, and first paid upgrade.</p></div>`,
    });
  } catch (e) {
    console.error("welcome email failed:", e);
  }
}

export async function sendUpgradeEmail(email: string, planLabel: string): Promise<void> {
  const pretty = planLabel
    .replace(/_/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());
  try {
    await sendEmail({
      to: email,
      subject: `Your LINGAUX ${pretty} access is active`,
      text: `Your LINGAUX ${pretty} access is active.

Your exact limits and features are shown in Profile → Compare / Change Plan. Recording practice remains available across plans; paid tiers increase Triple Scan quota, peer access, Academy depth, and AI coaching.

Referral coins can cover up to 50% of supported INR subscription checkouts and are consumed only after verified payment.

Billing help: lingauxofficial@gmail.com

— Team LINGAUX`,
      html: `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">LINGAUX access activated</h1><p>Your <b>${pretty}</b> access is active.</p><p>Your exact scan quota, peer access, Academy level and coaching depth are shown inside <b>Profile → Compare / Change Plan</b>.</p><p style="color:#aaa;font-size:13px;">Recording practice remains available across plans. Referral coins can cover up to 50% on supported INR subscription checkouts.</p><p style="color:#888;font-size:12px;">Billing help: lingauxofficial@gmail.com</p></div>`,
    });
  } catch (e) {
    console.error("upgrade email failed:", e);
  }
}
