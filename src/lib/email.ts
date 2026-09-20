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

Tips: emails can land in spam — check there too. Refer a friend from the Dashboard: 80 coins = Rs.80 credit each.

Need help? Use the chat bubble in the app, or reply to this mail.

— Team LINGAUX`,
      html: `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">Welcome to LINGAUX</h1><p>${hi}</p><p>Your 30-day communication OS is ready. Fast start:</p><ol><li><b>Studio</b> — record your Day-1 video today (5 min, no script)</li><li><b>Review</b> — unlocks after 24h by design</li><li><b>Academy</b> — start the free 30-Day Game Plan</li></ol><p style="color:#888;font-size:12px;">Tip: emails can land in spam — check there too. Refer friends: 80 coins = Rs.80 credit each.</p></div>`,
    });
  } catch (e) {
    console.error("welcome email failed:", e);
  }
}

export async function sendUpgradeEmail(email: string, plan: string): Promise<void> {
  const planName = plan === "lifetime" ? "Lifetime" : plan === "annual" ? "Annual" : "Monthly";
  try {
    await sendEmail({
      to: email,
      subject: "You're LINGAUX Pro — everything is unlocked",
      text: `Welcome to Pro! Your ${planName} plan is active.

Unlocked: unlimited Triple-Scan, all Academy courses, paid community posting + private chat, peer chat, certificates + Game Plan PDF.

Day 1 Pro move: record a video in Studio, run the Triple-Scan tomorrow, and post it to the Community for feedback.

Questions or billing help? lingauxofficial@gmail.com

— Team LINGAUX`,
      html: `<div style="background:#0A0A0F;color:#fff;font-family:sans-serif;padding:32px;"><h1 style="font-size:20px;">You're LINGAUX Pro</h1><p>Your <b>${planName}</b> plan is active. Everything is unlocked:</p><ul><li>Unlimited Triple-Scan</li><li>All Academy courses</li><li>Paid community + private chat</li><li>Peer chat</li><li>Certificates + Game Plan PDF</li></ul><p style="color:#888;font-size:12px;">Billing help: lingauxofficial@gmail.com</p></div>`,
    });
  } catch (e) {
    console.error("upgrade email failed:", e);
  }
}