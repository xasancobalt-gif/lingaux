# LINGAUX Growth OS — AI marketing team
Created 10 October 2026 · Launch state: DRAFTS ONLY until channel connection and approval.

## Strategy
**Promise we can substantiate today:** Record a real speaking take, inspect your transcript, identify one communication weakness, practice a targeted drill, and repeat. The current diagnostic has *transcript-based coaching and self-review video playback*; no automated face, eye-contact, vocal quality, pronunciation or posture scoring.
**Differentiator:** One actionable bottleneck rather than vague English-learning motivation. Practical speaking confidence, not "perfect American accent in 30 days."
**Initial English-speaking audiences:** (1) college students preparing for interviews, (2) early-career professionals freezing on calls or meetings, (3) solo English learners wanting structured practice.
**Primary conversion:** free diagnostic signup at https://lingaux.online/start. **Secondary:** return for today's drill, then unlock paid Plus if proven useful. Keep pricing accurate to the live site.
**Voice:** direct, encouraging, specific, no shame or false promises. Show real 15–30 sec examples instead of unverifiable before/after claims.

## Six-agent team (roles / handoffs)
| Role | Input | Output | Gate |
|---|---|---|---|
| Research Analyst | Public discussions, search trends, analytics | Buyer objections, 10 hooks and relevance evidence | No scraped private learner data; cite public facts |
| Campaign Strategist | Approved product claims + audience segment | Weekly theme, CTA, channel selection, brief | One clear objective and hypothesis |
| Scriptwriter & Coach | Brief + real English mistakes | 15–45 second script, corrected sentence and practical drill | Language expert QA; don't invent measured scores |
| Creative Producer | Approved script, LINGAUX logo, brand kit | Canva Reel cover, carousel, subtitle brief, storyboard | Accessible captions, readable mobile sizing |
| Publishing Operator | Approved visual/video + caption | Approved draft / cloud schedule through verified $0 scheduler (BrightBean pilot; GitHub Actions fallback) | NO autopublish before owner approval and channel authorization |
| Analytics & Optimization | PostHog events, available free scheduler/channel reach and clicks, landing conversion | Weekly scorecard, top hooks, experiments | Aggregate data only; no PII in prompts |

## Cloud-first workflow
1. **Weekday creative brief**: AI drafts three hook concepts, one full production script and one measurable experiment. Send to founder for review. No user video, screenshots or private transcripts in model prompts.
2. **Editorial gate**: review the specific claim, accuracy of on-screen language, CTA destination, brand styling and copyright/licensing.
3. **Production**: Canva template with consistent LINGAUX visual identity → export cover/carousel; voice/video through approved source. Static cover is not a complete Reel.
4. **Scheduling**: Use only a verified $0 hosted scheduler, after connecting and testing authorized LINGAUX social accounts. Schedule only an approved asset. Respect media requirements (IG Reels and TikTok need video; YouTube Shorts need actual video and audience setting). Default to save-as-draft/review, NOT immediate publication.
5. **Analytics**: compare outbound profile/link visits, onboarding start and diagnostic completion; pick one hook/topic experiment each week. Do not optimize vanity impressions alone.
6. **Iteration**: pause underperforming formats; replicate repeatably successful, evidence-backed hooks. Keep AI outputs auditable.

