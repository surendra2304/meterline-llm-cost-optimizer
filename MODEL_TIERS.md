# Model tiers

Quality tiers group models by capability, not by price. A tier is a
judgment: "this model can do this kind of work well enough that
recommending it is defensible." Prices are in `pricing.ts`; this file is
about quality only. Placements were set 2026-12-15 from provider
positioning (each provider's own flagship / mid / smallest) cross-checked
against the public leaderboards below. Exact leaderboard ranks move with
every release; the tiers were re-checked on Day 2 (2026-12-16) — see
the re-check section at the bottom.

## Sources

- **LMArena (Chatbot Arena)** — https://lmarena.ai/ — human-preference
  leaderboard for text, code and more. Used for the general ordering of
  frontier vs mid vs small models.
- **Artificial Analysis Intelligence Index** —
  https://artificialanalysis.ai/ — independent evaluations (coding,
  agentic work, reasoning, knowledge). Used for the code and agentic
  minimum tiers.
- **SWE-bench Verified** — https://www.swebench.com/ — agentic coding.
  The gap between frontier/mid models and small models on real
  repository tasks is large; this is why code generation never drops
  below tier 2.
- **Provider documentation** — each provider's model pages describe its
  own flagship / mid / smallest. Where a provider calls a model its
  flagship, it is tier 1 or 2 here; where it calls a model its smallest
  or cheapest, it is tier 3 or 4.

## Tiers

| Tier | Meaning |
| --- | --- |
| 1 — Frontier | The best a provider offers. Long-horizon reasoning, hard agentic work. |
| 2 — Strong | A small quality step down from frontier at a large price cut. The default for serious production work. |
| 3 — Capable | Good enough for most everyday tasks. The cheapest defensible option for chat, summarisation and RAG. |
| 4 — Cheapest | High-volume, verifiable work only. Output must be checkable (a label, a tag, a short extraction) because quality is visibly lower. |

## Placements

| Model | Tier | Why |
| --- | --- | --- |
| GPT-6.3 Astra | 1 | OpenAI flagship. Top of the LMArena text board family. |
| Claude Fable 5.2 | 1 | Anthropic flagship for demanding reasoning and long-horizon agentic work. |
| Gemini 4 Carbon | 1 | Google flagship. |
| GPT-6.2 Sol | 2 | OpenAI everyday/agentic model; the price cut from Astra is 4x for a small capability step down. |
| Claude Opus 5.5 | 2 | Anthropic's agentic-coding workhorse. |
| Gemini 4 Neon | 2 | Google mid flagship; strong on the Artificial Analysis index. |
| Mistral Large 4 | 2 | Mistral flagship; priced like a mid-tier model, which is why it lands here, not tier 1. |
| DeepSeek V4 Pro | 2 | DeepSeek flagship for hard reasoning and complex code. |
| GPT-6.1 Terra | 3 | OpenAI mid tier; visual reasoning and writing. |
| Claude Sonnet 5.5 | 3 | Anthropic's fast all-rounder; the default for most production chat. |
| Gemini 3.8 Flash | 3 | Google's agent/long-horizon coding Flash model. |
| Mistral Small 4 | 3 | Mistral's cost-sensitive general model. |
| DeepSeek V4.1 Flash | 3 | DeepSeek's high-volume model; strong for chat, extraction and routine code. |
| GPT-OSS 120B | 3 | Open-weight flagship on Groq; capable, not frontier. |
| GLM-5.3 Flash | 3 | Open-weight Flash model on Together AI. |
| GPT-6 Luna | 4 | OpenAI smallest; focused high-volume tasks. |
| Claude Haiku 5.5 | 4 | Anthropic smallest; high-volume classification, extraction, routing. |
| Gemini 3.5 Flash-Lite | 4 | Google smallest; high-volume agentic tasks. |
| Ministral 3 3B | 4 | Mistral smallest; edge and minimum-cost work. |
| GPT-OSS 20B | 4 | Open-weight small model on Groq. |
| Qwen3.5 9B | 4 | Open-weight small model on Together AI. |

## Minimum tier per task type

| Task type | Minimum tier | Why |
| --- | --- | --- |
| Chat | 3 | Customer-facing chat needs fluent, reliable answers; tier-4 models produce visibly weaker replies on open-ended chat (LMArena text board). |
| Classification / extraction | 4 | Output is verifiable — a label is right or wrong — so the cheapest model that gets it right is defensible. |
| Summarisation | 3 | Needs faithful compression of long context; tier-4 models drop details. |
| Code generation | 2 | SWE-bench Verified shows a steep drop below strong models; wrong code costs more than the tokens saved. |
| RAG / Q&A | 3 | Grounded answers need faithful reading of retrieved context. |
| Agentic / multi-step | 2 | Errors compound across steps; Artificial Analysis agentic evaluations show small models failing multi-step chains far more often. |

## Where judgment was used (honest limits)

- **Cross-provider tier equivalence is a judgment, not a measurement.**
  Tier 2 on OpenAI is not provably equal to tier 2 on Mistral; the
  tiers are calibrated so that "one tier down" is a real but modest
  quality step, and the top-3 comparison on the results page lets the
  user see the price of each step.
