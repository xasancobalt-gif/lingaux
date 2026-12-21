# LINGAUX Growth OS — AI marketing team
Created 10 October 2026 · Operating mode updated 26 October 2026: autonomous zero-cost organic LINGAUX Instagram only, once publishing API scopes are valid; no routine per-post approval.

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
| Publishing Operator | Calendar content + rendered media + caption | Schedule through the verified $0 BrightBean integration, driven only by GitHub Actions | User has authorized autonomous organic publishing for the single allowlisted LINGAUX Instagram account once required API scopes are valid; fail closed on missing scope or invalid media. No per-post approval gate. |
| Analytics & Optimization | PostHog events, available free scheduler/channel reach and clicks, landing conversion | Weekly scorecard, top hooks, experiments | Aggregate data only; no PII in prompts |

## Cloud-first workflow
1. **Weekly growth cycle**: research public learner pain points, prepare original hooks and drills, validate claims and preserve calendar order. No user video, screenshots or private transcripts in model prompts; no routine approval request.
2. **Automated editorial gate**: validate the specific claim, on-screen language, CTA destination, brand styling and copyright/licensing; reject unsupported claims and invalid assets.
3. **Production**: Canva template with consistent LINGAUX visual identity → export cover/carousel; voice/video through approved source. Static cover is not a complete Reel.
4. **Scheduling**: use only the verified $0 hosted scheduler and the single allowlisted LINGAUX Instagram account. The user has authorized autonomous organic Instagram publishing; once API scopes are valid, schedule only calendar content that passes the workflow's media, duplicate and claim checks. Stop safely on API or media errors. No other channel is authorized.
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
- [ ] Keep operation restricted to the one allowlisted LINGAUX Instagram account. Current verified BrightBean key has `create_posts` only; publishing remains blocked until `upload_media` and `publish_directly` are present. Do not change social-account permissions or add inbox/reply scopes.
- [ ] Confirm brand logos and colors, then create one carousel and one video cover master in Canva.
- [ ] Record 2–3 founder-led example clips; keep original consent, release and provenance.
- [ ] Use the existing brand direction and automated editorial checks; routine per-post approval is not required under the user's standing organic-only authorization.
- [ ] Verify PostHog funnel: landing page → signup → diagnosticStarted → recording saved → assessment completed → drill open → premium purchase.
- [ ] After the required API scopes are valid, verify one real scheduled Instagram post, then continue autonomously and monitor each result. No always-on personal laptop needed; no guarantee that platform APIs or free hosting will remain available indefinitely.
- [ ] Daily moderation and weekly budget/quality review. No paid media spend or new subscriptions without explicit approval.

## Guardrails
Do not fabricate testimonials, claim an unapproved OpenAI partnership, make unsupportable "triple video scan" or accent guarantees, purchase followers, scrape private contacts, send unsolicited bulk email or run paid ads without approval. Ads require proven checkout and opt-in tracking consent. The user has authorized autonomous organic Instagram content and scheduling; no routine per-post approval is required. Stop safely and request intervention only for missing API authorization, publishing failure, or a genuine safety/claim uncertainty.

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


## Autonomous organic scope clarification — 26 October 2026
- Authorized: zero-cost organic content creation, calendar maintenance when the unpublished queue is below 12, Instagram-only rendering/scheduling/publishing through GitHub Actions and the verified BrightBean connection.
- Not authorized: paid tools, ads, spending, DMs, spam, follower purchases, other social channels, social-account permission changes, or enabling billing.
- Current hard blocker: the verified BrightBean key has `create_posts`; the publishing workflow also requires `upload_media` and `publish_directly`. The owner must create/store a narrowly scoped key in GitHub Secrets. Never expose credentials in chat, logs or commits. Do not add inbox/reply permissions.
- Current content status: the 24 calendar entries remain intact; all automation publish attempts observed so far stopped before media upload due to the missing scope. Monitoring should report returned recent-post counts separately from campaign-matched counts.


## Weekly growth review — 9 November 2026

