/** Shared types for the Meterline LLM Cost Optimizer. */

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement = "frontier" | "good-enough" | "cheapest";

/** Quality tier: 1 = frontier, 4 = cheapest. See MODEL_TIERS.md. */
export type Tier = 1 | 2 | 3 | 4;

export interface ModelPrice {
  /** Stable id, e.g. "openai/gpt-6.2-sol". */
  id: string;
  provider: string;
  name: string;
  tier: Tier;
  /** USD per 1M tokens. */
  inputPerM: number;
  outputPerM: number;
  /** USD per 1M cached-input tokens, if the provider publishes one. */
  cacheReadPerM: number | null;
  /**
   * Batch multiplier on list price (0.5 = Batch API halves the price).
   * null = provider publishes no batch discount for this model.
   */
  batchMultiplier: number | null;
  /** Short note shown in the UI, e.g. price-change warnings. */
  note?: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** 0–1: share of input tokens that are a repeated prefix (system prompt, shared context). */
  repeatedPrefixShare: number;
  /** 0–1: share of requests that can wait up to 24h (batch-eligible). */
  batchableShare: number;
}

export interface LeverContribution {
  lever: "downgrade" | "caching" | "batch" | "routing" | "meterline";
  /** USD saved per month by this lever, on this line. */
  savings: number;
  /** One-sentence explanation, shown on the results page. */
  detail: string;
}

export interface LineResult {
  line: WorkloadLine;
  currentModel: ModelPrice;
  recommendedModel: ModelPrice;
  currentMonthlyCost: number;
  optimisedMonthlyCost: number;
  /** Cost after all levers except the Meterline discount. */
  preMeterlineCost: number;
  monthlySavings: number;
  annualSavings: number;
  levers: LeverContribution[];
  /** Top 3 model options for this line (cheapest qualifying first). */
  topOptions: { model: ModelPrice; monthlyCost: number; tradeOff: string }[];
  /** One-sentence reason for the recommendation. */
  reason: string;
}

export interface Report {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  /** True when the workload is already efficient (savings < $50/mo). */
  alreadyEfficient: boolean;
  computedAt: string;
}
