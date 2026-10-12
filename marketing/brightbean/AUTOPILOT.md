# LINGAUX Instagram — zero-cost growth autopilot
Last verified: 10 October 2026.

## What is running / what remains blocked
- **Active GitHub Actions schedule:** [LINGAUX Instagram Growth Autopilot (Free)](https://github.com/xasancobalt-gif/lingaux/actions/workflows/lingaux-instagram-autopilot.yml).
- **Mon/Wed/Fri 09:00 UTC:** pick a distinct English speaking tip, render a new 9:16 H.264/AAC Reel from a template, upload to BrightBean, wait for valid nonzero video metadata, and schedule publication 45 minutes later. GitHub cron timing is best-effort.
- **Mon/Wed/Fri 17:00 UTC:** check BrightBean for failed or overdue posts via its MCP API and fail the run if publication is stuck. No laptop, VPS, or n8n needed.
- **Content bank:** `marketing/brightbean/autopilot-calendar.json` contains **24 distinct original scripts**. The script stops rather than recycle a lesson if content runs out. An enabled weekly **LINGAUX AI Growth Ops** task has instructions to extend the calendar through GitHub when access is available; it cannot guarantee successful future writes.
- **Offline cloud dry run VERIFIED:** [run 38079843432](https://github.com/xasancobalt-gif/lingaux/actions/runs/38079843432), 22.4s, 720×1280, H.264, AAC, valid nonzero metadata, original instrumental synthesized in code. Reel available for 3 days as run artifact. No private videos or learner data used.
- **Real BrightBean monitoring VERIFIED:** [run 38080021148](https://github.com/xasancobalt-gif/lingaux/actions/runs/38080021148) authenticated, verified LINGAUX + one connected Instagram, successfully requested list_posts via BrightBean MCP. Zero autopilot posts yet.
- **Draft API earlier verified** and created post `7459d1d1-a32d-4c9a-bfc5-2b41df9f6775`; it is not a published post.
- **PUBLIC PUBLISHING NOT YET OPERATIONAL:** the current `BRIGHTBEAN_API_KEY` supports `create_posts` only. BrightBean requires `upload_media` and `publish_directly` for the two remaining operations. This is enforced server-side and must not be bypassed. We have not made a real media-upload/publish API call.

## The single required owner authorization (not routine approval)
In https://studio.brightbean.xyz/ , select LINGAUX:
1. Organization → API Keys → create a new **LINGAUX Organic Autopilot Publisher** key for the LINGAUX workspace, allowlisting **only the official LINGAUX Instagram account**.
2. Grant exactly `create_posts`, `upload_media`, `publish_directly`. Do NOT grant inbox, comments/replies, account administration, billing or unrelated social networks.
3. Copy the one-time plaintext `bb_studio_` token into the GitHub repository Actions secret `BRIGHTBEAN_API_KEY` at https://github.com/xasancobalt-gif/lingaux/settings/secrets/actions . Never paste it in chat or commit it.
4. Revoke the old draft-only key after confirming new access. Nothing else from the user is needed to trigger routine posts. A verified first scheduled publication is still required before declaring end-to-end success.

## Technical architecture
`marketing/brightbean/autopilot-calendar.json` (copy source)
→ `scripts/lingaux-growth/render_reel.py` (local-only Pillow + FFmpeg frame rendering and synthesized original ambient score)
→ `scripts/lingaux-growth/autopilot.mjs` (validates workspace, allowlist, key permissions and content selection)
→ BrightBean `/api/v1/media/` (upload)
→ BrightBean `/api/v1/media/{id}` (check processing + nonzero width, height, duration)
→ BrightBean `/api/v1/posts/` (schedule)
→ BrightBean hosted publisher → Instagram (official platform integration)
→ GitHub Actions monitor `/api/v1/mcp` (`list_posts`), alert on failed / 6-hour overdue.

Guardrails: GitHub workflow concurrency lock, date-based idempotency keys, duplicate content checks, no synthetic claims, no scraping, no auto replies, no outreach, no paid ads, no synthetic testimonials, no paid APIs, no unauthorised audio, no eye-contact/automated accent-score claims. The current reels use readable captions and original instrumental music *without narration* to avoid the previously unacceptable synthesized voice. Future licensed voiceover is optional only after adequate audio and usage-rights testing.

## Practical limitations
- Only the **one connected Instagram channel** is in scope. Other networks require separately authorized accounts; never claim they are connected automatically.
- GitHub Actions has limited free minutes for private repositories. This workflow is scheduled only three times weekly plus lightweight monitoring; monitor skips FFmpeg/Pillow installs. Do not enable usage beyond included free quota or paid runner plans. Check GitHub billing limits separately.
- BrightBean free hosted service and Meta platform APIs may change; no uptime guarantee. A green scheduled status is not publication. Its issue #204 reported an Instagram media-processing/publishing problem, so the script rejects zero-sized processed media and the monitor flags stuck publication.
- There is no paid, hosted generative-AI call during the three-times-weekly render. The current AI-created lesson bank and weekly AI Growth Ops task support editorial continuity, but are not a guaranteed self-healing creative agency. Do not invent performance data.
- To stop autopilot: disable the `LINGAUX Instagram Growth Autopilot (Free)` workflow in GitHub Actions, or revoke the limited publishing key in BrightBean. This does not cancel posts *already scheduled* within BrightBean; use its dashboard to cancel those.
