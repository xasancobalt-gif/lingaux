# LINGAUX audience research — 30 November 2026

## Scope and editorial guardrails
Organic Instagram only; no spend, ads, DMs, spam, follower buying, permission changes, or duplicate social-post creation. The calendar remains the only editorial queue. Visual direction: near-black #06060A, restrained amber-gold, deep violet, white type, calm cinematic negative space. Use practical simple English. No guarantees, invented learner stories, testimonials, scores, accent promises, or automatic pronunciation/eye-contact claims.

## Fresh audience pain points and evidence

### 1. Having an idea but missing the moment to enter a meeting
A study of English as a Business Lingua Franca meetings analysed six internal meetings (293 minutes) and found participants used explaining as a pragmatic strategy to add context and improve shared understanding. A separate business-English teaching study identifies turn-taking, interrupting/dealing with interruptions and showing active listening as teachable discussion skills. These sources support a useful content angle: prepare a short floor-entry phrase, then make one concise point. They do not establish prevalence across all English learners.
- Research: https://onlinelibrary.wiley.com/doi/10.1111/modl.12717
- Research / teaching practice: https://revistas.udistrital.edu.co/index.php/calj/article/view/3929

### 2. Disagreeing without sounding personal or abrupt
The business-English discussion research above treats expressing opinions, interrupting, clarifying and managing turns as distinct pragmatic skills. This supports teaching a flexible frame such as “I see your point. One concern is…” followed by one reason. It must be presented as one possible register choice, not a universally correct phrase; workplace culture, seniority and context matter.
- Source: https://revistas.udistrital.edu.co/index.php/calj/article/view/3929
- Related empirical context: https://doi.org/10.22132/TEL.2019.86905

### 3. Leaving a conversation without confirming who does what
A short verbal recap can make an action, owner and deadline explicit and invite correction. This is a practical communication drill rather than a claim that the phrase itself guarantees fewer errors. Keep the examples hypothetical and label them as examples, not customer stories.
- Related workplace communication lesson: https://www.varsitytutors.com/learner/subjects/adult-esl-ell-intermediate/lessons/workplace-conversations-and-summaries

## Three original calendar additions

### #31 — Enter the meeting without waiting for a perfect sentence
Hook: “Have a point but can’t find the gap?”
Drill: “Can I add something here?” + one concise point. Suggest using it at a natural pause and adapting formality to context.

### #32 — Disagree with a reason, not a fight
Hook: “Disagree without making it personal.”
Drill: “I see your point. One concern is…” + one specific reason. Explain that context and tone matter.

### #33 — Close the conversation with clear next steps
Hook: “Finished the discussion? Confirm the next step.”
Drill: state the action, owner and deadline; ask “Have I got that right?” Use only commitments actually agreed.

## Calendar threshold and chronology
At the Monday 30 November 2026 campaign slot, Monday/Wednesday/Friday index counting from 12 October gives slot #22. The 30-entry calendar therefore has nine remaining indexed slots (#22–#30), below the 12-slot replenishment threshold. Appended #31–#33 after #30; the existing date-index cadence maps them to 21, 23 and 25 December 2026. Earlier entries are preserved byte-for-byte at the parsed-object level and in their original order. The scheduler's date-index approach does not backfill previously missed slots; do not treat old slots as published or blindly replay them.

## Product analytics snapshot
PostHog project timezone is UTC. Latest complete week reviewed: 23–29 November 2026. Project's configured test cohort (ID 262414) was excluded via the explicit test-account filter.
- Web overview: 3 visitors, 3 views, 3 sessions, 4 seconds average session duration, 66.67% bounce rate.
- Diagnostic conversion goal: 0 total conversions, 0 unique conversions, 0% conversion rate.
- Daily unique pageview users: 1 on 24 November and 2 on 29 November; zero on other days. Daily unique diagnostic starters: zero throughout.
- These are one-off aggregates, not governed metrics. The PostHog connection lacks data_catalog:read, so the governed catalog could not be checked. Very small counts are not enough to declare a creative winner or diagnose causality.
- Event schema confirms $pageview, diagnostic_started and priority_revealed exist. The wider signup/recording/review/drill/purchase funnel remains unverified in the current event schema.

Editorial response: use content that teaches one useful spoken move immediately, then a low-friction CTA: “Tap the link in bio to try the free speaking diagnostic.” Use UTM-tagged profile destination; do not rely on ordinary caption URLs being tappable. No hook is declared a winner from this traffic sample.

## BrightBean / GitHub Actions evidence
- Latest run #46 (28 November 2026) succeeded as a read-only monitor. Log: one Instagram connection verified; permission reported as create_posts; one recent item returned with status draft; zero campaign-tracked posts.
- Latest publishing attempt #45 (27 November 2026) selected calendar index 20 (“Reduce repetition”) and stopped safely with AUTOPILOT_PERMISSION_MISSING: upload_media.
- No LINGAUX campaign post is verified as scheduled or published.
- Owner-only blocker remains BrightBean authorization scopes create_posts, upload_media and publish_directly on the existing API key stored as GitHub Actions secret BRIGHTBEAN_API_KEY. Do not add inbox/reply scopes or change social-account permissions. Do not expose credentials.
- GitHub Actions remains the only publishing path. No duplicate posts were created.
