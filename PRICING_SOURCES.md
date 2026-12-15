# Pricing sources

Every price in `src/lib/pricing.ts`, with the official URL and the date it
was checked. Prices are standard / pay-as-you-go list prices, USD per 1M
tokens. Checked 2026-12-15 unless noted. If a provider changes a price,
update `pricing.ts` AND this file together.

## OpenAI — https://platform.openai.com/pricing — checked 2026-12-15

| Model | Input | Cached input | Output | Batch |
| --- | --- | --- | --- | --- |
| GPT-6.3 Astra | $8.00 | $0.40 | $40.00 | 50% off |
| GPT-6.2 Sol | $2.00 | $0.10 | $10.00 | 50% off |
| GPT-6.1 Terra | $1.00 | $0.05 | $5.00 | 50% off |
| GPT-6 Luna | $0.10 | $0.01 | $0.50 | 50% off |

Notes: GPT-5 / GPT-5 mini / GPT-5 nano shut down 11 Dec 2026; GPT-4o
retires 14 Jan 2027 — neither is in the catalog. Long-context rates
(>272K input tokens) double input and raise output 1.5x; the engine uses
short-context rates and says so on the results page.

## Anthropic — https://claude.com/pricing — checked 2026-12-15

| Model | Input | Cache read | Cache write (5 min) | Output | Batch |
| --- | --- | --- | --- | --- | --- |
| Claude Fable 5.2 | $8.00 | $0.20 | $10.00 | $40.00 | 50% off |
| Claude Opus 5.5 | $4.00 | $0.20 | $5.00 | $20.00 | 50% off |
| Claude Sonnet 5.5 | $2.00 | $0.10 | $2.50 | $10.00 | 50% off |
| Claude Haiku 5.5 (≤100K prompts) | $0.10 | $0.01 | $0.125 | $0.50 | 50% off |
| Claude Haiku 5.5 (>100K prompts) | $0.50 | $0.05 | $0.625 | $2.50 | 50% off |

Notes: the engine uses the ≤100K Haiku tier and says so. Cache-write
cost is not modelled (see MODEL_TIERS.md assumptions) — caching savings
are therefore a slight upper bound on Anthropic.

## Google Gemini — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15

| Model | Input | Cached input | Output | Batch |
| --- | --- | --- | --- | --- |
| Gemini 4 Carbon | $4.00 | $0.20 | $20.00 | 50% off |
| Gemini 4 Neon | $3.00 | $0.15 | $15.00 | 50% off |
| Gemini 3.8 Flash | $0.75 | $0.075 | $3.75 | 50% off |
| Gemini 3.5 Flash-Lite | $0.30 | $0.03 | $2.50 | 50% off |

Notes: Gemini 3.8 Flash doubles to $1.50/$7.50 on 1 Jan 2027 — the
catalog carries the current price and the model note warns about it.
Gemini 3.1 Pro Preview ($2/$12, ≤200K prompts) is not in the catalog:
it is a preview, not a stable tier.

## Mistral — https://docs.mistral.ai/inference/pricing — checked 2026-12-15

| Model | Input | Cached input | Output | Batch |
| --- | --- | --- | --- | --- |
| Mistral Large 4 | $0.70 | $0.07 | $2.10 | 50% off |
| Mistral Small 4 | $0.15 | $0.015 | $0.60 | 50% off |
| Ministral 3 3B | $0.10 | $0.01 | $0.10 | 50% off |

Notes: Mistral Medium 3.5 ($1.50/$7.50) and Mistral Large 3
($0.50/$1.50) were deprecated 31 Oct 2026 and retire 30 Apr 2027 —
excluded. Mistral Large 4 is the current flagship.

## DeepSeek — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15

| Model | Input (cache miss) | Cached input | Output | Batch |
| --- | --- | --- | --- | --- |
| DeepSeek V4 Pro, peak | $1.32 | $0.044 | $3.96 | none published |
| DeepSeek V4 Pro, off-peak | $0.66 | $0.022 | $1.98 | none published |
| DeepSeek V4.1 Flash, peak | $0.30 | $0.006 | $1.20 | none published |
| DeepSeek V4.1 Flash, off-peak | $0.15 | $0.003 | $0.60 | none published |

Notes: the engine uses peak rates (conservative). Off-peak is exactly
half on every token type; peak hours are 01:00–04:00 and 06:00–10:00 UTC,
Mon–Fri. `deepseek-chat` / `deepseek-reasoner` were retired 24 Jul 2026 —
excluded.

## Groq (open-weight) — https://console.groq.com/docs/models — checked 2026-12-15

| Model | Input | Output | Batch |
| --- | --- | --- | --- |
| GPT-OSS 120B | $0.33 | $0.71 | 50% off |
| GPT-OSS 20B | $0.17 | $0.36 | 50% off |

Notes: Llama 3.1 8B and Llama 3.3 70B are now Enterprise-only on Groq
(Contact Sales) — excluded, with the old pay-as-you-go prices
($0.05/$0.08 and $0.59/$0.79) deliberately not used. Groq publishes no
cache-read price; caching savings are not counted on Groq models.

## Together AI (open-weight) — https://www.together.ai/pricing — checked 2026-12-15

| Model | Input | Cached input | Output | Batch |
| --- | --- | --- | --- | --- |
| DeepSeek V4.1 Flash | $0.30 | $0.006 | $1.20 | none verified |
| Qwen3.5 9B | $0.17 | — | $0.25 | none verified |
| GLM-5.3 Flash | $0.15 | $0.03 | $0.50 | none verified |

Notes: Llama 3.3 70B is NOT on Together's serverless list as of this
check (it appears only in the fine-tuning table) — excluded. Batch
discounts on Together serverless were not verified, so the engine counts
none; this understates Together savings rather than overstating them.
