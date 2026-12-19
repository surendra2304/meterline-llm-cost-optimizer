# Tests

Run with `npm test` (vitest). CI runs them on every push to main.

## Cost engine — `src/lib/engine.test.ts`

| # | Test | What it covers |
| --- | --- | --- |
| 1 | base cost multiplies requests × tokens × price | Current-cost arithmetic |
| 2 | base cost is zero with no requests | Zero-volume edge case |
| 3 | downgrades a frontier chat workload to the cheapest tier-3 model | Downgrade lever + per-task minimum tier |
| 4 | stays in tier 1 when quality must stay frontier | Quality requirement gate |
| 5 | never recommends a more expensive model than the current one | Downgrade safety |
| 6 | bills the cached share at the cache-read rate | Caching lever |
| 7 | halves the batchable share when batch is available | Batch lever |
| 8 | counts no batch saving when no batch discount is published | DeepSeek/Together: no invented discount |
| 9 | lever savings sum exactly to current minus optimised | **No double-counting** (the key invariant) |
| 10 | invariant holds for a classification line on the cheapest model | No double-counting, no-downgrade case |
| 11 | invariant holds for an agentic line that must stay frontier | No double-counting, frontier case |
| 12 | Meterline 20% applies last, on the optimised cost | Discount ordering |
| 13 | zero savings for an already-optimal line | Honest low-savings path |
| 14 | report sums lines and flags an already-efficient workload | Report totals + `$50` threshold |
| 15 | does not flag a large wasteful workload as efficient | Report totals, large case |

## LLM-output validation — `src/lib/schema.test.ts`

| # | Test | What it covers |
| --- | --- | --- |
| 1 | accepts a well-formed intake result | Happy path |
| 2 | rejects an unknown model id | Closed model list |
| 3 | rejects a missing task type | Required fields |
| 4 | rejects negative numbers and shares above 1 | Range validation |
| 5 | rejects non-object input and empty line lists | Fail-closed behaviour |
| 6 | caps the number of lines at 10 | Input cap |

## Intake endpoint — `src/lib/intake.test.ts`

| # | Test | What it covers |
| --- | --- | --- |
| 1 | returns validated lines on a well-formed LLM answer | Happy path; key sent as provider header, never in URL |
| 2 | falls back to the manual form when no key is configured | AI-off path (503 + fallback) |
| 3 | falls back when the LLM returns invalid JSON | Unparseable output |
| 4 | falls back when the LLM output fails schema validation | Unknown model id rejected end to end |
| 5 | falls back on provider error and on timeout | 429 from provider; 8s abort |
| 6 | rejects empty and over-long descriptions without calling the LLM | 2,000-char input cap |
| 7 | rate-limits per IP after 10 calls in an hour | Abuse protection; other IPs unaffected |
| 8 | stops at the $5/day spend cap, checked before the call | Cost safety; LLM not called once capped |
| 9 | worst-case cost per call keeps 1,000 calls under the $5 cap | Cap arithmetic at list prices |

Total: 41 automated tests (15 engine + 6 schema + 9 intake + 11
leads/backend), all passing 2026-12-19. The 10 live prompt cases (real model, real outputs, schema
validation of each) are recorded in PROMPTS.md.

## Leads, backend, abuse protection — `src/lib/leads.test.ts`

| # | Test | What it covers |
| --- | --- | --- |
| 1 | accepts email + optional fields + valid lines | Lead happy path; email normalised |
| 2 | rejects bad email, unknown spend band and unknown model | Lead validation fails closed |
| 3 | stores lead privately, public report stripped, returns shareable URL | No email/company in the public record; server recomputes totals |
| 4 | fails honestly with 503 when no backend is configured | No fake "saved" |
| 5 | rate limiter allows up to the limit, then blocks with retry-after | Per-IP sliding window; other IPs unaffected |
| 6 | refuses intake before the LLM call when persisted spend hits $5 | Global daily cap; LLM not called |
| 7 | records worst-case spend in the store before calling the LLM | Counted-before-call, under $0.01/call |
| 8 | builds a report email containing the link and savings | Resend payload shape |
| 9 | reports not_configured without a key and never claims sent | Honest email status |
| 10 | sends via Resend API shape when a key is configured | Message id returned |
| 11 | bounds the email wait with an abort signal and fails honestly on timeout | 8s abort; `failed`, never a hung lead save |

## Manual checks (not automated — run before each deploy)

1. **Form persistence:** fill the form, reload the page, confirm every
   value is still there.
2. **Lighthouse mobile on the deployed URL:** Performance ≥ 85,
   Accessibility ≥ 90, Best Practices ≥ 90.
3. **Low-savings path:** a workload already on the cheapest model shows
   the honest "already efficient" message, not invented savings.
4. **Intake fallback:** with no `GEMINI_API_KEY` set, `POST /api/intake`
   returns 503 with `fallback: true` and the manual form works end to
   end (verified locally 2026-12-17, plus empty/bad-JSON 400s). On the
   static GitHub Pages build the endpoint 404s and the same fallback
   message shows.
5. **No secrets:** `grep -r` the built `out/` directory for the Gemini
   key pattern before every deploy; the key must never appear in the
   client bundle.