## Existing connections (10 October)
- LINGAUX PostHog client credentials present in Production, but event delivery/funnel correctness requires verification.
- Canva has an existing **LINGAUX Visual Direction** design (8 pages; ID `DAHXDT-UEVo`). It specifies near-black `#06060A`, restrained amber-gold and deep violet, white text, Cormorant headlines, Montserrat body, calm cinematic negative space, human warmth and subtle glass/metal. Do not use generic robots, clutter, flashy neon gaming or cyberpunk. A configured Canva Brand Kit was not found; templates still need to be made.
- Existing visual reference: https://www.canva.com/d/NB5V5HeyROZvD9-
- The user explicitly requires **no paid tools or new paid hosting**. Do not use Metricool or other subscription schedulers. The leading zero-cost cloud candidate is BrightBean Studio, which advertises a free hosted offering; a known open issue (#204) reports posts stuck as scheduled, so trial reliability before any real campaign. GitHub Actions publisher is the controlled backup.
- The ChatGPT plan partner application remains unapproved; it does not authorize use of ChatGPT user tokens for our backend.
- Gemini is configured in LINGAUX for the product. Do not quietly reuse the same API key or billing allocation for bulk marketing AI jobs.

## Activation checklist
- [ ] Confirm official LINGAUX Instagram, YouTube, Facebook and/or LinkedIn accounts; test only authorized accounts with BrightBean's advertised free hosted option, starting with a nonpromotional pilot post. If Meta OAuth or publishing fails, implement a narrowly scoped GitHub Actions alternative.
- [ ] Confirm brand logos and colors, then create one carousel and one video cover master in Canva.
- [ ] Record 2–3 founder-led example clips; keep original consent, release and provenance.
- [ ] Approve the first 7 days of copy and visual direction.
- [ ] Verify PostHog funnel: landing page → signup → diagnosticStarted → recording saved → assessment completed → drill open → premium purchase.
- [ ] Schedule cloud-side only after owner review, real publish testing and verified API permissions. No always-on personal laptop needed; no guarantee that platform APIs or free hosting will remain available indefinitely.
- [ ] Daily moderation and weekly budget/quality review. No paid media spend or new subscriptions without explicit approval.

## Guardrails
Do not fabricate testimonials, claim an unapproved OpenAI partnership, make unsupportable "triple video scan" or accent guarantees, purchase followers, scrape private contacts, send unsolicited bulk email or run paid ads without approval. Ads require proven checkout and opt-in tracking consent. All post drafts are editable and require founder review until the pilot succeeds.

## KPI scorecard (first 30 days; set targets after baseline)
- Reach and 3-second hold rate (creative signal), completed video views.
- Visits to https://lingaux.online/start tagged by post and channel.
- Signup conversion; first recording completed; first review generated; 7-day return rate.
- Free-to-paid upgrades per tracked campaign; confirmed revenue and refund/support complaints.
- Actual AI inference cost per completed assessment vs paid conversion, where provider billing is known.

Marketing channels can be connected to a cloud scheduler without installing n8n on the user's laptop. Do not claim the team is autopublishing until it actually is.

## Scheduler decision (GitHub research, 10 October 2026)

**Pilot:** BrightBean Studio, https://github.com/brightbeanxyz/brightbean-studio, free hosted claim https://brightbean.xyz/studio/ . AGPL-3.0, active repository with scheduling, content approval, analytics, direct first-party platform integrations and agency workspaces. This is a third-party service; verify privacy/security and whether relevant accounts connect, and test both immediate and scheduled publishing. Open incident reported on 5 October: https://github.com/brightbeanxyz/brightbean-studio/issues/204 (Instagram uploads stuck scheduled). A previous Instagram OAuth issue (#155) closed on 7 October; closure is not proof of reliability for our account.

**Fallback:** GitHub Actions free included runner quota plus LINGAUX's existing Vercel + Supabase, built as an approval-first queue and official Meta/YouTube API adapters. No paid scheduler, VPS, extra database, or personal-PC reliance, but workflow schedules can be delayed/skipped, and the platform developer apps/scopes may require review. Avoid blindly installing unreviewed tiny repositories that would control social-account tokens. Lightweight reference implementation: https://github.com/hagentx/instagram-autopost . GitHub's policy: public standard runners free; private repositories have included minutes and can incur costs if exceeded. https://docs.github.com/en/billing/concepts/product-billing/github-actions .

**Not selected for zero-budget hosting:** Postiz (https://github.com/gitroomhq/postiz-app, mature, AGPL-3.0) needs Docker, Postgres, Redis, Temporal and an always-on host. Mixpost Lite (https://github.com/inovector/mixpost, MIT) likewise needs a host. Do not confuse free source code with free operation.
