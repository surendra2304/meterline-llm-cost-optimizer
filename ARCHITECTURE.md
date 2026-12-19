# Architecture

## Why this stack

**Next.js 15 + TypeScript (App Router).** Three requirements drove the
choice:

1. The LLM intake and lead capture must run server-side (no secrets in
   the client bundle) — Next route handlers are the smallest server that
   does this.
2. Shareable reports need dynamically generated OG images — `next/og`
   runs on the same deploy.
3. The tool must be live fast — Next's static export ships Day 1 on
   GitHub Pages with zero server, and the same codebase deploys to Vercel
   with routes enabled on Day 3.

TypeScript is strongly preferred by the brief and earns its keep here:
the price catalog, the engine and the intake schema are all typed, so a
wrong price shape or an unvalidated LLM field is a compile error, not a
silent wrong number. No Tailwind (see README decision 3): plain CSS,
~200 lines, no build-time risk.

## System diagram

```mermaid
flowchart LR
  U[Visitor] -->|plain English| INTAKE["/api/intake\n(Gemini, server-only)"]
  U -->|manual form| FORM[Workload form]
  INTAKE -->|validated JSON| FORM
  FORM -->|workload lines| ENG["Cost engine\n(deterministic TS)"]
  ENG -->|report| RES[Results page]
  RES -->|email| LEAD["/api/leads\nBlob store (Supabase-ready) + Resend"]
  RES -->|public URL| REP["/report/[id]\nOG image (next/og)"]
  LEAD -->|report link| EMAIL[Transactional email]
  subgraph Static ["Static export (GitHub Pages, live)"]
    FORM
    ENG
    RES
  end
  subgraph Server ["Vercel (live)"]
    INTAKE
    LEAD
    REP
  end
```

## Data flow: plain English to final report

1. The visitor types a workload description (max 2,000 chars).
2. `/api/intake` sends it to Gemini with the prompt in PROMPTS.md,
   `responseMimeType: "application/json"`, temperature 0.
3. The response is validated by `src/lib/schema.ts`: known model ids,
   finite non-negative numbers, shares in [0, 1], at most 10 lines.
   Anything invalid → the whole intake is rejected and the manual form is
   shown with a clear message. Partial results are never used.
4. The extracted fields are shown for review and editing, with inferred
   values marked. Nothing is calculated until the user confirms.
5. The workload lines go to `computeReport()` (`src/lib/engine.ts`):
   current cost → downgrade → caching → batch → routing → Meterline 20%.
   Every step is pure arithmetic on the price catalog.
6. The results page renders headline numbers, per-line breakdowns, top-3
   model options and a lever-contribution chart. Saving the report
   (email) stores a lead in the private Blob backend (Supabase adapter
   ready, env-only switch) and sends the report link via Resend; the
   public report URL strips email and company name.

## How LLM cost and latency are bounded

