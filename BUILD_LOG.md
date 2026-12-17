# Build log

One entry per day for all 6 days, in the exact format from the brief.

## Day 1 — 2026-12-15

**Hours worked:** 3

**Shipped today:** Public repo created at
https://github.com/surendra2304/meterline-llm-cost-optimizer; Next.js 15
+ TypeScript scaffold with static export; deterministic cost engine
(`src/lib/engine.ts`) with the five levers in fixed order (downgrade →
caching → batch → routing → Meterline 20%) and a test proving levers
never double-count; price catalog for 21 models across 7 providers
(OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq, Together AI) with
every price traced to an official pricing page in PRICING_SOURCES.md;
working multi-line workload form with localStorage persistence; results
page with headline numbers, per-line breakdown, top-3 model comparison
and a lever-contribution chart; intake JSON-schema validator with 6
tests; CI workflow (lint + typecheck + tests + build); README,
ARCHITECTURE, MODEL_TIERS, PROMPTS, TESTS and DEVLOG.

**Learned:** Llama 3.3 70B is Enterprise-only on Groq and off Together
serverless as of this week — the "obvious" open-weight pick is not
actually buyable, and the catalog would have been wrong if I had copied
last month's prices. Checking the live pricing page beats trusting any
single tracker. Also: tier numbers run the "wrong" way (1 is best, 4 is
cheapest) and I wrote the downgrade filter backwards on the first pass.

**Stuck on:** ESLint config. `eslint-config-next` 15.3 still ships legacy
(eslintrc-style) configs, so the documented flat-config import fails
under ESM; fixed with `@eslint/eslintrc` FlatCompat and pinned it as a
direct dependency. The deploy itself worked: the static build is live at
https://surendra2304.github.io/meterline-llm-cost-optimizer/ (HTTP 200,
verified 15 Dec ~18:55 IST).

**Tomorrow:** Deploy to GitHub Pages and verify the live URL; run the
Lighthouse mobile check; start the Vercel plan (route handlers for
`/api/intake` and `/api/leads`); first customer conversation.

## Day 2 — 2026-12-16

**Hours worked:** 3

**Shipped today:** Manual Lighthouse-criteria audit of the deployed
site plus fixes (below); results-page polish (monthly savings and
%-of-bill in the headline, per-line savings line, "Recommended"
badge and row highlight in the top-3 table, lever share percentages,
zero-saving levers dimmed, tables scroll safely on mobile);
MODEL_TIERS.md re-checked against the Artificial Analysis
Intelligence Index (2026-12-15 snapshot) and LMArena Text/WebDev
boards, with findings and two flagged ambiguities written into the
file; first drafts of GTM.md, UNIT_ECONOMICS.md, METRICS.md and
LANDING_COPY.md; CUSTOMER_CONVERSATIONS.md created with outreach
script, questions and candidate channels.

**Learned:** I could not run Lighthouse itself from my build
environment: the only Chrome available refuses headless startup, a
downloadable Chrome build failed on TLS, and Google's PageSpeed
Insights API returned 429 (daily quota). So there are no Lighthouse
scores to report today — inventing them would be worse than the gap.
Instead I audited the deployed page against the same criteria by
hand. What I found and fixed: `/favicon.ico` 404'd (a console error
and a Best Practices hit) — added an SVG icon; no Open Graph/Twitter
tags or theme-color — added both; tap targets under 44px (small
buttons ~32px, inputs ~40px, range sliders) — raised all to a 44px
minimum; 3-column results tables could overflow a 360px viewport —
wrapped in horizontal-scroll containers. What already passed:
viewport meta present, `lang="en"`, every input labelled, focus
rings visible, contrast pairs all ≥4.5:1, HTTPS, system fonts, no
images, static export with 111 kB First Load JS. A real Lighthouse
run on the deployed URL is still owed and stays on the list until
the scores exist. Also learned from the tier re-check: Artificial
Analysis scores Gemini 4 Neon (62) above Gemini 4 Carbon (60) while
LMArena Text ranks Carbon #1 — the boards genuinely disagree, so
MODEL_TIERS.md now says so instead of pretending one source settles
it.