- **Cache-write cost is not modelled.** Anthropic charges for writing to
  the prompt cache (5-min write: 1.25x input on Sonnet/Opus). Ignoring
  it makes caching savings a slight upper bound; the results page does
  not claim otherwise.
- **DeepSeek peak rates** are used (off-peak is half). DeepSeek-heavy
  workloads running mostly off-peak will save more than the tool shows.
- **Haiku ≤100K tier** is used; prompts over 100K tokens cost 5x more on
  Haiku. Very long-prompt Haiku workloads are understated in cost — a
  known gap, flagged for Day 4.
- **Gemini 3.8 Flash doubles on 1 Jan 2027.** The catalog carries the
  current price with a warning; a price-change job (see
  ARCHITECTURE.md) will pick this up automatically.

## Day 2 re-check — 2026-12-16

Re-checked against the Artificial Analysis Intelligence Index
(snapshot dated 2026-12-15, via
https://data.prompt20.com/leaderboard/intelligence-index and
https://modelhunt.ai/guides/best-ai-models/, both republishing AA
data) and LMArena (Text board published 2026-11-22; WebDev board
2026-12-13; via https://www.benchleader.com/benchmarks/lmarena_text
and https://github.com/arielshakaramiro/llm-leaderboard-tracker).
The primary AA and LMArena sites were not scraped directly; scores
below are as republished by those trackers, which is a weaker source
than the primary boards and is labelled as such.

Artificial Analysis Intelligence Index (higher is better), models in
this catalog: Claude Fable 5.2 — 65; GPT-6.3 Astra — 64; Gemini 4
Neon — 62; Gemini 4 Carbon — 60; Claude Opus 5.5 — 59; GPT-6.2 Sol —
57; Claude Sonnet 5.5 — 55; Gemini 4 Hydrogen — 54 (not in catalog);
GPT-6.1 Terra — 51; Claude Haiku 5.5 — 37; DeepSeek V4.1 Flash — 32;
GPT-6 Luna — 28; Gemini 3.5 Flash-Lite — 12. LMArena Text (human
preference): Gemini 4 Carbon #1 (1527), Gemini 4 Neon #3 (1512),
Claude Opus 5.5 #5 (1507). LMArena WebDev: GPT-6.3 Astra #1 (1951),
Claude Opus 5.5 #2 (1818), Claude Fable 5.2 #3 (1817), Claude Sonnet
5.5 #5 (1771).

Findings, and what changed (nothing — with reasons):

- **Tier 1 holds.** Fable 5.2, GPT-6.3 Astra and Gemini 4 Carbon are
  each provider's flagship and sit at or near the top of both
  boards. No change.
- **Gemini 4 Neon vs Carbon is genuinely ambiguous.** AA scores Neon
  (62) above Carbon (60) and Neon is cheaper ($3/$15 vs $4/$20);
  LMArena Text ranks Carbon #1 and Neon #3. The boards disagree, so
  the provider-positioning placement (Carbon tier 1, Neon tier 2)
  stands, but a "must stay frontier" user is arguably overpaying for
  Carbon on AA's evidence. Flagged here rather than silently
  re-tiered; the top-3 comparison already surfaces Neon next to
  Carbon on price.
- **Tier 2 / tier 3 boundary holds.** Opus 5.5 (59) and GPT-6.2 Sol
  (57) sit above Sonnet 5.5 (55) and Terra (51), matching the
  tier-2/tier-3 split. Sonnet 5.5's WebDev rank (#5) is strong for a
  tier-3 model; it stays tier 3 because code generation's minimum
  tier is 2 and Sonnet is the *recommendation* users downgrade to
  for chat/RAG, not a code floor.
- **Tier 4 has a wide internal spread** (Haiku 5.5 at 37 vs
  Flash-Lite at 12). Both are "smallest model" placements; the tier
  means "verifiable work only", and within tier 4 the engine picks
  cheapest-first, which can mean recommending a much weaker model
  than another tier-4 option at a similar price. Known limitation;
  a within-tier quality floor is a Day 4 candidate.
- **DeepSeek V4 Pro could not be verified cleanly.** One tracker
  (https://www.masterthemesh.com/solo/blog/ai-models-december-2026/,
  read 2026-12-14 data) lists DeepSeek V4 Pro at AA 23 — below
  DeepSeek V4.1 Flash (32), which contradicts DeepSeek's own
  flagship positioning and is likely an effort-setting artefact.
  Placement (tier 2) is kept on provider positioning and marked
  unverified rather than re-tiered on a single conflicting number.
- **Prices spot-checked 2026-12-16** against the same trackers'
  republished list prices: Fable 5.2 $8/$40, GPT-6.3 Astra $8/$40,
  Gemini 4 Neon $3/$15, Gemini 4 Carbon $4/$20, Opus 5.5 $4/$20,
  GPT-6.2 Sol $2/$10, Sonnet 5.5 $2/$10, Terra $1/$5, Luna
  $0.10/$0.50, Haiku 5.5 $0.10/$0.50, Flash-Lite $0.30/$2.50,
  DeepSeek V4 Pro $1.32/$3.96 — all match `pricing.ts`. GPT-OSS 120B
  typical hosted price is listed at $0.15/$0.60 elsewhere; the
  catalog carries Groq's own $0.33/$0.71, which is the correct
  provider-specific price for the Groq line. No price changes.
