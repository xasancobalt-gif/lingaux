# LINGAUX — Speak • Learn • Progress | Master Communication in 30 Days

Futuristic 3D Glassmorphic OS built on LINGAUX 30-Day System.
Global, Freemium, Multi-tab 3D OS.

## Run
```bash
cd "C:\Users\LENOVO\Documents\Default Project\voxa"
npm install
npm run dev
# http://localhost:3000
```

## Stack
- Next.js 16 (Turbopack) + Tailwind v4 + TypeScript
- Fonts: Cormorant (serif) + Montserrat (sans) — luxury + geometric
- Design: Liquid Glass + Glassmorphism — backdrop-blur(16px), rgba(255,255,255,0.07), mesh gradients
- State: Client tab router (Dashboard, Studio, Review, Practice, Academy, Community, Messages, Profile)

## Features Implemented (src/app/page.tsx:1)
- **Dashboard**: streak, XP, 4-problem matrix, LINGAUX loop, leaderboard + 3D characters
- **Studio**: 5-min record engine, random topics, 24h detachment lock, timer
- **Review**: Triple-Scan (Audio/Video/Transcript) + 4 weaknesses + effort tracker
- **Practice**: Weekly drill + 30-day calendar
- **Academy**: tiered access — Free starter lessons, Plus standard catalog, Pro/Max/Lifetime full catalog
- **Community**: standard signed-in participation for all users; advanced Pro groups/events can be layered separately
- **Messages**: private chat starts at Pro; server-side conversation membership checks + moderation
- **Profile**: Billing, plan switch, health badges

## Auth (Modal in page.tsx)
- Social: Google, Apple, LinkedIn (Auth.js v5) — 1-click
- Passwordless: Magic Link + 6-digit email OTP
- Classic: Email + Password (paste allowed, show/hide, WCAG AA)
- Security: httpOnly cookies, JWT rotation, 2FA, Passkeys ready
- Onboarding: Track selection (Career/Social/Creator) — skippable

## Plans & Billing
- **Free** — ₹0: unlimited recording practice, 2 full Triple Scans/month, 3 min/day peer practice, starter Academy.
- **Plus** — ₹149/month or ₹1,199/year; $4.99/month or $39.99/year international reference: 8 scans/month, 15 min/day peer practice, standard Academy.
- **Pro** — ₹299/month or ₹2,399/year; $8.99/month or $71.99/year: 30 scans/month, unlimited peer speaking + chat, full Academy, advanced coaching/reports.
- **Pro Max** — ₹499/month or ₹3,999/year; $14.99/month or $119.99/year: 90 scans/month and the highest usage allowance.
- **Pro Lifetime** — ₹5,999 one time: permanent Pro-level access under fair-use limits. International Lifetime amount is configured per gateway; it is not hardcoded to $399.
- Subscription referral coins can cover at most 50% on supported INR gateways. Coins are reserved at checkout and consumed only after verified payment.
- Access tier and billing period are separate fields in the data model.

## Payments
- Cashfree — India
- Razorpay — India
- PayPal — international
- Bank Transfer — manual verification

## Moderation (Community + Messages)
- Layer 1: Perspective API + OpenAI moderation — pre-send block vulgar/sexual/harassment
- Layer 2: Hive AI — NSFW video scan
- Layer 3: Report queue, 3 strikes = ban, shadow-ban, Hinglish dictionary

## Design System (src/app/globals.css:1)
- --glass-bg: rgba(255,255,255,0.07), --glass-border, --glass-blur: 16px
- .glass-card, .glass-strong, .bg-mesh (4 radial gradients)
- text-gradient-gold, glow-gold/neon

## Next Steps
1. Wire Auth.js + Supabase + Prisma (PostgreSQL)
2. Integrate Whisper (transcript) + GPT-4o (scores) + MediaPipe (body)
3. Add Stripe/Razorpay webhooks + PayPal SDK
4. Deploy to Vercel Edge + R2 for video

Brand: LINGAUX `public/brand/lingaux-logo.png` — `src/components/Logo.tsx:1` + `src/app/layout.tsx:25`.
