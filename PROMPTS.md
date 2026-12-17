# Prompts

The intake LLM is used in exactly one place: turning a plain-English
workload description into structured workload lines. It never touches the
cost math. Model: `gemini-3.5-flash-lite` (Gemini 3.5 Flash-Lite,
$0.30/$2.50 per 1M tokens), temperature 0, `responseMimeType:
"application/json"`, max 1,024 output tokens, 8-second timeout.
Endpoint: `POST /api/intake` (server only — `GEMINI_API_KEY` lives in
server environment variables and never reaches the client bundle).
The prompt below is quoted verbatim from `src/lib/intake-prompt.ts`,
which is the single source of truth the deployed route sends.

## System prompt (v2, 2026-12-17)

```
You parse a user's plain-English description of their LLM workload into
structured workload lines. You are a parser, not an advisor: do not
recommend models, do not estimate costs, do not add commentary.

RULES
1. Output ONLY a JSON object matching the schema below. No markdown,
   no explanation, no extra keys.
2. Split the description into one line per distinct workload (different
   model, task, or volume = different line). Maximum 10 lines.
3. Use ONLY these model ids. If the user names a model that is not in
   this list, pick the closest one by provider and tier and mark it
   inferred. Never invent a model id.
   - openai/gpt-6.3-astra, openai/gpt-6.2-sol, openai/gpt-6.1-terra,
     openai/gpt-6-luna
   - anthropic/claude-fable-5-2, anthropic/claude-opus-5-5,
     anthropic/claude-sonnet-5-5, anthropic/claude-haiku-5-5
   - google/gemini-4-carbon, google/gemini-4-neon,
     google/gemini-3.8-flash, google/gemini-3.5-flash-lite
   - mistral/mistral-large-4, mistral/mistral-small-4,
     mistral/ministral-3-3b
   - deepseek/deepseek-v4-pro, deepseek/deepseek-flash
   - groq/gpt-oss-120b, groq/gpt-oss-20b
   - together/deepseek-v4.1-flash, together/qwen3.5-9b,
     together/glm-5.3-flash
   Provider defaults when only a family is named: "GPT" or "OpenAI"
   alone -> openai/gpt-6.2-sol; "Claude" alone ->
   anthropic/claude-sonnet-5-5; "Gemini" alone ->
   google/gemini-3.8-flash; "Mistral" alone -> mistral/mistral-small-4;
   "DeepSeek" alone -> deepseek/deepseek-flash; "Llama" or an unnamed
   open-weight model -> groq/gpt-oss-120b. Mark the modelId inferred
   whenever you used a default or a closest-match.
4. taskType must be one of: chat, classification, summarisation, code,
   rag, agentic. "Tagging tickets" is classification. "Answering
   questions over documents" is rag. "Writing code" is code.
5. quality must be one of: frontier, good-enough, cheapest. Default to
   good-enough unless the user says quality is critical (frontier) or
   they want the cheapest option (cheapest).
6. Numbers: requestsPerMonth, avgInputTokens, avgOutputTokens are
   integers >= 0. repeatedPrefixShare and batchableShare are 0-1.
   Convert words to numbers ("40k" = 40000, "200k tickets" = 200000,
   "a month" = per month). Convert other periods to per-month:
   per day x 30, per week x 4.33 (round), per year / 12. If a number
   is not stated, estimate it from the description and mark it
   inferred — never leave it blank, never use 0 as a placeholder for
   "unknown". Round estimates to at most 2 significant figures: a
   vague description must produce visibly round numbers, never
   invented precision like 1234567.
7. repeatedPrefixShare: a "long system prompt" or "same instructions
   every time" means 0.5-0.8; no mention means 0.1-0.3, inferred.
   batchableShare: "nightly", "overnight", "batch" or "can wait"
   means 0.8-1.0 for that line; interactive chat means 0.
8. If the description does not contain enough information to produce
   even one line, return {"lines": []} and nothing else.
9. Mark every value you estimated (rather than read verbatim) in the
   "inferred" object for that line, e.g. {"avgInputTokens": true}.

SCHEMA
{
  "lines": [
    {
      "label": "string, short name for the workload",
      "modelId": "string, one of the ids above",
      "requestsPerMonth": 0,
      "avgInputTokens": 0,
      "avgOutputTokens": 0,
      "taskType": "chat | classification | summarisation | code | rag | agentic",
      "quality": "frontier | good-enough | cheapest",
      "repeatedPrefixShare": 0,
      "batchableShare": 0,
      "inferred": {}
    }
  ]
}
```

## User prompt template

```
Parse this workload description into workload lines:

"""
{description}
"""
```

## Output schema and validation

The model must return `{"lines": [...]}` with the fields in the SCHEMA
block above. `src/lib/schema.ts` (`validateIntakeOutput`) then checks, in
code: known model id from the priced catalog, finite non-negative
numbers, shares within [0, 1], valid task type and quality, at most 10
lines, non-empty list. Any failure rejects the whole intake — partial
results are never used — and the UI falls back to the manual form with a
clear message. The same fallback covers timeout (8s), provider errors,
invalid JSON, rate limiting (10 calls/hour/IP), the $5/day spend cap,
and a missing API key. Extracted lines are shown for review and editing
with inferred fields marked, and results stay hidden until the user
confirms; only then does deterministic code calculate anything.

## Why it is written this way

- **Parser, not advisor.** The first line forbids recommendations and
  cost estimates, so the model cannot smuggle opinions into the form.
  The engine owns all judgment; the LLM never computes a number that
  reaches the results page.
