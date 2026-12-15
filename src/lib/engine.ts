/**
 * Deterministic cost engine.
 *
 * NO LLM is involved here: every number comes from the price catalog
 * (src/lib/pricing.ts) and the arithmetic below. The intake LLM only
 * fills the workload form; this file decides what anything costs.
 *
 * LEVER ORDER (and why — each lever works on the cost left by the
 * previous one, so nothing is ever counted twice):
 *
 *  1. Downgrade — the whole line moves to the cheapest model that meets
 *     the quality requirement for the task type. Everything after this
 *     is priced on the NEW model, so caching savings on a model we just
 *     recommended replacing are never counted.
 *  2. Caching — the repeated-prefix share of input tokens is billed at
 *     the new model's cache-read rate instead of its input rate.
 *  3. Batch — the batchable share of requests is billed at the new
 *     model's batch multiplier (usually 0.5x), applied to the
 *     post-caching cost of that share.
 *  4. Routing — 30% of requests (the "easy" share) move to the cheapest
 *     model one tier below the downgraded model, if one exists. The
 *     routed share is priced with the same caching and batch proportions
 *     as the rest, so the saving is only the model-price difference.
 *  5. Meterline committed capacity — a flat 20% off the final optimised
 *     cost, applied last because it is a discount on the bill, not a
 *     change to how the workload runs.
 *
 * Invariant (tested): for every line,
 *   current - sum(lever savings) == optimisedMonthlyCost.
 */
import {
  MODELS,
  MODEL_BY_ID,
  MIN_TIER_BY_TASK,
  ROUTING_EASY_SHARE,
  METERLINE_DISCOUNT,
  LOW_SAVINGS_THRESHOLD_USD,
} from "./pricing";
import type {
  LeverContribution,
  LineResult,
  ModelPrice,
  Report,
  TaskType,
  WorkloadLine,
} from "./types";

export function clamp01(x: number): number {
  if (!Number.isFinite(x)) return 0;
  return Math.min(1, Math.max(0, x));
}

/** Monthly cost of a line on a given model, with NO levers applied. */
export function baseMonthlyCost(line: WorkloadLine, model: ModelPrice): number {
  const inputCost =
    (line.requestsPerMonth * line.avgInputTokens * model.inputPerM) / 1e6;
  const outputCost =
    (line.requestsPerMonth * line.avgOutputTokens * model.outputPerM) / 1e6;
  return inputCost + outputCost;
}

/**
 * Cost of a line on a model WITH caching and batch applied (no downgrade,
 * no routing, no Meterline discount). Used for the routed share and for
 * the post-downgrade cost.
 */
export function costWithCacheAndBatch(
  line: WorkloadLine,
  model: ModelPrice,
): number {
  const req = line.requestsPerMonth;
  const inTok = line.avgInputTokens;
  const outTok = line.avgOutputTokens;
  const cachedShare = clamp01(line.repeatedPrefixShare);
  const batchShare = clamp01(line.batchableShare);

  // Input: cached share at cache-read rate (if published), rest at input rate.
  const cacheRate = model.cacheReadPerM ?? model.inputPerM;
  const inputPerReq =
    (inTok * (1 - cachedShare) * model.inputPerM +
      inTok * cachedShare * cacheRate) /
    1e6;
  const outputPerReq = (outTok * model.outputPerM) / 1e6;
  const perReq = inputPerReq + outputPerReq;

  // Batch: the batchable share pays the batch multiplier on the whole
  // per-request cost; the rest pays full price.
  const mult = model.batchMultiplier ?? 1;
  const blendedPerReq = perReq * (1 - batchShare) + perReq * batchShare * mult;
  return req * blendedPerReq;
}

