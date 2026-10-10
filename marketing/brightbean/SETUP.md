# LINGAUX — BrightBean Studio $0 Hosted Pilot
Status: Prepared; **not connected, not scheduled, not published**.
Decision date: 10 October 2026.
Owner: LINGAUX.

## Selected vendor and zero-cost commitment
- Official product information and signup: https://brightbean.xyz/studio/ → https://platform.brightbean.xyz/signup
- Studio sign in: https://studio.brightbean.xyz/accounts/login/
- Open source: https://github.com/brightbeanxyz/brightbean-studio (AGPL-3.0)
- Vendor claims the hosted Studio is $0/month with no card; this is a claim, **not an independent guarantee of future limits/uptime**.
- We do not self-host (no paid VPS, Docker installation, n8n workstation or added database).
- No credit-card entry, paid upgrades, software subscriptions, advertising budget, or chargeable AI APIs.

## Manual owner consent required
1. Open https://brightbean.xyz/studio/ and choose **Get Started Free**. Sign up in your own browser with an email/password you control; do not send passwords, sessions, or codes to ChatGPT.
2. Create or select an organization/workspace called **LINGAUX**; check the Studio dashboard and confirm the plan says free. If the signup redirects to another BrightBean site, use its supported access to Studio. Do not create duplicate paid organizations.
3. Connect the **official** LINGAUX Instagram account through its native OAuth button only; the account may need to be a Professional (Business or Creator) account. If the vendor offers both Meta Facebook Login and Instagram Direct, follow the one supported for your existing setup and check the scopes before allowing.
4. Immediately verify the connected handle and workspace are correct. Avoid connecting your personal or unrelated brand account.
5. Stop here and tell the AI team **"BrightBean LINGAUX connected"**. We will create a draft and validate the queue, then get explicit approval for a low-risk publish test.
6. Optionally create an **Organization → API Keys** key with scope restricted to LINGAUX's workspace and selected account. Begin with `create_posts` permission *only*; do **not** grant `publish_directly` or `reply_from_inbox` until review workflow is proven. Store any key securely in a local environment variable or approved secret store, never in repo code or ChatGPT.

## Safe connection check
After an authorized API key is available, run `node scripts/brightbean-check.mjs` with `BRIGHTBEAN_API_KEY` set **in the execution environment**, not committed to GitHub.

Read-only script calls `GET https://studio.brightbean.xyz/api/v1/me` and `GET .../accounts` with a User-Agent and timeout. It prints only health, number of accessible accounts and type of status; it does **not** echo tokens, handles, emails, names, or other private data. It performs **no posting**.

## First publishing test — approval required
- First campaign concept: **"You know the words. Then you freeze."**, from `marketing/WEEK-01-CONTENT.md`.
- Prepare an original 20–35 second portrait video or captioned carousel and thumbnail matching existing LINGAUX brand direction: dark base `#06060A`, amber-gold/deep-violet accents, calm human-first editorial styling, Cormorant and Montserrat.
- Draft: "You don't need another hundred vocabulary words to speak up. Try a 30-second answer without restarting, listen back, and fix ONE problem. Start free at https://lingaux.online/start ."
- **No claims** that the system automatically measures eye contact, pronunciation, posture or vocal clarity. Do not publish a text-only Instagram post or an image in place of a Reel; use correct supported media type.
- Create a **draft** in BrightBean and check mobile visual preview. Have the owner approve the exact connected handle, media rights, caption, URL, time zone, and timing.
- With explicit approval, test one immediate low-risk post and one scheduled post at a defined time. Verify *actual appearance on the target network*, not just a green "scheduled" status.
- Confirm analytics/reconciliation; if a scheduled post stays stuck without an error, pause publishing and use the no-paid-tools GitHub Actions fallback.

## Reliability and security gates
- BrightBean GitHub issue #204 (opened October 5, 2026): Instagram video uploads reported 0-second duration and scheduled posts stuck. https://github.com/brightbeanxyz/brightbean-studio/issues/204 . Must verify real video upload/publish.
- Historical hosted Meta/Facebook OAuth issue #155 was closed October 7, 2026. Closure alone doesn't prove current OAuth for LINGAUX.
- No browser automation that asks for user's Meta or Instagram password; only official vendor OAuth with informed consent.
- Separate API keys by workspace and use minimum permissions. If a channel is disconnected or key is revoked, publishing must stop safely.
- Do not expose OAuth tokens, email addresses or analytics PII to public code.
- Hosted SaaS can change terms/outage; keep source campaign copy in GitHub as backup.
- Do not mark automatic publishing operational until approved content publishes successfully on schedule, and retries/reporting are tested.

## Decision log
Currently **BLOCKED ON OWNER BRIGHTBEAN SIGNUP AND SOCIAL-OAUTH AUTHORIZATION**. All other work stays in source control as unapproved draft content. No external service has been registered by ChatGPT.
