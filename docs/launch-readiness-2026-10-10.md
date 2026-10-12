# LINGAUX launch readiness — engineering handoff
Updated: 10 October 2026

Production: https://lingaux.online
Main repository: https://github.com/xasancobalt-gif/lingaux

## Verified work

- Recording files are in a private Supabase bucket, restricted to WebM/MP4 under 50 MB; the app generates signed playback URLs. Legacy avatar references were migrated or cleared.
- PostgreSQL row security is enabled for internal ReminderLog and _prisma_migrations tables; public DB role grants have been revoked.
- Five relationship indexes and a uniqueness index for non-null Recording.videoUrl values are installed.
- Recording creation now requires a real file path scoped to the signed-in user, verifies the private upload metadata, caps per-user daily recordings, and detects duplicate paths.
- AI reviews reserve slots in PostgreSQL, rather than per-process memory, and commit the review with XP atomically. Failure releases the reservation without using a credit.
- Auth.js refuses user-controlled JWT role/plan/session claims, and TOTP-enabled accounts are protected across password, OTP and OAuth sign-in paths.
- OTP issuance is now limited per email using PostgreSQL, rather than only each serverless process.
- PayPal browser-return capture requires an authenticated matching LINGAUX account. PayU and PayPal return URLs use validated canonical origin rather than untrusted incoming host.
- Public-facing diagnostic language distinguishes transcript-based scoring from video self-review and does not claim automated eye-contact analysis.
- Production dependency audit after lockfile patch reported no high-severity **runtime** advisories locally; outstanding ESLint/tooling advisories are tracked separately.

## Tests and confidence boundaries

- Local PostgreSQL staging uses synthetic accounts and verified unique-review and daily game XP cap behavior. This does **not** reproduce hosted Supabase capacity, payment providers or AI latency.
- `node scripts/public-smoke.mjs https://lingaux.online` is a non-destructive, unauthenticated regression suite. Run against the final READY deployment and record results.
- No authorized signed-in mobile/browser end-to-end flow has yet been verified from registration through recording, real AI review, delayed reveal and plan entitlements.
- Supabase is on a Free plan; hosted concurrency and restore procedures have not been stress-tested/validated. Do not claim support for a specific user count.

## Launch blockers before scaling marketing

1. **PayPal credentials**: Production history shows `401 invalid_client`. Verify that `PAYPAL_MODE` matches the environment of its client ID and secret (sandbox vs live), without sharing secrets in chat. Complete one approved sandbox transaction and webhook/capture flow; no live purchase without permission.
2. **PayU**: Test checkout → gateway return → verify API → subscription activation, first on PayU test credentials. Audit status in dashboard and test separately on mobile.
3. **Google login**: Historical PKCE/issuer callback errors require an authenticated browser test on canonical `https://lingaux.online`. Confirm Google Cloud redirect URI precisely matches callback endpoint before changing credentials.
4. **AI**: With consented sample media and a known non-billable or approved budget, validate actual transcription accuracy, AI quality, timeout behavior and provider quotas. Current automated scores are transcript-derived; video is self-review only.
5. **Privacy**: Verify user-requested export/deletion fulfillment and storage deletion; define backup and restore plan for Free tier.
6. **Devices**: Test camera/microphone permissions, recording and playback on Android Chrome, iOS Safari and desktop browser; verify review locking and slow-network handling.
7. **Reliability**: Introduce distributed IP/account throttling and worker queues only when an approved sustainable hosting option exists. In-process protection is best-effort, not a global control.

## ChatGPT partner application

- Interest application submitted by founder; confirmation email not received at last report.
- No official approval or partner credentials confirmed.
- Integration must remain unavailable in Production. See `docs/chatgpt-partner-readiness.md` for required OAuth/consent/security and modality gates.
- Do not ask users to paste ChatGPT passwords, API keys, session cookies or confidential conversations into LINGAUX.

## Marketing transition

Marketing can begin with truthful descriptions of available practice, lessons, games, recordings and **transcript-based** coaching, but avoid promising fully automated body-language analysis, guaranteed error-free AI, or completed paid checkout flows until verified. Paid acquisition targeting international checkout should wait for proven PayPal activation. A controlled content/organic pilot is safer than scale-up while the remaining gates are open.

Cost guardrail: user requested zero additional charge. Do not provision billable infrastructure or run live paid purchases without explicit permission.
