import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import Apple from "next-auth/providers/apple";
import LinkedIn from "next-auth/providers/linkedin";
import Email from "next-auth/providers/email";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { isBootstrapSuperAdmin, canAccessAdmin } from "@/lib/admin";

// Brute-force protection (in-memory, per instance): 5 failed logins per email
// in 15 minutes -> locked for 15 min. Real lockout for credential stuffing;
// serverless instances each track their own window (acceptable friction).
const failedLogins = new Map<string, number[]>();
const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function loginLocked(email: string): boolean {
  const now = Date.now();
  const arr = (failedLogins.get(email) || []).filter((t) => now - t < WINDOW_MS);
  failedLogins.set(email, arr);
  return arr.length >= MAX_FAILS;
}

function recordFailedLogin(email: string): void {
  const arr = (failedLogins.get(email) || []).filter((t) => Date.now() - t < WINDOW_MS);
  arr.push(Date.now());
  failedLogins.set(email, arr);
}

function clearFailedLogins(email: string): void {
  failedLogins.delete(email);
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  token: z.string().optional(),
});

const otpSchema = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/),
});

// Only enable the Email (magic link) provider with REAL Gmail creds —
// a placeholder/empty password must not even construct the provider.
function isEmailConfigured() {
  const u = (process.env.GMAIL_USER || "").trim();
  const p = (process.env.GMAIL_PASS || "").trim();
  return u.includes("@") && p.length >= 8 && !p.includes("...");
}

async function sendMagicLink({ identifier, url }: { identifier: string; url: string }) {
  const { sendEmail } = await import("@/lib/email");
  await sendEmail({
    to: identifier,
    subject: "LINGAUX — your magic link",
    text: `Click the link to sign in to LINGAUX:\n\n${url}\n\nThis link expires in 24 hours. If you didn't request this, ignore this email.`,
    html: `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:32px;text-align:center;background:#0A0A0F;color:#fff;"><div style="max-width:480px;margin:0 auto;"><h1 style="font-size:20px;">LINGAUX — Your Magic Link</h1><p style="color:#aaa;margin:16px 0;">Click the button below to sign in. This link expires in 24 hours.</p><a href="${url}" style="display:inline-block;padding:14px 32px;background:#fff;color:#000;font-weight:bold;border-radius:999px;text-decoration:none;">Sign in to LINGAUX</a><p style="color:#666;margin-top:24px;font-size:12px;">If you didn't request this, just ignore this email.</p></div></body></html>`,
  });
}

