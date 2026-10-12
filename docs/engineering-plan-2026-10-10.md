# LINGAUX engineering plan — 10 October 2026

## Guardrails

- Production website: https://lingaux.online
- ChatGPT partner interest form **submitted**, but not approved. No confirmation email has been reported.
- Do not expose a working "Connect ChatGPT" button, request ChatGPT credentials, or assume user subscription AI usage works until the approved partner API and terms are received.
- Never store ChatGPT passwords, session cookies, user refresh tokens, or customer ChatGPT conversations in LINGAUX's database.
- Do not start recurring cloud infrastructure, billable AI inference, or paid staging without approval.
- Avoid synthetic speech/video scores. Clearly distinguish text-only proxies from direct audio/video evidence.
- Keep existing Gemini diagnostics available until a replacement passes quality, privacy, cost and reliability gates.

## Work now: AI diagnostics reliability

- [x] Database-backed per-user, single-flight diagnostic reservation with 10-minute stale recovery.
- [x] One transaction to persist a unique review, update the recording and award 40 XP once.
- [x] No credit consumed on model/transcription failure; release reservation in finally.
- [x] Remove synthetic baseline from alternate OpenAI real-diagnostics implementation.
- [x] Validate with TypeScript and zero-cost local PostgreSQL contention tests.
- [ ] Signed-in live UI regression with real recording, transcript, 24h reveal, audio/video display and billing/usage check.
- [ ] Longer-running worker queue and distributed provider cost budgets once sustainably hosted.

## OpenAI partner integration: hold behind approval

1. **Eligibility discovery**: obtain the partner acceptance email, developer documentation, exact scope, supported mobile-web execution flow, quota ownership, modalities and withdrawal requirements. Confirm whether plan-powered AI requests can support our specific diagnostics.
2. **Security design**: explicit user consent, scope display, identity separation from existing LINGAUX auth, account unlink, rate limiting, short-lived tokens where supported, and clear retention boundaries.
3. **Capability flags**: backend must treat the provider as unavailable by default. No fabricated linking endpoint or promotional UI promises. Product copy should say integration is planned, not available.
4. **Diagnostic adapter**: normalize model output into a versioned assessment schema. Only score evidence actually provided (text, audio waveform, or video frames); missing measurements remain null.
5. **Tests**: token denial/revocation, another user's session, expired token, unsupported plan, rejected permission, model 429/500, long request, private-recording access and result consistency.
6. **Rollout**: internal/staging → consented pilot → opt-in production only after successful partner tests. Keep current diagnostics as an explicit separate pathway until stable.

## Priority after this patch

1. Fix Google OAuth callback and account-linking regressions through authenticated, multi-host testing.
2. Verify PayPal credentials and sandbox/live environment *without* unapproved purchases.
3. Investigate text-only versus audio/video feature claims and provider outputs; test Gemini path end-to-end with consented sample media.
4. Add distributed per-account request quotas, future async scanning and production observability.
5. Verify backup/restore procedures and user data-deletion/retention flows.
6. Test mobile accessibility, navigation, and learning pathway completion.

## Zero-cost staging resources

Local isolated DB: `127.0.0.1:55432/lingaux_staging` in `%LOCALAPPDATA%\LingauxStaging` on the authorized Windows machine. Always stop it after tests to conserve RAM. It does not simulate Supabase hosted capacity and may not be accessible when that computer is off.

## Dependency audit and production patch — 10 October 2026

- Production dependency audit identified high-severity transitive advisories in `sharp <0.35.5` and `source-map-js <=1.2.1`.
- Committed lockfile-only non-major patches to `sharp@0.35.5`, `source-map-js@1.2.2` and their platform-specific packages (commit `3f3fc6b`).
- Local `npm audit --omit=dev` after patch reported **zero** vulnerabilities. Check build and hosted deployment before declaring production remediation complete.
- The full dev-dependency audit still flags 6 high advisories in `eslint-config-next` and its lint dependency chain. The npm-suggested fix would downgrade Next ESLint tooling across major versions; do **not** apply blindly. Address through compatible upstream package releases and CI validation.
- The first dependency-only Vercel build was blocked by its project-collaboration/commit-author configuration, not by a reported compile failure. Do not bypass Vercel authorization; verify deployability through the authorized GitHub integration.
