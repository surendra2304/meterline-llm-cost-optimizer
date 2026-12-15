import { describe, expect, it } from "vitest";
import {
  baseMonthlyCost,
  cheapestQualifyingModel,
  computeLine,
  computeReport,
  costWithCacheAndBatch,
} from "./engine";
import { MODEL_BY_ID } from "./pricing";
import type { WorkloadLine } from "./types";

function line(over: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    label: "Support bot",
    modelId: "openai/gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 2000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good-enough",
    repeatedPrefixShare: 0.5,
    batchableShare: 0.2,
    ...over,
  };
}

describe("baseMonthlyCost", () => {
  it("multiplies requests x tokens x price per million", () => {
    // 100k req x 2000 in @ $8/1M = $1,600; 100k x 300 out @ $40/1M = $1,200.
    expect(baseMonthlyCost(line(), MODEL_BY_ID["openai/gpt-6.3-astra"])).toBeCloseTo(2800, 6);
  });

  it("is zero when there are no requests", () => {
    expect(
      baseMonthlyCost(line({ requestsPerMonth: 0 }), MODEL_BY_ID["openai/gpt-6.3-astra"]),
    ).toBe(0);
  });
});

describe("cheapestQualifyingModel", () => {
  it("downgrades a frontier chat workload to the cheapest tier-3 model", () => {
    // Chat min tier is 3; cheapest tier 1–3 model for this mix is
    // GLM-5.3 Flash ($0.15/$0.50). Tier-4 models do not qualify for chat.
    const m = cheapestQualifyingModel(line());
    expect(m.tier).toBe(3);
    expect(baseMonthlyCost(line(), m)).toBeLessThan(2800);
  });

  it("stays in tier 1 when quality must stay frontier", () => {
    const m = cheapestQualifyingModel(line({ quality: "frontier" }));
    expect(m.tier).toBe(1);
  });

  it("never recommends a more expensive model than the current one", () => {
    const cheap = line({ modelId: "mistral/ministral-3-3b" });
    expect(cheapestQualifyingModel(cheap).id).toBe("mistral/ministral-3-3b");
  });
});

describe("costWithCacheAndBatch", () => {
  it("bills the cached share at the cache-read rate", () => {
    // No batch: 50% of 2000 input tokens at $0.40 cache-read vs $8 input.
    const cost = costWithCacheAndBatch(line({ batchableShare: 0 }), MODEL_BY_ID["openai/gpt-6.3-astra"]);
    // input: 100k * (1000*$8 + 1000*$0.40)/1e6 = $840; output: 100k*300*$40/1e6 = $1,200.
    expect(cost).toBeCloseTo(2040, 6);
  });

  it("halves the batchable share when batch is available", () => {
    const full = costWithCacheAndBatch(line(), MODEL_BY_ID["openai/gpt-6.3-astra"]);
    const noBatch = costWithCacheAndBatch(line({ batchableShare: 0 }), MODEL_BY_ID["openai/gpt-6.3-astra"]);
    expect(full).toBeLessThan(noBatch);
    // 20% of requests at half price: full = noBatch * (0.8 + 0.2*0.5) = noBatch * 0.9.
    expect(full).toBeCloseTo(noBatch * 0.9, 6);
  });

  it("counts no batch saving when the provider publishes no batch discount", () => {
    const withBatch = costWithCacheAndBatch(line(), MODEL_BY_ID["deepseek/deepseek-v4-pro"]);
    const withoutBatch = costWithCacheAndBatch(line({ batchableShare: 0 }), MODEL_BY_ID["deepseek/deepseek-v4-pro"]);
    expect(withBatch).toBeCloseTo(withoutBatch, 6);
  });
});

describe("computeLine — no double-counting", () => {
  it("lever savings sum exactly to current minus optimised", () => {
    const r = computeLine(line());
    const sum = r.levers.reduce((s, l) => s + l.savings, 0);
    expect(r.currentMonthlyCost - sum).toBeCloseTo(r.optimisedMonthlyCost, 6);
    expect(r.monthlySavings).toBeCloseTo(sum, 6);
  });

  it("holds for a classification line on the cheapest model (no downgrade)", () => {
    const r = computeLine(
      line({ modelId: "mistral/ministral-3-3b", taskType: "classification" }),
    );
    const sum = r.levers.reduce((s, l) => s + l.savings, 0);
    expect(r.currentMonthlyCost - sum).toBeCloseTo(r.optimisedMonthlyCost, 6);
  });

  it("holds for an agentic line that must stay frontier", () => {
    const r = computeLine(
      line({ taskType: "agentic", quality: "frontier", repeatedPrefixShare: 0.8, batchableShare: 0.5 }),
    );
    const sum = r.levers.reduce((s, l) => s + l.savings, 0);
    expect(r.currentMonthlyCost - sum).toBeCloseTo(r.optimisedMonthlyCost, 6);
  });

  it("applies the Meterline 20% discount last, on the optimised cost", () => {
    const r = computeLine(line());
    const meterline = r.levers.find((l) => l.lever === "meterline");
    expect(meterline).toBeDefined();
    expect(meterline!.savings).toBeCloseTo(r.preMeterlineCost * 0.2, 6);
  });

  it("reports zero savings for an already-optimal line", () => {
    const r = computeLine(
      line({
        modelId: "mistral/ministral-3-3b",
        taskType: "classification",
        repeatedPrefixShare: 0,
        batchableShare: 0,
      }),
    );
    // Ministral has no cheaper tier below it, no cache/batch shares:
    // only the Meterline 20% remains.
    expect(r.levers.find((l) => l.lever === "downgrade")!.savings).toBe(0);
    expect(r.levers.find((l) => l.lever === "caching")!.savings).toBe(0);
    expect(r.levers.find((l) => l.lever === "batch")!.savings).toBe(0);
    expect(r.levers.find((l) => l.lever === "routing")!.savings).toBe(0);
  });
});

describe("computeReport", () => {
  it("sums lines and flags an already-efficient workload", () => {
    const tiny = computeReport([
      line({
        modelId: "mistral/ministral-3-3b",
        taskType: "classification",
        requestsPerMonth: 100,
        repeatedPrefixShare: 0,
        batchableShare: 0,
      }),
    ]);
    expect(tiny.alreadyEfficient).toBe(true);
    expect(tiny.monthlySavings).toBeLessThan(50);
  });

  it("does not flag a large wasteful workload as efficient", () => {
    const big = computeReport([line()]);
    expect(big.alreadyEfficient).toBe(false);
    expect(big.monthlySavings).toBeGreaterThan(1000);
    expect(big.annualSavings).toBeCloseTo(big.monthlySavings * 12, 6);
  });
});