function getNextAuth() {
  return NextAuth({
    adapter: PrismaAdapter(prisma) as any,
    session: { strategy: "jwt" },
    secret: process.env.AUTH_SECRET,
    trustHost: true,
    providers: [
      ...(process.env.GOOGLE_CLIENT_ID ? [Google({
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        allowDangerousEmailAccountLinking: true,
      })] : []),
      ...(process.env.APPLE_CLIENT_ID ? [Apple({
        clientId: process.env.APPLE_CLIENT_ID!,
        clientSecret: process.env.APPLE_CLIENT_SECRET!,
      })] : []),
      ...(process.env.LINKEDIN_CLIENT_ID ? [LinkedIn({
        clientId: process.env.LINKEDIN_CLIENT_ID!,
        clientSecret: process.env.LINKEDIN_CLIENT_SECRET!,
        allowDangerousEmailAccountLinking: true,
      })] : []),

      ...(isEmailConfigured() ? [{
        ...Email({
          // Gmail SMTP via nodemailer (Auth.js v5 needs a `server` object at
          // init but we override sendVerificationRequest, so this is inert).
          server: {
            host: "smtp.gmail.com",
            port: 465,
            secure: true,
            auth: {
              user: (process.env.GMAIL_USER || "").trim(),
              pass: (process.env.GMAIL_PASS || "").trim(),
            },
          },
          from: `LINGAUX <${(process.env.GMAIL_USER || "").trim()}>`,
          ...({ allowDangerousEmailAccountLinking: true } as { allowDangerousEmailAccountLinking: boolean }),
        }),
        // Top-level override — this is what Auth.js actually calls.
        // (A sendVerificationRequest nested inside Email({...}) would be
        // swallowed into `options` and ignored at runtime.)
        sendVerificationRequest: sendMagicLink,
      }] : []),

      Credentials({
        name: "Email & Password",
        credentials: {
          email: { label: "Email", type: "email" },
          password: { label: "Password", type: "password" },
          token: { label: "2FA Code", type: "text" },
        },
        async authorize(creds) {
          const parsed = credentialsSchema.safeParse(creds);
          if (!parsed.success) return null;
          const { email, password, token } = parsed.data;
          const lower = email.toLowerCase();
          // Brute-force lock: 5 failed attempts in 15 min -> locked.
          if (loginLocked(lower)) throw new Error("TOO_MANY_ATTEMPTS");
          let user: any;
          try {
            user = await prisma.user.findUnique({ where: { email: lower } });
          } catch (e: any) {
            if ((e?.message || "").includes("Can't reach database") || e?.code === "P1001" || e?.code === "P1017") {
              throw new Error("AUTH_DB_ERROR");
            }
            throw e;
          }
          if (!user || !user.password) return null;
          let ok: boolean;
          try {
            ok = await bcrypt.compare(password, user.password);
          } catch { return null; }
          if (!ok) { recordFailedLogin(lower); return null; }
          clearFailedLogins(lower);
          if ((user as any).twoFactorEnabled) {
            if (!token) throw new Error("2FA_REQUIRED");
            const { verifyToken } = await import("@/lib/2fa");
            const secret = (user as any).twoFactorSecret as string | null;
            if (!secret || !verifyToken(secret, token)) throw new Error("INVALID_2FA");
          }
          return { id: user.id, email: user.email!, name: user.name, image: user.image };
        },
      }),
      Credentials({
        id: "otp",
        name: "Email OTP",
        credentials: {
          email: { label: "Email", type: "email" },
          code: { label: "6-digit code", type: "text" },
        },
        async authorize(creds) {
          const parsed = otpSchema.safeParse(creds);
          if (!parsed.success) return null;
          const { email, code } = parsed.data;
          const lower = email.toLowerCase();
          const now = new Date();
          let rec: any = null;
          try {
            rec = await prisma.emailOtp.findFirst({
              where: { email: lower, usedAt: null, expiresAt: { gt: now } },
              orderBy: { createdAt: "desc" },
            });
          } catch { return null; }
          if (!rec || rec.attempts >= 5) return null;
          const digest = crypto.createHash("sha256").update(code + (process.env.AUTH_SECRET || "voxa-reset")).digest("hex");
          const a = Buffer.from(digest);
          const b = Buffer.from(rec.codeHash);
          const match = a.length === b.length && crypto.timingSafeEqual(a, b);
          if (!match) {
            await prisma.emailOtp.update({ where: { id: rec.id }, data: { attempts: { increment: 1 } } }).catch(() => {});
            return null;
          }
          await prisma.emailOtp.update({ where: { id: rec.id }, data: { usedAt: now } }).catch(() => {});
          // OTP proves email ownership: auto-provision passwordless accounts.
          let user: any = null;
          try {
            user = await prisma.user.findUnique({ where: { email: lower } });
            if (!user) {
              const { generateReferralCode } = await import("@/lib/referral");
              user = await prisma.user.create({
                data: { email: lower, name: lower.split("@")[0], emailVerified: now, referralCode: generateReferralCode(lower) },
              });
            } else if (!user.emailVerified) {
              await prisma.user.update({ where: { id: user.id }, data: { emailVerified: now } }).catch(() => {});
            }
          } catch { return null; }
          if (!user) return null;
          // Do not let a single email OTP bypass a previously enabled TOTP factor.
          // Use the password + authenticator-code flow on protected accounts.
          if(user.twoFactorEnabled) return null;
          try {
            const { awardReferralMilestone } = await import("@/lib/referral");
            await awardReferralMilestone(user.id, "email_verified");
          } catch {}
          return { id: user.id, email: user.email!, name: user.name, image: user.image };
        },
      }),
    ],
    events: {
      async signIn({ user }) {
        const email = (user.email || "").toLowerCase();
        if (email && isBootstrapSuperAdmin(email)) {
          try { await prisma.user.update({ where: { email }, data: { role: "super_admin", plan: "pro_max", planExpiresAt: null } }); } catch {}
        }
      },
      async createUser({ user }) {
        const email = (user.email || "").toLowerCase();
        if (email && isBootstrapSuperAdmin(email)) {
          try { await prisma.user.update({ where: { email }, data: { role: "super_admin", plan: "pro_max", planExpiresAt: null } }); } catch {}
        }
        // Welcome mail for OAuth / OTP-provisioned users (register route sends
        // its own, and createUser never fires for pure-credentials signups).
        if (email) {
          const { sendWelcomeEmail } = await import("@/lib/email");
          await sendWelcomeEmail(email, user.name || null);
        }
      },
    },
    callbacks: {
      // Password + authenticator is the supported sign-in method for accounts
      // with TOTP enabled. Do not silently downgrade their second factor by
      // accepting an OAuth provider or email magic link alone.
      async signIn({ user, account }) {
        const provider = account?.provider;
        if (!provider || provider === "credentials" || provider === "otp") return true;
        const email = user.email?.trim().toLowerCase();
        if (!email) return false;
        try {
          const protectedAccount = await prisma.user.findUnique({
            where: { email },
            select: { twoFactorEnabled: true },
          });
          return !protectedAccount?.twoFactorEnabled;
        } catch {
          // Fail closed on provider sign-in if 2FA status cannot be checked.
          return false;
        }
      },
      async jwt({ token, user, trigger, session }) {
        if (user) {
          token.id = (user as any).id;
          try {
            const dbUser = await prisma.user.findUnique({ where: { id: (user as any).id } });
            if (dbUser) {
              let effectivePlan = dbUser.plan;
              if (dbUser.planExpiresAt && dbUser.planExpiresAt.getTime() <= Date.now() && dbUser.plan !== "lifetime") {
                effectivePlan = dbUser.lifetimeAccess ? "lifetime" : "free";
                await prisma.user.update({ where: { id: dbUser.id }, data: { plan: effectivePlan, planExpiresAt: null } }).catch(()=>{});
              }
              (token as any).plan = effectivePlan;
              (token as any).xp = dbUser.xp;
              (token as any).level = dbUser.level;
              (token as any).streak = (dbUser as any).streak || 0;
              (token as any).role = dbUser.role;
              (token as any).sessionVersion = (dbUser as any).sessionVersion || 0;
              if (dbUser.email && isBootstrapSuperAdmin(dbUser.email) && dbUser.role !== "super_admin") {
                await prisma.user.update({ where: { id: dbUser.id }, data: { role: "super_admin", plan: "pro_max", planExpiresAt: null } }).catch(()=>{});
                (token as any).role = "super_admin";
                (token as any).plan = "pro_max";
              }
            }
          } catch {}
        } else if (token.email && token.id) {
          try {
            const dbUser = await prisma.user.findUnique({ where: { id: token.id as string } });
            if (dbUser) {
              let effectivePlan = dbUser.plan;
              if (dbUser.planExpiresAt && dbUser.planExpiresAt.getTime() <= Date.now() && dbUser.plan !== "lifetime") {
                effectivePlan = dbUser.lifetimeAccess ? "lifetime" : "free";
                await prisma.user.update({ where: { id: dbUser.id }, data: { plan: effectivePlan, planExpiresAt: null } }).catch(()=>{});
              }
              // Session revocation: a password change/reset bumps
              // User.sessionVersion server-side. If the token was minted at an
              // older version, it is stale — drop the identity so the session
              // callback emits a signed-out session (middleware-redirected next).
              const tokVer = (token as any).sessionVersion || 0;
              const dbVer = (dbUser as any).sessionVersion || 0;
              if (tokVer !== dbVer) {
                return {};
              }
              (token as any).role = dbUser.role;
              (token as any).plan = effectivePlan;
              (token as any).xp = dbUser.xp;
              (token as any).level = dbUser.level;
              (token as any).streak = (dbUser as any).streak || 0;
              (token as any).sessionVersion = dbVer;
              // Keep profile identity fresh: name + image edited in-app must
              // reach the session on next refresh (no re-login needed).
              if (dbUser.name) token.name = dbUser.name;
              token.picture = dbUser.image ?? null;
              (token as any).image = dbUser.image ?? null;
            }
          } catch {}
        }
        // Auth.js update() accepts arbitrary browser-controlled properties.
        // Never merge those values into signed JWT claims: role, plan, email,
        // id and sessionVersion must only come from our database.
        // Database-backed identity/profile refresh above is authoritative.
        if (trigger === "update") {
          void session;
        }
        return token;
      },
      async session({ session, token }) {
        if (token) {
          (session.user as any).id = token.id as string;
          (session.user as any).plan = (token as any).plan || "free";
          (session.user as any).xp = (token as any).xp || 0;
          (session.user as any).level = (token as any).level || 1;
          (session.user as any).streak = (token as any).streak || 0;
          (session.user as any).role = (token as any).role || "user";
          (session.user as any).isAdmin = canAccessAdmin((token as any).role) || isBootstrapSuperAdmin(token.email as string);
        }
        return session;
      },
    },
    pages: {
      signIn: "/platform?auth=signin",
      error: "/platform?auth=error",
    },
  });
}

// Lazy — don't init at build import time (prevents Vercel Prisma cache error)
let _nextAuth: ReturnType<typeof NextAuth> | null = null;
function getAuth() {
  if (_nextAuth) return _nextAuth;
  _nextAuth = getNextAuth();
  return _nextAuth;
}

export const handlers = new Proxy({} as any, {
  get(_t, prop) { return (getAuth().handlers as any)[prop]; }
});
export const auth = (...args: any[]) => (getAuth().auth as any)(...args);
export const signIn = (...args: any[]) => (getAuth().signIn as any)(...args);
export const signOut = (...args: any[]) => (getAuth().signOut as any)(...args);