- **One model, one job:** Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`,
  $0.30/$2.50 per 1M tokens) — the cheapest current model that reliably
  returns JSON. It is never used for anything except intake parsing.
- **Input caps:** 2,000 characters per description, 10 lines max out,
  temperature 0, max 1,024 output tokens. A single intake call costs
  well under $0.01.
- **Rate limiting:** per-IP sliding window — 10 intake calls/hour and
  5 lead saves/hour (`src/lib/ratelimit.ts`, `X-RateLimit-*` headers on
  responses, `Retry-After` on 429). The limiter is in-memory per server
  instance; a shared store (Upstash Redis) replaces it at 10k
  reports/day. Rate-limited requests never consume spend-cap budget.
- **Hard daily spend cap: $5/day.** Worst-case estimated cost per call
  (input tokens ≈ (system prompt + description chars)/4 at $0.30/1M,
  plus the full 1,024-token output cap at $2.50/1M — under $0.01/call)
  is counted BEFORE every call, in the persistent backend counter
  (`daily_usage` in Supabase via an atomic RPC, or `usage/<day>.json`
  in the private Blob store) as well as in memory; a 1,000-call/day
  backstop (~$2.70 worst case) also applies. Once the day's total
  would exceed $5, the endpoint returns 429 and the UI falls back to
  the manual form with a message. If the backend read fails, the
  in-memory counter still caps that instance — the endpoint never runs
  uncapped. Known race: the Blob counter is read-modify-write, so two
  concurrent intakes can under-count by at most one call's estimate
  (~$0.003); the Supabase RPC increment is atomic.
- **Latency:** the intake call is the only network round-trip before the
  form renders; the cost math runs locally in under a millisecond, so the
  results page never waits on a model.
- **Failure modes:** timeout (8s) → fallback; invalid JSON → fallback;
  schema failure → fallback; rate limited → fallback with a message.
  The tool works with the AI turned off — the manual form is a complete
  path, not a degraded one.

## What changes to handle 10,000 reports a day

1. **Stateless engine, cached catalog.** The engine is already pure and
   stateless; the price catalog moves to a versioned JSON file fetched
   once per deploy, so a price change is a deploy, not a code change.
2. **Intake:** per-IP rate limiting moves from in-memory to Upstash
   Redis; the $5/day cap moves to a Redis counter with a hard stop; add a
   queue (e.g. Vercel Queue) so a burst of intakes degrades to
   "we'll email you the parsed form" instead of failing.
3. **Reports:** `/report/[id]` becomes a DB row (Supabase) with the
   computed report JSON, not a localStorage blob; OG images are generated
   once per report and cached at the edge.
4. **Email:** Resend free tier (100/day) → paid tier or SES; lead capture
   gets a double opt-in and a Supabase Row Level Security policy so leads
   are never readable from the client.
5. **Price freshness:** a daily scheduled job re-checks the official
   pricing pages, diffs them against the catalog, and opens a PR when a
   price moves — the catalog must never silently go stale.

## Decisions

- Prices live in code (`pricing.ts`), not a database, for v1: 21 models,
  reviewed by hand, and the brief requires every price to trace to a
  source — a table in code is the most reviewable form.
- No ORM: Supabase is accessed with plain `fetch` from the route
  handlers, so the server surface is two files and nothing else can leak
  a key.
- No auth anywhere: reports are public by design (the growth loop), and
  lead data is separated from report data so a public URL can never leak
  an email.

## Day 4 backend: leads, reports, email

- **Storage (`src/lib/store.ts`):** two adapters behind one interface.
  Supabase is preferred when `SUPABASE_URL` +
  `SUPABASE_SERVICE_ROLE_KEY` are set (plain PostgREST fetch, schema +
  RLS in `supabase/schema.sql`; leads are service-role-only, never
  readable with the anon key). The live deployment currently uses a
  **private Vercel Blob store** (`BLOB_READ_WRITE_TOKEN`, auto-set by
  Vercel when the store was connected to the project), because creating
  a Supabase project needs an interactive account sign-in that was not
  available to the Day 4 build environment. Switching is env-only: set
  the two Supabase variables and the adapter changes with no code edit.
  With neither configured, `/api/leads` returns an honest 503 instead
  of pretending a report was saved.
- **Lead capture (`POST /api/leads`):** email required; company, role
  and monthly-spend band optional. The server recomputes the report
  from the submitted workload lines — client totals are never trusted.
  The lead record (with email) and the public report are stored
  separately; the public report contains no email/company/role by
  construction, so `/report/[id]` cannot leak them.
- **Shareable report:** `/report/[id]` (unguessable 12-char id) renders
  the stored report with Open Graph + Twitter `summary_large_image`
  tags and a per-report dynamic OG image (`next/og`) showing the
  annual savings figure.
- **Transactional email (`src/lib/email.ts`):** Resend, server-side
  `RESEND_API_KEY` only, live since Day 4 (verified delivery). Without
  a key the API returns `emailStatus: "not_configured"` and no email is
  claimed sent; the provider call is bounded by an 8-second abort
  (Day 5) so a hung provider cannot hang the lead save — it reports
  `emailStatus: "failed"` and the report link is still returned.
  Default sender is Resend's sandbox `onboarding@resend.dev` (delivers
  only to the account owner until a domain is verified; set
  `RESEND_FROM` after verification).
- **Health:** `GET /api/health` reports which features are configured
  (booleans + backend kind only, never key values).