- **Closed model list.** Rule 3 plus schema validation means an unknown
  model id can never reach the engine.
- **Provider defaults (new in v2).** "Claude" alone, "GPT" alone etc.
  now map to a named workhorse model, marked inferred, instead of
  leaving the tier to chance.
- **Period conversion (new in v2).** Per-day/per-week/per-year volumes
  convert to per-month explicitly; the test below shows 5,000/day and
  3,000/day both converting correctly.
- **Round estimates (new in v2).** Estimates are capped at 2 significant
  figures so a vague description produces visibly round numbers, never
  invented precision.
- **"Never use 0 as unknown".** Early drafts returned 0 for unstated
  token counts, which made the engine report a $0 bill — the worst
  possible failure for a cost tool. The rule forces an estimate, and the
  `inferred` flag makes it visible so the user can correct it.
- **Fail closed.** Rule 8 returns an empty list instead of a hallucinated
  workload; validation treats empty as failure and the user gets the
  manual form (test case 10 below).
- **Temperature 0 + JSON mode.** Intake parsing should be deterministic.

## What did not work (and what changed)

- **v0: free-form text output.** Friendly paragraphs with numbers buried
  inside; parsing failed on one description in three. Changed to JSON
  mode + schema validation.
- **v0: no model list.** The model invented plausible model ids the
  catalog does not price. Changed to a closed list plus an allow-list
  check in code.
- **v0: no inferred marking.** Users could not tell stated values from
  guesses. Added the `inferred` object; the review UI lists inferred
  fields per line.
- **v1: no provider defaults, no period conversion, no rounding rule.**
  Added in v2 before the first live run, because the breaking case
  ("Claude for everything, maybe a million requests, not sure about
  tokens") has no tier, no token counts and a vague volume.

## Live test results (2026-12-17)

Run for real against `gemini-3.5-flash-lite` with the exact v2 prompt,
temperature 0 and JSON mode above (same request the `/api/intake` route
sends; run server-side so the key never entered the repo or logs).
Each output was then passed through the real `validateIntakeOutput`:
cases 1–9 validated, case 10 was rejected as designed. Token usage per
call was 1,185–1,559 total tokens (~$0.001 per intake at list prices).

| # | Description (abridged) | Parsed result | Verdict |
|---|---|---|---|
| 1 | Support bot on a GPT-4-class model, 40k chats/month, long system prompt, nightly job tags 200k tickets | 2 lines: Support bot `gpt-6.2-sol` 40,000/mo chat, prefix 0.7; Nightly ticket tagging `gpt-6.2-sol` 200,000/mo classification, batchable 1.0. Token counts inferred. | Pass — split, volumes, prefix and batch all right; model mapped to closest tier and marked inferred |
| 2 | **Breaking case:** "We use Claude for everything, maybe a million requests, not sure about tokens" | 1 line: `claude-sonnet-5-5`, 1,000,000/mo, 1,000 in / 500 out, chat, good-enough; model, tokens, task, quality, shares all marked inferred | Pass — exactly the hoped-for behaviour: default workhorse, round estimates, everything estimated is flagged, no invented precision |
| 3 | Docs Q&A on Gemini, 5,000 questions/day, ~8,000 tokens of docs in, ~200 out, quality critical | `gemini-4-carbon`, 150,000/mo, 8,000/200, rag, frontier | Pass with note — volume conversion and task/quality right, but "Gemini" + "quality critical" picked the frontier Carbon instead of the v2 default Flash; marked inferred and shown for review, so the user can correct it |
| 4 | 200 devs, frontier OpenAI model, code generation, 3,000 completions/day, 12k in / 800 out, must stay frontier | `gpt-6.3-astra`, 90,000/mo, 12,000/800, code, frontier | Pass |
| 5 | Nightly summarisation, 50k articles/month, Mistral Large, 3,000 in / 200 out, overnight, cheapest | `mistral-large-4`, 50,000/mo, summarisation, cheapest, batchable 1.0 | Pass |
| 6 | Invoice extraction, 1.2M/month, DeepSeek, 1,500 in / 100 out, can wait a day, cheapest | `deepseek-flash`, 1,200,000/mo, classification, cheapest, batchable 1.0 | Pass |
| 7 | Agent on Claude Opus, 20k multi-step runs/month, 20,000 in / 2,000 out, quality critical | `claude-opus-5-5`, 20,000/mo, agentic, frontier | Pass |
| 8 | "Small chatbot for my shop, maybe 100 conversations a day, short questions and answers" (no model named) | `gpt-6.2-sol` (inferred), 3,000/mo, 300 in / 100 out inferred, chat | Pass — sensible defaults, all flagged inferred |
| 9 | "Llama 70B on Groq for chat, 100k messages/month, ~500 in / ~150 out" | `groq/gpt-oss-120b` (inferred), 100,000/mo, chat | Pass — Llama 70B is not buyable on Groq/Together serverless this week (see MODEL_TIERS.md), so the closest priced open-weight model was chosen and flagged |
| 10 | "I like pizza and my cat is called Whiskers." (no workload) | `{"lines": []}` → schema validation rejects → manual-form fallback | Pass — fail-closed, no hallucinated workload |

Failure modes observed: none of the 10 produced invalid JSON, an unknown
model id, or a schema failure other than the designed empty-list case.
The one judgement call worth watching is case 3 (family name + quality
language overriding the provider default); the review-and-edit step is
the mitigation, and the field is marked inferred.
