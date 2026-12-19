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

## Day 4 — 2026-12-18

**Hours worked:** 3

**Shipped today:** Lead capture with a real backend, shareable
reports, and the abuse-protection counters moved server-side.
`POST /api/leads` (email required; company, role and monthly-spend
band optional) validates the payload, recomputes the report on the
server from the submitted workload lines (client totals are never
trusted), stores the lead privately and a separate public report with
email/company/role stripped by construction, and returns a shareable
`/report/[id]` URL (unguessable 12-char id) with Open Graph + Twitter
`summary_large_image` tags and a per-report dynamic OG image
(`next/og`) showing the annual savings figure. Storage sits behind one
interface (`src/lib/store.ts`): Supabase via plain PostgREST fetch is
preferred when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set
(schema + RLS in `supabase/schema.sql`, leads service-role-only), and
the live deployment uses a private Vercel Blob store provisioned on
the existing Vercel project today, because creating a Supabase
project needs an interactive account sign-in that was not available
to the build environment — switching later is env-only, no code edit,
and with neither backend configured the endpoint returns an honest
503 instead of pretending a report was saved. Transactional email is
wired through Resend (`src/lib/email.ts`, server-only key, sandbox
sender until a domain is verified) but no Resend account/key exists
yet, so the API returns `emailStatus: "not_configured"` and the UI
shows the report link saying exactly that — no email is claimed sent.
Abuse protection: per-IP sliding-window rate limits on both endpoints
(10 intake/hour, 5 lead saves/hour, `X-RateLimit-*` headers,
`Retry-After` on 429; rate-limited requests never consume spend
budget), and the hard $5/day LLM cap now also counts worst-case
estimated cost (input ≈ chars/4 at $0.30/1M + full 1,024-token output
cap at $2.50/1M, under $0.01/call) in the persistent backend counter
before each call, on top of the in-memory counter and the
1,000-call/day backstop — so the cap is global across instances, and
a backend read failure still leaves the instance capped. 10 new tests
(40 total, all passing; lint, typecheck and production build clean).
Deployed to the existing Vercel project (commit `757a6e3`, deployment
READY): live `GET /api/health` returns
`{intakeConfigured: true, store: "vercel-blob", emailConfigured: false}`,
home page 200 with the new lead form, unknown report id 404s, and the
OG image route returns a real PNG. Local server probes verified the
honest fallbacks (no backend → 503, no key → intake 503 +
`fallback: true` with rate-limit header).

**Learned:** The honest-fallback pattern from intake generalises:
every Day 4 dependency (database, email) can be absent and the product
still tells the truth about what did and didn't happen, which made it
possible to ship a real backend today instead of blocking on account
sign-ups. Also, counting the spend cap before the call only works if
rate limiting is checked first — otherwise a rate-limited abuser burns
the day's budget without a single LLM call being made; the order is
now rate-limit check → persistent cap count → LLM call, with a test
pinning each step.

**Stuck on:** Three things, stated plainly. (1) Supabase and Resend
accounts still need an interactive sign-in (free tiers, no fee, no
phone) — until then leads live in the private Blob store and no
transactional email is sent; the code paths for both are written and
tested, and activation is setting env vars. (2) Lighthouse still
cannot run from this environment: PageSpeed Insights API returned 429
(daily quota) again today and no headless Chrome is available, so
there are still no Lighthouse scores to report and none are invented;
the Day 2 manual audit stands. (3) Customer conversations: still
none held (see CUSTOMER_CONVERSATIONS.md) — not fabricated.

**Tomorrow:** Create the Supabase + Resend accounts, run
`supabase/schema.sql`, set the env vars, and verify a real lead →
report → email round-trip live; retry Lighthouse against the Vercel
URL; Day 5 polish (screenshots, demo video, RETRO draft).

**Day 4 addendum (later on 2026-12-18):** Resend is now live. The
account was created with Google sign-in, an API key was set in Vercel
env (Production/Preview/Development, server-only), and the project was
redeployed. Live verification: `GET /api/health` returns
`{intakeConfigured: true, store: "vercel-blob", emailConfigured: true}`;
a real lead-form submission saved the lead, returned the shareable
`/report/[id]` link, and the transactional email was delivered
(Resend log: Delivered). The public report page shows no email or
company, and its dynamic OG image returns a real PNG. A live intake
probe returned a real AI extraction, not the fallback. Limitation:
no sending domain is verified yet, so email goes from Resend's
sandbox sender (`onboarding@resend.dev`), which only delivers to the
account owner's address until a domain is verified. Supabase remains
blocked: it offers no Google sign-in, and the GitHub route stalled at
GitHub device verification (emailed codes expired before entry across
three attempts; no password was typed and no further resends were
made). Leads therefore stay in the private Vercel Blob backend; the
Supabase adapter + schema are in the repo and activation is still
env-only once the account exists. Lighthouse: still no scores
(PageSpeed Insights 429, no headless Chrome) — none invented.
Customer conversations: still none held, not fabricated.

