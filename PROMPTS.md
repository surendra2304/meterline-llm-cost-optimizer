# Prompts

The intake LLM is used in exactly one place: turning a plain-English
workload description into structured workload lines. It never touches the
cost math. Model: `gemini-3.5-flash-lite` (Gemini 3.5 Flash-Lite,
$0.30/$2.50 per 1M tokens), temperature 0, `responseMimeType:
"application/json"`, max 1,024 output tokens. Endpoint: `/api/intake`
(server only — the key never leaves the server).

## System prompt (v1, 2026-12-15)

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
4. taskType must be one of: chat, classification, summarisation, code,
   rag, agentic. "Tagging tickets" is classification. "Answering
   questions over documents" is rag. "Writing code" is code.
5. quality must be one of: frontier, good-enough, cheapest. Default to
   good-enough unless the user says quality is critical (frontier) or
   they want the cheapest option (cheapest).
6. Numbers: requestsPerMonth, avgInputTokens, avgOutputTokens are
   integers >= 0. repeatedPrefixShare and batchableShare are 0–1.
   Convert words to numbers ("40k" = 40000, "200k tickets" = 200000,
   "a month" = per month). If a number is not stated, estimate it from
   the description and mark it inferred — never leave it blank, never
   use 0 as a placeholder for "unknown".
7. If the description does not contain enough information to produce
   even one line, return {"lines": []} and nothing else.
8. Mark every value you estimated (rather than read verbatim) in the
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

## Why it is written this way

- **Parser, not advisor.** The first line of the system prompt forbids
  recommendations and cost estimates, so the model cannot smuggle
  opinions into the form. The engine owns all judgment.
- **Closed model list.** Rule 3 plus schema validation in
  `src/lib/schema.ts` means an unknown model id can never reach the
  engine. The model may only choose among models the catalog prices.
- **"Never use 0 as unknown".** Early drafts returned 0 for unstated
  token counts, which made the engine report a $0 bill — the worst
  possible failure for a cost tool. The rule forces an estimate, and the
  `inferred` flag makes the estimate visible so the user can correct it.
- **Fail closed.** Rule 7 returns an empty list instead of a hallucinated
  workload. An empty list is validated as a failure and the user gets the
  manual form.
- **Temperature 0 + JSON mode.** Intake parsing should be deterministic.
  The same description should produce the same lines every time.

## What did not work (and what changed)

- **v0: free-form text output.** The model returned friendly paragraphs
  with the numbers buried inside them. Parsing them was fragile and
  failed on one description in three. Changed to JSON mode + schema
  validation; unparseable output is now a clean fallback, not a crash.
- **v0: no model list.** The model invented plausible-sounding model ids
  ("gpt-5-turbo") that the catalog does not price. Changed to a closed
  list in the prompt plus an allow-list check in code.
- **v0: no inferred marking.** Users could not tell which numbers came
  from their words and which the model guessed. Added the `inferred`
  object; the UI marks inferred values for review.

## What is still untested (honest)

This prompt has not yet run against the live model — the `/api/intake`
endpoint ships with the Vercel deploy on Day 3. Day 3 work: run the
prompt against 10 real descriptions (including the breaking cases below),
fix what breaks, and record the results in TESTS.md.

Known breaking case to test first: "We use Claude for everything, maybe
a million requests, not sure about tokens" — no model tier named, no
token counts, vague volume. v1 should return one line with
`claude-sonnet-5-5` (the default Claude workhorse), estimated tokens
marked inferred, and requestsPerMonth 1,000,000 — or an empty list if it
cannot. What it must NOT do is return a confident-looking line with
invented precision.
