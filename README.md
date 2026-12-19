# Meterline Cost Optimizer

**Stop overpaying for LLM APIs.** A free tool that shows any team what
they spend on LLM APIs today, which cheaper models meet their quality bar,
and how much prompt caching, batch pricing, routing and Meterline committed
capacity would save them.

Built for the Credex Round 1 take-home (Meterline is a fictional company).
**Live at: https://meterline-llm-cost-optimizer-phi.vercel.app**
(full server: AI intake, lead capture, shareable reports). A static
mirror without server features is at
https://surendra2304.github.io/meterline-llm-cost-optimizer/

## Who it is for

An engineer or founder who picked one frontier model at launch, sends every
request to it — including simple classification and extraction jobs — and
watches the API bill grow every month. They arrive cold from a tweet, a
newsletter or Hacker News, describe their workload in plain English, and get
an instant, honest cost breakdown. No login. Email is asked for only after
they have seen their results.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # vitest
npm run lint && npm run typecheck
npm run build      # server build (Vercel); DEPLOY_TARGET=gh-pages for static export
```

## Deploy

- **Server (live):** Vercel —
  https://meterline-llm-cost-optimizer-phi.vercel.app
  Full Next.js server: `POST /api/intake` (Gemini, server-only key),
  `POST /api/leads` (lead + public report storage), shareable
  `/report/[id]` with a dynamic OG image, `GET /api/health`.
- **Static mirror:** `DEPLOY_TARGET=gh-pages npm run build`, push
  `out/` to the `gh-pages` branch. No server: the AI intake falls back
  to the manual form.
  https://surendra2304.github.io/meterline-llm-cost-optimizer/

## Environment variables

| Variable | Required for | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | `/api/intake` (server only) | Never in the repo or the client bundle. Free tier is enough; hard daily cap $5, see ARCHITECTURE.md. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | `/api/leads` (server only) | Preferred lead/report storage (schema in `supabase/schema.sql`). Service-role key is server-only. |
| `BLOB_READ_WRITE_TOKEN` | `/api/leads` fallback storage | Private Vercel Blob store; auto-set when connected to the project. Used when Supabase vars are unset. |
| `RESEND_API_KEY` | Transactional email | Free tier. Sends the report link. Without it the API reports `emailStatus: "not_configured"` honestly. |
| `RESEND_FROM` | Transactional email sender | Defaults to Resend's sandbox sender until a domain is verified. |

No other secrets exist. `npm run build` fails if a server-only variable
is referenced from client code.

## How the numbers work

The cost engine is deterministic TypeScript (`src/lib/engine.ts`). Prices
come from the catalog (`src/lib/pricing.ts`); every price traces to an
official pricing page in PRICING_SOURCES.md. Levers apply in a fixed
order — downgrade, caching, batch, routing, then the Meterline 20%
discount — each on the cost left by the previous one, so no dollar is
counted twice. A test proves it (`src/lib/engine.test.ts`:
"lever savings sum exactly to current minus optimised").

The LLM is used in exactly one place: turning a plain-English workload
description into structured form lines (`/api/intake`, prompt in
PROMPTS.md). Its output is validated against a schema in code
(`src/lib/schema.ts`) and shown to the user for review before any cost is
calculated. If the call fails, times out or returns invalid data, the tool
falls back to the manual form. The LLM never touches the math.

## Decisions (5 trade-offs)

1. **Next.js + TypeScript over Vite + React.** Next gives us server
   routes (the LLM intake and lead capture must be server-side), OG image
   generation and one deploy target. The cost is a bigger framework for
   what is mostly a static page — accepted because the server routes are
   required by the brief.
2. **Static export first, server second.** Day 1 ships a working static
   site on GitHub Pages with the full cost engine; the server features
   land on Vercel on Day 3–4. The cost is two deploy targets to maintain
   for two days — accepted because a live, working tool on Day 1 beats a
   perfect architecture on Day 6.
3. **Plain CSS instead of Tailwind.** The design is one page with a form
   and results. Hand-written CSS is ~200 lines, zero build-time risk, and
   keeps the Lighthouse budget easy. The cost is more verbose styling —
   accepted for a 6-day build.
4. **Cheapest-model-first recommendations, gated by per-task minimum
   tiers.** The engine recommends the cheapest model that meets the task's
   quality bar (see MODEL_TIERS.md), never a model more expensive than the
   one you have. The risk is over-downgrading a workload whose quality
   needs are subtler than its task type — mitigated by showing the top-3
   options with trade-offs and by never hiding the current model.
5. **DeepSeek peak rates as the default.** DeepSeek bills peak and
   off-peak (off-peak is half). The engine uses peak rates, so its
   DeepSeek numbers are conservative, and the results page notes off-peak
   as an extra, uncounted saving. The cost is understating DeepSeek
   savings for night-heavy workloads — accepted because a quote that
   over-promises is worse than one that under-promises.

## Repo layout

- `src/lib/pricing.ts` — model catalog (prices, tiers, batch/cache rates)
- `src/lib/engine.ts` — deterministic cost engine + lever order
- `src/lib/schema.ts` — validation for LLM intake output
- `src/app/` — Next.js pages (form + results on `/`)
- `src/components/` — workload form, results view
- `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md` — the evidence
- `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `LANDING_COPY.md`,
  `CUSTOMER_CONVERSATIONS.md` — entrepreneurial files (drafts started
  Day 2; customer conversations record only real ones)
- `BUILD_LOG.md`, `DEVLOG.md`, `TESTS.md`, `RETRO.md` — the working record
- `DEMO_AND_SCREENSHOTS.md` — shot list and demo-video script for the
  submission form (3+ screenshots + video link, captured from the live
  URL on Day 6; not fabricated from mockups)
