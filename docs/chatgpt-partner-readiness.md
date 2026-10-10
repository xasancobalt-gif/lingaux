# LINGAUX × ChatGPT — partner integration readiness (10 October 2026)

Status: **application submitted; no approval or confirmation email received**. This is a planning document, not a functioning integration.

## Product goal

An eligible learner, using LINGAUX on their own phone, explicitly connects their own ChatGPT identity and separately authorizes supported plan-powered AI requests for English coaching and diagnostics. The connection must be optional. Users who do not connect retain LINGAUX's existing supported features, according to their current LINGAUX entitlements.

## Hard release gates

- [ ] Partner approval and exact developer docs verified using official materials.
- [ ] Supported runtimes and mobile-web OAuth/authorization flows confirmed.
- [ ] Confirm that *this particular* speech/video/transcript assessment workload is permitted and supported; do not assume subscriptions or ChatGPT product capabilities map to commercial integration API modalities.
- [ ] Confirm ownership of usage quota, billing constraints, auditability, latency and retention terms.
- [ ] Implement redirect URI, PKCE/state/nonce, CSRF safeguards and callback-host validation as specified in partner documents.
- [ ] Keep persistent credentials and session secrets under the user's control if required by program terms. Do not collect ChatGPT passwords, cookies, or existing conversations.
- [ ] Implement explicit consent, denied consent, expired/revoked access and unlink controls.
- [ ] Implement server-side account binding with strict LINGAUX user-to-grant isolation, but never assume provider identity replaces LINGAUX authorization.
- [ ] Add distributed job/account quotas, timeouts, retries, idempotency and cost protection. No fabricated success or fallback scores.
- [ ] Privacy review for recordings, minors, cross-app transfers, deletion and data retention.
- [ ] Run signed-in end-to-end mobile tests and a staged pilot with opt-in users.

**Until all gates pass:** no "Connect ChatGPT" login URL, no token exchange endpoints, no entitlement claims, no request for users to share credentials, and no "linked" status in Production.

## Capability-independent diagnostic contract

The provider adapter must produce a versioned object with:
- `source`: approved provider identity, model/version and request ID;
- `evidence`: which of `transcript`, `audio`, `video` were truly analyzed;
- `scores`: nullable transcript/fluency/acoustic/visual scores with independent confidence and evidence references;
- `metrics`: transcript words, filler tokens, pace (text-derived or timed-audio source), and nullable true acoustic/video metrics;
- `coaching`: observations quoting the relevant transcript/time interval, prioritized next drill and measurable next target;
- `provenance`: explicit data-retention and user-consent context.

Do not present text-derived pace as microphone-measured delivery, or inferred gesture/eye-contact from plain transcript as a direct video score.

## Test matrix

1. Normal sign-in and approved diagnostic permission on eligible account.
2. Different LINGAUX user tries to use another person's grant — deny.
3. Permission denied, token expired, provider revoked, user disconnects — fail closed without exposing recordings.
4. Unsupported ChatGPT plan or missing modality — show truthful explanation and retain other options.
5. 401/403/429/500/timeout — retry with bounds; no duplicate AI scan credit.
6. Parallel scan requests on the same recording — at most one persisted review and one XP award.
7. Wrong callback host, invalid state/PKCE, replayed callback — reject.
8. Account unlink clears all platform-held tokens/grants; prove that user access is revoked.
9. Mobile browser (Android/iOS) deep-link/cookie handling and app handoff where officially supported.
10. Exact captioning and data-export language for text-only vs multimodal diagnostic evidence.

## Parallel LINGAUX work, independent of partner approval

- Harden Auth.js session claims and TOTP across identity methods.
- Keep current provider diagnostic path available, fail honestly and enforce user/account quotas.
- Complete signed-in Google OAuth and payment checkout verification with authorized test identities.
- Build retention/deletion and security monitoring without changing paid infrastructure.
- Keep the local zero-cost staging database separate from production. It is not a hosted capacity benchmark.

## Questions to ask the OpenAI partner team

1. Does our mobile-web LINGAUX experience qualify as a supported **user-controlled runtime**?
2. Are plan-powered multimodal audio/video requests available, and under what exact limits?
3. What are the authorized token storage rules, callback patterns, scope names and unlink requirements?
4. Does the program support queued/asynchronous diagnostic jobs or only direct user-initiated requests?
5. How does permitted ChatGPT plan sharing interact with commercial subscriptions or paid LINGAUX features?
6. Are minors allowed to connect under applicable age, consent, and privacy rules?

Owner: LINGAUX engineering. No paid work or production OAuth scaffolding until partner requirements are verified.