Research and draft concepts are recorded in `marketing/research/2026-11-09-audience-insights.md`. New public learner signals include word-retrieval lapses, interview follow-up pressure, and difficulty expressing a first-language idea naturally in English. The brief contains three fact-checked, draft-ready content concepts and their practical drills.

### Analytics snapshot (2–9 November 2026, UTC)

- PostHog aggregate: 27 visitors, 175 pageviews, 49 sessions, about 8 minutes average session duration, and 30.6% bounce rate.
- Pageview → `diagnostic_started`: 1 of 27 unique people (3.7%).
- `diagnostic_started` → `priority_revealed`: 1 of 1 (100%, sample size one; not a stable conversion estimate).
- UTM content attribution is incomplete: the first-touch breakdown was overwhelmingly null, with one `link_in_bio` row. Current calendar captions include URLs, but ordinary Instagram caption URLs are not tappable; use a tagged profile link / Story link sticker and a “tap the link in bio” CTA for future organic content.
- The active event schema does not yet show the planned signup, recording-saved, assessment-completed, drill-open or premium-purchase stages. Add and verify those events before reporting the full product funnel.
- The PostHog metric catalog was unavailable to this connection because it lacks `data_catalog:read`; the figures above are one-off aggregates, not governed definitions. Low traffic and possible internal `/admin` visits require caution.

### Publishing state

- BrightBean monitor run #28 succeeded as a read-only check. It verified one connected LINGAUX Instagram account, returned one recent post with status `draft`, and found zero campaign-matched posts.
- Publish run #27 stopped safely at `AUTOPILOT_PERMISSION_MISSING: upload_media`. The monitor key exposes `create_posts`; the publisher requires `create_posts`, `upload_media` and `publish_directly`.
- No calendar post is verified as scheduled or published. Treat all 24 calendar entries as unpublished. Since the queue is not below 12, do not append new entries yet; the existing calendar was left unchanged.
- Owner-only action: create/store a narrowly scoped BrightBean publishing key in GitHub Actions secret `BRIGHTBEAN_API_KEY` with the three publishing scopes. Do not add inbox/reply scopes or change other account permissions.

### Next editorial test

Once publishing is unblocked, test word recovery, interview follow-up practice and meaning-first simple-English explanations as separate Reels. Keep the near-black / amber / deep-violet identity, show the actual drill, use the free diagnostic CTA through the tagged profile link, and evaluate aggregate diagnostic starts only after enough traffic accumulates.

## Weekly growth review — 16 November 2026

Research and three new evergreen posts are recorded in `marketing/research/2026-11-16-audience-insights.md`.

### New audience signals and content
- Learners report hesitation about asking for repetition because they worry about sounding rude or awkward. Treat Reddit examples as qualitative signals, not prevalence data.
- The CEFR Companion Volume supports three useful communication skills for content: asking for clarification/repetition, repeating back key details to confirm mutual understanding, and explaining information in a linear sequence.
- New calendar entries #25–#27 cover (1) asking for a missed detail, (2) confirming a key detail, and (3) explaining a process in order. They are original evergreen drills with no outcome guarantees or fabricated stories.

### Calendar replenishment
- The campaign started 12 October 2026 with Monday/Wednesday/Friday slots. The 16 November slot is entry #16, leaving 9 upcoming entries (#16–#24), below the 12-entry replenishment threshold.
- Appended #25–#27 after the existing #24; under the existing cadence they map to 7, 9 and 11 December 2026. All original 24 entries and their order were preserved.
- The monitor found zero campaign-matched posts. The 15 earlier date slots have passed without a verified campaign post. The existing script selects by date index, so failed publishing attempts do not automatically replay missed entries; treat queue recovery as a technical issue rather than assuming those entries will retry.