## Day 5 — 2026-12-19

**Hours worked:** 2

**Shipped today:** Polish and deliverables pass against the brief.
RETRO.md drafted — all five questions, 215–295 words each (decision
reversed: Supabase → Blob storage interface; hardest bug: the
backwards tier filter; prompt evolution: the vague-input breaking
case and the round-estimate rule; AI-tool disclosure; self-ratings
with reasoning) — to be finalised on Day 6. Root deliverables checked
against the brief one by one: README (live Vercel URL now primary at
the top — it still pointed at the GitHub Pages mirror — plus quick
start, env vars and the 5-trade-off Decisions section), ARCHITECTURE
(Mermaid diagram, data flow, LLM cost/latency bounds, 10,000
reports/day; stale "Supabase + Resend" and "no Resend account yet"
wording corrected to the live Blob + Resend state), BUILD_LOG,
TESTS, PRICING_SOURCES, MODEL_TIERS, PROMPTS, GTM (647 words),
UNIT_ECONOMICS (684), METRICS (438), LANDING_COPY,
CUSTOMER_CONVERSATIONS, and CI (lint + typecheck + tests + build on
push to main). Two real fixes from re-verifying the live site:
`metadataBase` still pointed at the GitHub Pages domain, so canonical
and OG URLs resolved to the wrong host — now the Vercel production
URL; and the Resend email call (and Supabase REST calls) had no
timeout, so a hung provider could hang the whole lead save — both now
abort after 8 seconds and report failure honestly, with a new test
pinning the abort signal (41 tests total, all passing; lint,
typecheck and production build clean, 115 kB First Load JS).
DEMO_AND_SCREENSHOTS.md added: the brief's form requires 3+
screenshots and a demo video link from the live URL, and this file is
the shot list plus a 60–90 second script so Day 6 capture is
mechanical. Live re-verification today: home page 200, `GET
/api/health` returns `{intakeConfigured: true, store: "vercel-blob",
emailConfigured: true}`, invalid lead/intake payloads return honest
400s in ~1s.

**Learned:** Re-reading your own deliverables against the brief finds
stale claims faster than any new feature: the README's headline live
link, the metadata base and two ARCHITECTURE paragraphs all described
the Day 3 world, not the Day 4 one. Also, a valid lead POST from the
build environment did not return within 30 seconds today while
invalid payloads answered in about a second — the save path waits on
external services (Blob, then Resend) with no timeouts, which is
exactly the kind of hang a reviewer would hit once and remember. The
8-second aborts shipped today bound the email and Supabase legs; the
Blob leg is bounded by the platform. A clean lead → report round-trip
still needs re-verifying after this deploy, and I am not claiming it
until it returns.

**Stuck on:** The same three honest items. (1) Lighthouse: retried a
real mobile run against the live Vercel URL today — PageSpeed
Insights returned 429 (daily quota) again and no headless Chrome is
available in this environment, so there are still no Lighthouse
scores and none are invented; targets remain Performance ≥ 85,
Accessibility ≥ 90, Best Practices ≥ 90, with the Day 2 manual audit
standing. (2) Screenshots and demo video: not captured yet for the
same no-browser reason — the shot list and script are ready in
DEMO_AND_SCREENSHOTS.md, capture is Day 6 on a real browser, and
nothing was mocked up to look like a screenshot. (3) Customer
conversations: still none held (see CUSTOMER_CONVERSATIONS.md) — not
fabricated. Supabase also remains blocked at GitHub device
verification; the private Blob backend stays live and honest.

**Tomorrow:** Day 6 — capture 3+ screenshots and record the demo
video from the live URL, finalise RETRO.md, re-verify the lead →
report → email round-trip and `/api/health` after deploy, retry
Lighthouse one last time, write the Day 6 build-log entry, and submit
the form before 23:59 IST.