/** Cheapest model whose tier meets the requirement for this line. */
export function cheapestQualifyingModel(line: WorkloadLine): ModelPrice {
  const current = MODEL_BY_ID[line.modelId];
  const minTier = MIN_TIER_BY_TASK[line.taskType as TaskType] ?? 3;
  // Worst acceptable tier number: 1 for "must stay frontier", otherwise
  // the task's minimum tier. Tier numbers run 1 (frontier) to 4
  // (cheapest), so a model qualifies when its tier is no better than the
  // current model (never upgrade) and no worse than the quality bar.
  const worstTier = line.quality === "frontier" ? 1 : minTier;
  const currentTier = current?.tier ?? 4;
  const candidates = MODELS.filter(
    (m) => m.tier >= currentTier && m.tier <= worstTier,
  ).sort((a, b) => baseMonthlyCost(line, a) - baseMonthlyCost(line, b));
  // Never recommend a model more expensive than the current one.
  const currentCost = current ? baseMonthlyCost(line, current) : Infinity;
  const cheapest =
    candidates.length > 0 && baseMonthlyCost(line, candidates[0]) <= currentCost
      ? candidates[0]
      : undefined;
  return cheapest ?? (current as ModelPrice);
}

/** Top 3 model options for a line: cheapest qualifying first. */
export function topOptions(
  line: WorkloadLine,
): { model: ModelPrice; monthlyCost: number; tradeOff: string }[] {
  const current = MODEL_BY_ID[line.modelId];
  const minTier = MIN_TIER_BY_TASK[line.taskType as TaskType] ?? 3;
  const worstTier = line.quality === "frontier" ? 1 : minTier;
  const currentTier = current?.tier ?? 4;
  const ranked = MODELS.filter(
    (m) => m.tier >= currentTier && m.tier <= worstTier,
  )
    .map((m) => ({ model: m, monthlyCost: baseMonthlyCost(line, m) }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);
  return ranked.map(({ model, monthlyCost }) => ({
    model,
    monthlyCost,
    tradeOff:
      model.tier === 1
        ? "Frontier quality — highest cost in its class."
        : model.tier === 2
          ? "Strong all-rounder — small quality trade-off for a large price cut."
          : model.tier === 3
            ? "Capable for this task — the cheapest defensible option for most teams."
            : "Cheapest that works — best for high-volume, verifiable work; watch output quality.",
  }));
}

function tierName(tier: number): string {
  return tier === 1
    ? "frontier"
    : tier === 2
      ? "strong"
      : tier === 3
        ? "capable"
        : "cheapest";
}

export function computeLine(line: WorkloadLine): LineResult {
  const current = MODEL_BY_ID[line.modelId];
  if (!current) throw new Error(`Unknown model id: ${line.modelId}`);
  const currentCost = baseMonthlyCost(line, current);
  const levers: LeverContribution[] = [];

  // 1. Downgrade.
  const recommended = cheapestQualifyingModel(line);
  const downgradedCost = baseMonthlyCost(line, recommended);
  const downgradeSavings = Math.max(0, currentCost - downgradedCost);
  levers.push({
    lever: "downgrade",
    savings: downgradeSavings,
    detail:
      recommended.id === current.id
        ? `Already on the cheapest model that meets the ${line.taskType} quality bar — no downgrade available.`
        : `Move ${line.label} from ${current.name} to ${recommended.name} (${tierName(recommended.tier)} tier, still meets the ${line.taskType} bar).`,
  });

  // 2. Caching — on the NEW model, so we never count caching savings on
  // a model we just recommended replacing.
  const cachedCost = costWithCacheAndBatch(
    { ...line, batchableShare: 0 },
    recommended,
  );
  const cachingSavings = Math.max(0, downgradedCost - cachedCost);
  levers.push({
    lever: "caching",
    savings: cachingSavings,
    detail:
      recommended.cacheReadPerM === null
        ? `${recommended.name} publishes no cache-read price, so no caching saving is counted.`
        : `${Math.round(clamp01(line.repeatedPrefixShare) * 100)}% of input is a repeated prefix; billing it at the ${recommended.name} cache-read rate ($${recommended.cacheReadPerM}/1M) instead of $${recommended.inputPerM}/1M.`,
  });

  // 3. Batch — on the post-caching cost, batchable share only.
  const batchedCost = costWithCacheAndBatch(line, recommended);
  const batchSavings = Math.max(0, cachedCost - batchedCost);
  levers.push({
    lever: "batch",
    savings: batchSavings,
    detail:
      recommended.batchMultiplier === null
        ? `${recommended.name} publishes no batch discount, so no batch saving is counted.`
        : `${Math.round(clamp01(line.batchableShare) * 100)}% of requests can wait 24h; the Batch API halves their price.`,
  });

  // 4. Routing — 30% of requests to the cheapest model one tier below
  // the recommended model, priced with the same caching/batch mix.
  let routingSavings = 0;
  let routingDetail = "Already on the cheapest tier — no cheaper model to route easy requests to.";
  const routedLine: WorkloadLine = {
    ...line,
    requestsPerMonth: line.requestsPerMonth * ROUTING_EASY_SHARE,
  };
  // Cheapest model one tier below the recommended model, judged on the
  // routed share's actual cost (with caching/batch), not on list price.
  const oneTierDown = MODELS.filter(
    (m) => m.tier === recommended.tier + 1,
  ).sort(
    (a, b) =>
      costWithCacheAndBatch(routedLine, a) - costWithCacheAndBatch(routedLine, b),
  )[0];
  if (oneTierDown) {
    const routedOnRecommended = costWithCacheAndBatch(routedLine, recommended);
    const routedOnSmall = costWithCacheAndBatch(routedLine, oneTierDown);
    routingSavings = Math.max(0, routedOnRecommended - routedOnSmall);
    routingDetail = `Route the easiest ${Math.round(ROUTING_EASY_SHARE * 100)}% of requests to ${oneTierDown.name} (one tier down, same caching/batch mix); the rest stays on ${recommended.name}.`;
  }
  levers.push({ lever: "routing", savings: routingSavings, detail: routingDetail });

  // Recompute the pre-Meterline cost from the lever chain so the numbers
  // always reconcile: current - (downgrade + caching + batch + routing).
  const preMeterlineCost =
    currentCost -
    downgradeSavings -
    cachingSavings -
    batchSavings -
    routingSavings;

  // 5. Meterline committed capacity — 20% off the final optimised cost.
  const meterlineSavings = preMeterlineCost * METERLINE_DISCOUNT;
  levers.push({
    lever: "meterline",
    savings: meterlineSavings,
    detail:
      "Meterline committed-use capacity: a flat 20% off list price on the optimised bill.",
  });

  const optimisedMonthlyCost = preMeterlineCost - meterlineSavings;
  const monthlySavings = currentCost - optimisedMonthlyCost;

  const reason =
    recommended.id === current.id
      ? `Keep ${current.name} — it is already the cheapest model that meets the ${line.taskType} bar. Savings come from caching, batch and routing instead.`
      : `Switch to ${recommended.name}: it meets the ${line.taskType} quality bar at a fraction of the ${current.name} price.`;

  return {
    line,
    currentModel: current,
    recommendedModel: recommended,
    currentMonthlyCost: currentCost,
    optimisedMonthlyCost,
    preMeterlineCost,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    levers,
    topOptions: topOptions(line),
    reason,
  };
}

export function computeReport(lines: WorkloadLine[]): Report {
  const results = lines.map(computeLine);
  const currentMonthly = results.reduce((s, r) => s + r.currentMonthlyCost, 0);
  const optimisedMonthly = results.reduce(
    (s, r) => s + r.optimisedMonthlyCost,
    0,
  );
  const monthlySavings = currentMonthly - optimisedMonthly;
  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    alreadyEfficient: monthlySavings < LOW_SAVINGS_THRESHOLD_USD,
    computedAt: new Date().toISOString(),
  };
}

export function formatUSD(n: number): string {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