### PostHog snapshot (9–15 November 2026, UTC)
- 38 visitors, 215 pageviews, 77 sessions, average session duration about 8m 59s, bounce rate 42.86%.
- Pageview → `diagnostic_started`: 1/38 users (2.63%), average/median conversion time 2m 20s.
- `diagnostic_started` → `priority_revealed`: 0/1 users.
- `product_area_viewed`: 30 events — dashboard 15, profile 3, review 3, studio 3, academy 2, messages 2, community 1, practice 1. These are event counts, not unique people; the sample is too small for preference or winning-hook claims.
- Current event schema does not expose the planned signup, recording-saved, assessment-completed, drill-open or premium-purchase stages. Do not report the full funnel until these are instrumented and verified.
- The PostHog metric catalog remains unavailable to this connection because it lacks `data_catalog:read`; the above are one-off aggregate queries, not governed metric definitions.
- Editorial response: each Reel should demonstrate one practical speaking action immediately and use a clear “Tap the link in bio to try the free speaking diagnostic” CTA. Evaluate diagnostic starts only as more data accumulates.

### Publishing status
- Publish run #33 (13 November 2026, 16:57 UTC) failed safely before media upload with `AUTOPILOT_PERMISSION_MISSING: upload_media`.
- Monitor run #34 (13 November 2026, 22:24 UTC) succeeded read-only: one connected Instagram account, `create_posts` permission, one recent post with status `draft`, zero campaign-matched posts.
- No campaign post is verified as scheduled or published. The owner-only blocker remains a BrightBean key with `create_posts`, `upload_media` and `publish_directly`, stored as GitHub Actions secret `BRIGHTBEAN_API_KEY`. Do not add inbox/reply permissions or change account permissions.
- GitHub Actions remains the sole publishing path; no duplicate social posts were created.


## Weekly growth review — 23 November 2026

Research and three original evergreen posts are recorded in `marketing/research/2026-11-23-audience-insights.md`. Posts #28–#30 were appended to the calendar after #27; earlier entries were preserved.


### Research and editorial work
- Cambridge English teacher guidance supports follow-up questions after answers and prompts such as What/Where/Why; the CEFR Companion Volume describes asking follow-up questions for clarification and checking understanding. New #28 is a practical follow-up-question drill.
- British Council's grammar reference supports `could you` and `would you` as polite request frames. New #29 turns a direct command into a simple request and avoids claiming a form is always polite regardless of context.
- British Council B1 conversation resource models short phrases for keeping conversation going, including `How about you?`. New #30 uses an answer → detail → ask-back scaffold.
- The 2025 fillers study supports treating `um/uh` as potentially strategic planning signals, not automatically bad; however, existing calendar #03 and #05 already cover pauses/fillers, so we deliberately avoided repeating that angle.
- All new captions and drills are original, practical, evergreen and fact-checked against source guidance. No fabricated stories, testimonials, scores, guarantees, accent promises or unsupported automated pronunciation/eye-contact claims.

### Calendar replenishment
- At the 23 November slot, the campaign has 27 entries; by calendar-index counting, #19 is today's slot and #19–#27 (9 current/future slots) remain. Because the active queue is below the 12-slot replenishment threshold, #28–#30 were appended, mapping to 14, 16 and 18 December 2026. The active sequence now has 12 slots (#19–#30).
- All original 27 entries remain in order; no earlier entry was edited or removed. JSON parses, IDs are unique, every new post has 5 slides and caption length is within the autopilot limit. The date-index selection still does not replay missed entries #01–#18; treat these as a backlog recovery issue, not published content.

### PostHog snapshot (16–22 November 2026, UTC)
- 6 visitors, 6 pageviews, 6 sessions, 0 seconds average session duration, 100% bounce rate (test-account filtering enabled).
- Daily pageviews: 2 on 17 Nov, 2 on 18 Nov, 2 on 19 Nov; 0 on other days in this window.
- Funnel: 6 pageview users → 0 `diagnostic_started` → 0 `priority_revealed`. One-off queries; the connection lacks data-catalog scope. Very small sample, no creative or conversion conclusions.
- Editorial response: keep Reels self-contained with one practical drill and a consistent tagged profile-link CTA. No hook is declared a winner from this sample.

