/**
 * Model price catalog.
 *
 * Every price traces to an official pricing page listed in
 * PRICING_SOURCES.md. Prices were checked 2026-12-15. When a provider
 * changes a price, update this file AND PRICING_SOURCES.md together.
 *
 * Conventions:
 * - Standard / pay-as-you-go list prices, USD per 1M tokens.
 * - DeepSeek: peak rates (conservative). Off-peak rates are exactly half;
 *   the results page notes off-peak as an extra, uncounted saving.
 * - Anthropic Haiku 5.5: the <=100K-prompt tier ($0.10/$0.50). Long-prompt
 *   Haiku is $0.50/$2.50 — noted in PRICING_SOURCES.md.
 * - Gemini 3.8 Flash: $0.75/$3.75 through 31 Dec 2026, doubles 1 Jan 2027.
 */
import type { ModelPrice, Tier } from "./types";

export const MODELS: ModelPrice[] = [
  // ---- OpenAI (https://platform.openai.com/pricing) ----
  { id: "openai/gpt-6.3-astra", provider: "OpenAI", name: "GPT-6.3 Astra", tier: 1, inputPerM: 8.0, outputPerM: 40.0, cacheReadPerM: 0.4, batchMultiplier: 0.5 },
  { id: "openai/gpt-6.2-sol", provider: "OpenAI", name: "GPT-6.2 Sol", tier: 2, inputPerM: 2.0, outputPerM: 10.0, cacheReadPerM: 0.1, batchMultiplier: 0.5 },
  { id: "openai/gpt-6.1-terra", provider: "OpenAI", name: "GPT-6.1 Terra", tier: 3, inputPerM: 1.0, outputPerM: 5.0, cacheReadPerM: 0.05, batchMultiplier: 0.5 },
  { id: "openai/gpt-6-luna", provider: "OpenAI", name: "GPT-6 Luna", tier: 4, inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, batchMultiplier: 0.5 },

  // ---- Anthropic (https://claude.com/pricing) ----
  { id: "anthropic/claude-fable-5-2", provider: "Anthropic", name: "Claude Fable 5.2", tier: 1, inputPerM: 8.0, outputPerM: 40.0, cacheReadPerM: 0.2, batchMultiplier: 0.5 },
  { id: "anthropic/claude-opus-5-5", provider: "Anthropic", name: "Claude Opus 5.5", tier: 2, inputPerM: 4.0, outputPerM: 20.0, cacheReadPerM: 0.2, batchMultiplier: 0.5 },
  { id: "anthropic/claude-sonnet-5-5", provider: "Anthropic", name: "Claude Sonnet 5.5", tier: 3, inputPerM: 2.0, outputPerM: 10.0, cacheReadPerM: 0.1, batchMultiplier: 0.5 },
  { id: "anthropic/claude-haiku-5-5", provider: "Anthropic", name: "Claude Haiku 5.5", tier: 4, inputPerM: 0.1, outputPerM: 0.5, cacheReadPerM: 0.01, batchMultiplier: 0.5, note: "≤100K-token prompts. Over 100K: $0.50 in / $2.50 out." },

  // ---- Google Gemini (https://ai.google.dev/gemini-api/docs/pricing) ----
  { id: "google/gemini-4-carbon", provider: "Google", name: "Gemini 4 Carbon", tier: 1, inputPerM: 4.0, outputPerM: 20.0, cacheReadPerM: 0.2, batchMultiplier: 0.5 },
  { id: "google/gemini-4-neon", provider: "Google", name: "Gemini 4 Neon", tier: 2, inputPerM: 3.0, outputPerM: 15.0, cacheReadPerM: 0.15, batchMultiplier: 0.5 },
  { id: "google/gemini-3.8-flash", provider: "Google", name: "Gemini 3.8 Flash", tier: 3, inputPerM: 0.75, outputPerM: 3.75, cacheReadPerM: 0.075, batchMultiplier: 0.5, note: "Price doubles to $1.50/$7.50 on 1 Jan 2027." },
  { id: "google/gemini-3.5-flash-lite", provider: "Google", name: "Gemini 3.5 Flash-Lite", tier: 4, inputPerM: 0.3, outputPerM: 2.5, cacheReadPerM: 0.03, batchMultiplier: 0.5 },

  // ---- Mistral (https://docs.mistral.ai/inference/pricing) ----
  { id: "mistral/mistral-large-4", provider: "Mistral", name: "Mistral Large 4", tier: 2, inputPerM: 0.7, outputPerM: 2.1, cacheReadPerM: 0.07, batchMultiplier: 0.5 },
  { id: "mistral/mistral-small-4", provider: "Mistral", name: "Mistral Small 4", tier: 3, inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.015, batchMultiplier: 0.5 },
  { id: "mistral/ministral-3-3b", provider: "Mistral", name: "Ministral 3 3B", tier: 4, inputPerM: 0.1, outputPerM: 0.1, cacheReadPerM: 0.01, batchMultiplier: 0.5 },

  // ---- DeepSeek (https://api-docs.deepseek.com/quick_start/pricing) ----
  // Peak rates. Off-peak is exactly half on every token type.
  { id: "deepseek/deepseek-v4-pro", provider: "DeepSeek", name: "DeepSeek V4 Pro", tier: 2, inputPerM: 1.32, outputPerM: 3.96, cacheReadPerM: 0.044, batchMultiplier: null, note: "Peak rate. Off-peak (most hours) is half." },
  { id: "deepseek/deepseek-flash", provider: "DeepSeek", name: "DeepSeek V4.1 Flash", tier: 3, inputPerM: 0.3, outputPerM: 1.2, cacheReadPerM: 0.006, batchMultiplier: null, note: "Peak rate. Off-peak (most hours) is half." },

  // ---- Groq, open-weight (https://console.groq.com/docs/models) ----
  { id: "groq/gpt-oss-120b", provider: "Groq", name: "GPT-OSS 120B", tier: 3, inputPerM: 0.33, outputPerM: 0.71, cacheReadPerM: null, batchMultiplier: 0.5, note: "Open-weight, served by Groq." },
  { id: "groq/gpt-oss-20b", provider: "Groq", name: "GPT-OSS 20B", tier: 4, inputPerM: 0.17, outputPerM: 0.36, cacheReadPerM: null, batchMultiplier: 0.5, note: "Open-weight, served by Groq." },

  // ---- Together AI, open-weight (https://www.together.ai/pricing) ----
  { id: "together/deepseek-v4.1-flash", provider: "Together AI", name: "DeepSeek V4.1 Flash", tier: 3, inputPerM: 0.3, outputPerM: 1.2, cacheReadPerM: 0.006, batchMultiplier: null, note: "Open-weight, served by Together AI." },
  { id: "together/qwen3.5-9b", provider: "Together AI", name: "Qwen3.5 9B", tier: 4, inputPerM: 0.17, outputPerM: 0.25, cacheReadPerM: null, batchMultiplier: null, note: "Open-weight, served by Together AI." },
  { id: "together/glm-5.3-flash", provider: "Together AI", name: "GLM-5.3 Flash", tier: 3, inputPerM: 0.15, outputPerM: 0.5, cacheReadPerM: 0.03, batchMultiplier: null, note: "Open-weight, served by Together AI." },
];

export const MODEL_BY_ID: Record<string, ModelPrice> = Object.fromEntries(
  MODELS.map((m) => [m.id, m]),
);

export function getModel(id: string): ModelPrice {
  const m = MODEL_BY_ID[id];
  if (!m) throw new Error(`Unknown model id: ${id}`);
  return m;
}

/**
 * Minimum quality tier a task may drop to. Below this tier the
 * recommendation is not defensible for that task type — see MODEL_TIERS.md.
 */
export const MIN_TIER_BY_TASK: Record<string, Tier> = {
  chat: 3,
  classification: 4,
  summarisation: 3,
  code: 2,
  rag: 3,
  agentic: 2,
};

/** Share of requests assumed "easy" for the routing lever. See engine.ts. */
export const ROUTING_EASY_SHARE = 0.3;

/** Meterline committed-capacity discount, flat off list price. */
export const METERLINE_DISCOUNT = 0.2;

/** Monthly savings below this are reported honestly as "already efficient". */
export const LOW_SAVINGS_THRESHOLD_USD = 50;
