# LINGAUX — BrightBean Studio $0 Hosted Pilot
Status (10 Oct 2026): **Instagram connected; BrightBean API verified; first draft created; new GitHub Actions cloud video rendering and monitoring tested; publishing awaits a separately scoped media+publish key.** See [AUTOPILOT.md](AUTOPILOT.md) for the current authoritative status.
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
**10 October 2026 update:** Owner reports the LINGAUX workspace is ready and Instagram is connected via BrightBean OAuth. The `BRIGHTBEAN_API_KEY` Actions secret exists, but a real manually dispatched verification failed before networking due to a malformed token. The ChatGPT-assisted Desktop Commander run at https://github.com/xasancobalt-gif/lingaux/actions/runs/38072306755 confirms the same. The expected private bearer key format begins `bb_studio_`; the secret value itself is write-only and has not been read, printed or exposed. Owner must issue/recover the original one-time plaintext key and replace GitHub secret **without posting it in chat**. After replacement, ChatGPT can directly trigger the read-only `operation=check` via the Desktop Commander's existing secure Git credential, so owner does not need to click Run workflow. A real BrightBean API test remains unverified.

**Offline simulation:** 7 of 7 scenarios passed on authorized LENOVO desktop using a mocked `fetch` and a fake unusable token. Covers success `--check`, safe unscheduled `--draft`, rejection of `publish_directly`, wrong workspace, absent/duplicate accounts, and absent draft permission. Mock simulation does not establish valid hosted credentials or actual publishing. No real draft was created and no post was scheduled or published.


## Verified live activation — 10 October 2026
- ✅ GitHub Actions check succeeded: https://github.com/xasancobalt-gif/lingaux/actions/runs/38074516587 . Authenticated to BrightBean Studio API, checked exact LINGAUX workspace, exactly one Instagram account, `create_posts` permission, and confirmed `publish_directly` / `reply_from_inbox` absent. Real API call; no draft created by this run.
- ✅ First unscheduled Instagram draft created successfully: https://github.com/xasancobalt-gif/lingaux/actions/runs/38074571780 . BrightBean returned post ID `7459d1d1-a32d-4c9a-bfc5-2b41df9f6775` and the script completed with `STATE=DRAFT`, **not scheduled or published**. Caption source: `marketing/brightbean/drafts/ig-reel-01.json`. No media was uploaded or attached.
- ⚠️ NEXT: Founder reviews the draft and a complete, original licensed video or carousel asset is produced and attached. Only then consider explicitly approved publish/schedule test. The automation key deliberately lacks permission to publish. Do not grant that permission merely to accelerate setup; retain manual approval and verify actual publication on Instagram.
- No added paid tools, hosting, ads or billable AI inference required for this pilot.

## Creative revision — 11 October 2026
- First caption-only BrightBean draft remains `7459d1d1-a32d-4c9a-bfc5-2b41df9f6775`; **not scheduled or published**.
- Original generated Reel contained an unusable synthesized narration. The approved replacement is `/mnt/data/lingaux_reel_01_sound_revised.mp4` (21.55 s, H.264 720×1280 video, AAC soundtrack) with **instrumental music only, no robotic voice**. Local corrected file SHA-256: `e0d4c6c0db0ea292ecbf52f1dcd921f6b08db5b8cba4eca24d9a9218f69d90db`; identical copy also exists in user Downloads, but is not yet uploaded to BrightBean.
- The existing `BRIGHTBEAN_API_KEY` has `create_posts` only. BrightBean requires additional `upload_media` to upload a video and `publish_directly` to schedule. Do not silently grant or bypass either permission. If video upload is completed from owner-signed-in Studio, attach it to the existing unscheduled draft, validate processing and dimensions, and await approved publish timing.