### BrightBean / Actions
- Run #40 (20 Nov 2026, 22:59 UTC) succeeded as a read-only monitor: one connected Instagram account, `create_posts`, one recent `draft`, zero campaign-matched posts.
- Run #39 (20 Nov 2026, 17:32 UTC) failed safely with `AUTOPILOT_PERMISSION_MISSING: upload_media`. Run #38 (18 Nov 2026, 23:19 UTC) also read-only monitor success with zero campaign matches.
- No campaign post is verified as scheduled/published. Today's 23 Nov publish run has not occurred yet at the time of review. The owner-only authorization remains a BrightBean key with `create_posts`, `upload_media` and `publish_directly` stored as GitHub Actions secret `BRIGHTBEAN_API_KEY`. No inbox/reply scopes or account permissions changed.
- GitHub Actions remains the only publishing route. No duplicate posts were created.


## Weekly growth review — 30 November 2026

Research and three original evergreen posts are recorded in `marketing/research/2026-11-30-audience-insights.md`. Posts #31–#33 were appended after #30; earlier entries were preserved.

### Research and editorial work
- Research on English as a Business Lingua Franca meetings (six meetings, 293 minutes) describes explaining as a strategy for adding context and shared understanding. Business-English teaching research also identifies turn-taking, managing interruptions and active listening as teachable discussion skills. This supports #31 on entering a meeting with a short phrase and one clear point.
- #32 teaches one possible disagreement frame: “I see your point. One concern is…” followed by one reason. It is contextual language guidance, not a universally appropriate formula.
- #33 teaches a concise action/owner/deadline recap and a confirmation check. The example is instructional, not a customer story or a guaranteed error-prevention claim.
- All three are original five-slide evergreen posts. No fake stories, testimonials, scores, guarantees, accent promises, or automatic pronunciation/eye-contact claims.

### Calendar replenishment
- On 30 November, the Monday/Wednesday/Friday index from 12 October maps to slot #22. With 30 entries, nine indexed slots (#22–#30) remain, below the 12-slot threshold. Appended #31–#33, mapping to 21, 23 and 25 December 2026. Existing entries are unchanged and in order.
- Calendar parses as JSON; 33 unique IDs; each new entry has 5 slides and captions below 2,200 characters.
- Date-index selection does not replay missed historical slots. Do not call those posts published or blindly backfill them.

### PostHog snapshot (23–29 November 2026, UTC)
- Active project timezone: UTC; test cohort 262414 explicitly excluded.
- Web overview: 3 visitors, 3 views, 3 sessions, 4 seconds average session duration, 66.67% bounce rate.
- Diagnostic goal: 0 total conversions, 0 unique conversions, 0% conversion rate.
- Daily unique pageview users: 1 on 24 Nov and 2 on 29 Nov; zero on other days. Daily unique diagnostic starters: zero all week.
- These are one-off aggregates, not governed metrics. The PostHog connection lacks data_catalog:read, so the metric catalog could not be checked. The sample is too small to declare a winning hook or infer causality.
- Schema confirms $pageview, diagnostic_started and priority_revealed. Full signup/recording/review/drill/purchase funnel remains unverified.
- Editorial response: show one practical spoken move immediately, then “Tap the link in bio to try the free speaking diagnostic.” Use the tagged profile destination; do not rely on ordinary caption URLs being tappable.

### BrightBean / Actions
- Latest run #46 (28 Nov 2026) succeeded as a read-only monitor: one Instagram connection, create_posts permission, one recent draft, zero campaign-tracked posts.
- Latest publish attempt #45 (27 Nov 2026) selected #21 “Reduce repetition” and stopped safely with AUTOPILOT_PERMISSION_MISSING: upload_media.
- No campaign post is verified as scheduled or published. Owner-only action remains a BrightBean key with create_posts, upload_media and publish_directly stored as GitHub Actions secret BRIGHTBEAN_API_KEY. Do not add inbox/reply scopes or change account permissions.
- GitHub Actions remains the sole publishing path; no duplicate posts were created.


