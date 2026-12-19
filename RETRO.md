# Retro

Drafted on Day 5 (2026-12-19); finalised on Day 6 before submission.
Five questions from the brief, answered honestly — including the parts
that did not go well.

## 1. A decision I reversed during the week, and what changed my mind

I planned to store leads in Supabase from the start — the brief lists it
first, and a real Postgres table with row-level security is the
defensible design. On Day 4 that plan hit a wall: creating the Supabase
project needed an interactive account sign-in that was not available in
my build environment, and the GitHub sign-in route stalled at device
verification. My first instinct was to ship the code, document the
blocker, and let `/api/leads` return 503 until the account existed.
That is honest, but it means the lead-capture feature — a required MVP
feature — does not actually work on the live URL, and a reviewer
clicking "save report" gets an error. What changed my mind was
re-reading the brief's storage requirement: "a real backend: Supabase,
Firebase, Cloudflare D1, Neon, or your own Postgres." The requirement is
a real backend, not a specific vendor. A private Vercel Blob store was
provisionable on the project I already had, so I put storage behind one
interface with two adapters: Supabase preferred when its env vars are
set (schema and RLS policy are in `supabase/schema.sql`), Blob live
today. Switching later is env-only, no code edit. The trade-off is real:
Blob has no atomic increment, so the daily spend counter is
read-modify-write and two concurrent intakes can under-count by one
call's worst-case estimate (about $0.003, bounded by the in-memory cap
and the 1,000-call backstop). I documented that race in ARCHITECTURE.md
instead of hiding it. A working feature with a documented limitation
beats a perfect design that returns 503.

## 2. The hardest bug I hit, and how I found it

The hardest bug was not a crash; it was a wrong number that looked
right. On Day 1 the downgrade lever recommended models that were *more*
expensive than the current one for some workloads. I suspected the
price catalog first and re-checked prices against the official pages —
they were correct. Then I suspected the lever ordering, and wrote the
invariant test ("lever savings sum exactly to current minus
optimised"), which passed, so the arithmetic was internally consistent.
What finally exposed it was printing the tier numbers next to the model
names: my tiers run 1 = frontier, 4 = cheapest, and the downgrade
filter was written as if bigger meant better, so "cheapest model that
meets the minimum tier" selected from the wrong end. The fix was one
comparison operator, but finding it took checking three layers in the
wrong order — data, then math, then the definition the math relied on.
Two defences came out of it and stayed: a test that the engine never
recommends a model more expensive than the current one, and the tier
convention written down in MODEL_TIERS.md and in the `Tier` type comment
so the next reader cannot repeat my assumption. The lesson generalises:
when output is plausible but wrong, check the definitions before the
data. A related Day 5 find: the Resend email call had no timeout, so a
hung provider could hang the whole lead save; it now aborts after 8
seconds and reports `emailStatus: "failed"` honestly, with a test
pinning the abort signal.

## 3. How my intake prompt evolved

The first version of the intake prompt asked the model to extract
workload lines as JSON and little else. The input that broke it was the
vague one the brief warns about: "We use Claude for everything, maybe a
million requests, not sure about tokens." Version 1 either refused,
invented precise-looking token counts (1,847 average input tokens — a
number nobody said), or picked a random Claude model with no signal
that it had guessed. Precise-looking invented numbers are the worst
failure mode for this product, because the results page would present
them with the same confidence as measured data. Version 2 (in
PROMPTS.md, quoted verbatim) fixed this with three rules: provider
defaults (a bare "Claude" means the mid-tier Sonnet, and the field is
marked inferred), period conversion (per-day, per-week and per-year
volumes are converted to per-month in the prompt, with the conversion
shown), and the round-estimate rule — when the user gives no token
counts, the model must use visibly round estimates (1,000 in / 250 out
for chat) and flag them inferred, so a human reviewing the form can
see at a glance what was guessed. Every extracted field is shown for
review and editing before any cost is calculated, and the schema
validator in code rejects unknown model ids, negative numbers and
shares outside [0, 1] regardless of what the model returns. I ran v2
against the live model on 10 workload descriptions: 9 produced
schema-valid lines, and the tenth — no workload at all — correctly
returned an empty list and fell back to the manual form. One judgement
call to watch: "Gemini, quality is critical" picked the frontier model
over the provider default; it is marked inferred, and the review step
is the mitigation.

## 4. How I used AI coding tools

I used Muse (Anthropic's coding agent) as the main build tool across
all six days: scaffolding the Next.js app, writing the cost engine and
its tests, the intake route and prompt, the lead-capture backend, and
drafting the entrepreneurial files from my notes. The product itself
uses Gemini 3.5 Flash-Lite for exactly one job — turning plain-English
workload descriptions into structured form lines — because it is the
cheapest current model that reliably returns JSON, and the brief
requires an LLM there and forbids it in the math. What I did not trust
AI tools with: prices (every price in the catalog was checked against
the provider's official pricing page and recorded in
PRICING_SOURCES.md with the date), quality tiers (placements are backed
by Artificial Analysis and LMArena, and where the boards disagree
MODEL_TIERS.md says so), Lighthouse scores (the tool could not run in
my environment and PageSpeed Insights returned 429, so no scores are
claimed anywhere), and customer conversations (none were held, and
CUSTOMER_CONVERSATIONS.md says exactly that instead of inventing
quotes). One time the AI was wrong and I caught it: on Day 1 it put
Llama 3.3 70B in the catalog as the obvious open-weight pick, but
checking the live pricing pages showed it is Enterprise-only on Groq
and off Together's serverless tier — the model was not actually buyable
at the listed price. The catalog now uses models that are genuinely
served (GPT-OSS on Groq, Qwen and GLM on Together). The pattern I
settled on: AI writes code and drafts fast; anything a reviewer can
spot-check against the real world — prices, benchmarks, scores, quotes
— gets verified against a primary source or left honestly blank.

## 5. Self-rating (1–10), with one sentence of reasoning each

- **Discipline: 7.** Commits and build-log entries landed on five
  distinct days with the work spread across the week, but the customer
  conversations and Lighthouse run are still open items, which is
  exactly the kind of loose end discipline is supposed to prevent.
- **Code quality: 8.** Typed end to end, 41 automated tests including
  the no-double-counting invariant, honest fallbacks on every external
  dependency, and CI green — docked for the Blob counter race and the
  in-memory rate limiter, both documented rather than fixed.
- **Design sense: 6.** The results page is clear, mobile-safe and
  accessible (44px tap targets, labelled inputs, visible focus rings),
  but it is plain CSS with no visual identity beyond typography and
  spacing; it looks trustworthy, not memorable.
- **Problem-solving: 8.** The Supabase blocker, the tier-filter bug and
  the vague-intake failure were each solved by changing the approach
  (storage interface, invariant tests, round-estimate rule) rather than
  by pushing harder on the first idea.
- **Product judgment: 7.** Keeping the LLM out of the math, asking for
  email only after results, and refusing to invent savings, scores or
  conversations are the right calls; the miss is that the growth loop
  (shareable reports) shipped before any real user validated that the
  numbers feel trustworthy.