**Stuck on:** The first customer conversation. None happened today:
it needs my own network (PyNyx contacts, SRKR peers), and I won't
fabricate one or cold-message strangers. CUSTOMER_CONVERSATIONS.md
records this honestly with the outreach script ready to send.
Lighthouse scores are the other open item, for the environment
reasons above.

**Tomorrow:** Send the outreach messages and hold the first
conversation; Vercel deploy with `/api/intake` (server-side key,
schema validation, manual-form fallback); retry a real Lighthouse
run against whichever URL is live.

## Day 3 — 2026-12-17

**Hours worked:** 2

**Shipped today:** Plain-English intake end to end in code:
`POST /api/intake` route handler calling Gemini 3.5 Flash-Lite
(temperature 0, JSON mode, 1,024 max output tokens, 8s timeout) with
the prompt in `src/lib/intake-prompt.ts` quoted verbatim in PROMPTS.md
(v2: provider defaults, per-day/week/year conversion, round-estimate
rule); schema validation of every LLM answer in code; review-and-edit
step in the UI with inferred fields listed per line and results hidden
until the user confirms; manual-form fallback on every failure path
(no key, timeout, provider error, invalid JSON, schema mismatch, rate
limit, daily cap); abuse protection (2,000-char input cap, 10
calls/hour/IP, $5/day spend cap counted before each call plus a
1,000-call/day backstop — in-memory per instance for now, documented
honestly in ARCHITECTURE.md). The LLM only fills the form; all cost
math stays deterministic. 9 new intake tests (30 total, all passing;
lint and typecheck clean). The v2 prompt was run for real against the
live model on 10 workload descriptions including the documented
breaking case ("We use Claude for everything, maybe a million
requests, not sure about tokens" → one line, Claude Sonnet default,
1,000,000/month, round inferred token estimates, everything estimated
flagged): 9/10 produced schema-valid lines, the 10th (no workload at
all) correctly returned an empty list and fell back. Full inputs,
outputs and verdicts are in PROMPTS.md. `next.config.ts` now builds a
full server by default (Vercel) and a static export only under
`DEPLOY_TARGET=gh-pages`; `vercel.json` added. Local verification:
server build serves `/` (200) and `/api/intake` returns 503 +
`fallback: true` with no key configured, 400 on empty/bad JSON; the
client bundle and repo contain no key (grep-verified).

**Learned:** The breaking case behaves exactly as hoped once provider
defaults and the round-estimate rule exist — vague in, visibly-round
flagged estimates out, no invented precision. One judgement call to
watch: "Gemini … quality is critical" picked the frontier model over
the provider default; it is marked inferred and the review step is the
mitigation. Also: Lighthouse still cannot run from this environment —
PageSpeed Insights API returned 429 (daily quota 0 for the shared
project), the only Chrome refuses headless startup
("Hatch WebGL domain policy is required for browser startup"), and a
downloadable Chrome build returned 403. No scores are claimed; the
Day 2 manual audit stands, re-checked today against the live page
(lang, viewport, theme-color, OG/Twitter tags, icon 200, labelled
inputs, 112 kB First Load JS, HTTPS).

**Stuck on:** The Vercel deploy itself. The Vercel connector is not
connected to any account (`status: not_connected`), and connecting it
needs the account owner to sign in — that step cannot be done from
this build environment, and no Vercel URL is claimed until it exists.
Everything Vercel needs is ready: server build, `vercel.json`, and one
environment variable (`GEMINI_API_KEY`, server-only; a fresh free-tier
key in Google AI Studio is the right source, pasted into Vercel env
vars by the owner — never into the repo). Until then the live site
remains the GitHub Pages static build, where intake correctly falls
back to the manual form. First customer conversation also still
outstanding (needs my own network; not fabricated).

**Tomorrow:** Connect Vercel, set `GEMINI_API_KEY`, deploy, verify
`/api/intake` live (success + fallback), run Lighthouse against the
Vercel URL; Day 4 backend (Supabase leads, Resend email, shared
rate-limit/cap counters, shareable `/report/[id]` + OG image);
customer conversations.