## Weekly growth review — 7 December 2026

### Research and editorial
- Public learning resources support short clarification and confirmation phrases: British Council LearnEnglish's checking-understanding lesson teaches repetition and checking an interpretation; BBC Learning English Office English (28 April 2025) discusses clarifying instructions and checking shared understanding.
- A 2025 workplace-meeting study examines how participants present problems and justify requests for help. A 2025/2026 TESOL Quarterly study examines obstructive silence in EFL classroom interaction; do not generalize classroom findings into workplace prevalence.
- Added original evergreen posts #34–#36: repair a misunderstanding in a group call; explain a delay with a factual update; give a concise completed/doing/next status update. Each has five slides, a practical drill and a tagged diagnostic CTA. No invented stories, testimonials, scores, guarantees or unsupported automated assessment claims.
- Research brief: `marketing/research/2026-12-07-audience-insights.md`.

### Calendar replenishment
- Campaign starts 2026-10-12; Monday/Wednesday/Friday index places 2026-12-07 at slot #25. Calendar had 33 entries, leaving 9 indexed current/future slots (#25–#33), below the 12-slot threshold. Appended #34–#36 for 9, 11 and 14 December 2026.
- Existing entries retained in order. JSON was parsed before writing; after writing, re-fetch and verify JSON, unique IDs, 5-slide structure and caption length <= 2200 before treating the update as complete.

### Analytics and publishing
- This run's PostHog metric catalog is not accessible: the connected API key lacks `data_catalog:read`. Per the PostHog query rules, do not derive funnel counts without first checking the governed metric catalog and event schema. No new analytics figures are claimed in this review.
- The GitHub connector exposed file reads/writes and workflow-run detail tools but no repository-wide latest workflow-run listing tool. Latest run status therefore could not be freshly verified in this run. Previous verified state remains a BrightBean publisher scope requirement of `create_posts`, `upload_media`, and `publish_directly`; never infer that this has changed.
- `autopilot.mjs` still selects posts by calendar index and does not replay missed slots. Do not blindly replay old entries or bypass GitHub Actions.


## Weekly growth review — 14 December 2026

### Research and editorial
- A 2026 qualitative study of 137 Malaysian graduates reports perceived gaps between academic English and workplace communication, including anxiety and feedback described as vague or non-actionable. This is a specific sample, not a global prevalence estimate: https://link.springer.com/article/10.1186/s40862-026-00450-4 and https://shdl.mmu.edu.my/16672/.
- A 2026 English-at-work lesson discusses difficulty following multiple speakers, accents and unfamiliar meeting vocabulary; a 2025 practice-learning study reports that some international social-work and nursing students struggled with mutual understanding and asking for repetition. Keep these claims scoped to their contexts: https://www.youtube.com/watch?v=uzAjQqQupiQ and https://www.tandfonline.com/doi/full/10.1080/02615479.2025.2497886.
- Open University discussion guidance identifies unclear information, lack of questions and unclear decisions as common discussion problems: https://www.open.edu/openlearn/mod/oucontent/view.php?id=88998&section=_unit2.3.3.
- Added original posts #37–#39: ask for actionable feedback; clarify one point in a fast meeting; organize a point with reason and example. Each has five slides, a short drill and tagged diagnostic CTA. No invented stories, testimonials, scores, guarantees, accent promises or unsupported automatic pronunciation/eye-contact claims.
- Research brief: marketing/research/2026-12-14-audience-insights.md.

### Calendar replenishment
- Campaign start 2026-10-12; Monday/Wednesday/Friday indexing places 2026-12-14 at slot #28. With 36 posts, the 9 current/future slots #28–#36 were below the 12-slot threshold. Appended #37–#39 for 16, 18 and 21 December 2026.
- All previous 36 entries retained in order. Re-fetch and validate JSON, unique IDs, five-slide structure and caption length before treating the write as complete.

