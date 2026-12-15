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

**Stuck on:** The deploy. The static build is ready, but pushing the
`out/` directory to a `gh-pages` branch through the bridge and enabling
GitHub Pages needs a separate step that did not finish today. The app
builds and tests pass locally; the live URL is tomorrow's first job, not
today's.

**Tomorrow:** Deploy to GitHub Pages and verify the live URL; run the
Lighthouse mobile check; start the Vercel plan (route handlers for
`/api/intake` and `/api/leads`); first customer conversation.