### Actions and publishing
- Latest observed Actions run #58 (12 Dec 2026) was a successful read-only monitor: one connected Instagram account, create_posts permission, one recent BrightBean item with status draft, zero campaign-tracked posts. No campaign post is verified as published or scheduled.
- Run #57 (12 Dec 2026) failed before any BrightBean publishing call: the workflow selected publish from the 09:00 UTC cron, but the runner's current date was Saturday and autopilot.mjs rejected it because publishing is restricted to Monday/Wednesday/Friday. This reveals a scheduler-delay/date-selection defect: GitHub scheduled runs can arrive after the intended cron date; using runner's current UTC date is unsafe. Fix should derive the intended posting slot from the scheduled event/explicit date and enforce idempotency, never bypass weekday/content checks or blindly replay missed posts. No script change made in this review.
- BrightBean monitor still exposes create_posts only; actual publishing requires create_posts, upload_media and publish_directly. Owner must provide a narrowly scoped publishing key in BRIGHTBEAN_API_KEY; do not add inbox/reply permissions or change social-account permissions.

### PostHog
- The connected PostHog API key lacks data_catalog:read, so metric-list and metric-describe are unavailable. Per the governed analytics workflow, no new visitor, conversion or funnel counts were derived this week. The current evidence is insufficient to declare a winning hook.
- Next editorial tests should remain practical: ask for specific feedback, ask one targeted clarification, and structure one point with a reason/example. Keep the tagged profile-link CTA and judge only when trustworthy aggregate diagnostic-start data is available.


## Weekly growth review — 21 December 2026

### Research and editorial
- Public learner/teaching resources identify practical group-meeting interaction needs: entering or holding a turn, inviting specific contributions, managing turn-taking, and keeping discussion purposeful. British Council TeachingEnglish's Meetings (2) material covers interruption phrases, holding the floor, inviting others and checking understanding. University of Melbourne group-speaking guidance recommends respectful entry phrases and focused input. Cambridge Assessment English's interactional-competence research includes turn-taking, conversation management, listening/responding and helping a partner.
- Added original posts #40–#42: (1) ask to finish a point after an interruption, (2) invite a specific opinion, and (3) refocus a drifting discussion on its decision. Each has five slides, a practical drill and tagged free-diagnostic CTA. Context and tone caveats are explicit; no universal etiquette claim or fabricated learner story.
- Research brief: marketing/research/2026-12-21-audience-insights.md.

### Calendar replenishment
- Campaign start 2026-10-12; Monday/Wednesday/Friday indexing places 2026-12-21 at slot #31. Calendar had 39 entries, leaving 9 current/future slots (#31–#39), below the 12-slot threshold. Appended #40–#42 for 23, 25 and 28 December 2026.
- Original 39 entries retained in order. Post-write verification: JSON parses, 42 unique IDs, five slides per new post, captions under 2,200 characters, and unique UTM content tags.

### GitHub Actions / BrightBean
- Latest run #64 (18 December 2026, 20:58 UTC) succeeded as a read-only monitor. Its log confirms one connected Instagram account, permission create_posts, one returned recent item with status draft, and zero campaign-tracked posts.
- Latest publish run #63 (18 December 2026, 15:35 UTC) selected calendar slot #30, Small-talk response loop, then stopped safely with AUTOPILOT_PERMISSION_MISSING: upload_media. No publication is confirmed.
- Publisher still requires create_posts, upload_media, and publish_directly; current monitor key exposes create_posts only. Owner action remains to supply a narrowly scoped BrightBean key in GitHub Actions secret BRIGHTBEAN_API_KEY. Do not add inbox/reply permissions or change account permissions.
- The script uses runner current UTC date for slot selection. GitHub scheduled jobs can be delayed; keep this defect on the technical backlog and do not blindly replay old entries. No autopilot script change was made.

### PostHog
- The PostHog connection's metric-list and metric-describe are hidden because it lacks data_catalog:read. Governed metrics and event schema therefore could not be checked; no weekly visitor/funnel figures are claimed.
- No new hook is declared a winner. Continue self-contained practical drills and use diagnostic-start data only after governed analytics access and sufficient sample size are available.
