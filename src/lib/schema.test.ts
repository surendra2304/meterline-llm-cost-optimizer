import { describe, expect, it } from "vitest";
import { validateIntakeOutput } from "./schema";

const valid = {
  lines: [
    {
      label: "Support bot",
      modelId: "openai/gpt-6.3-astra",
      requestsPerMonth: 40000,
      avgInputTokens: 1500,
      avgOutputTokens: 300,
      taskType: "chat",
      quality: "good-enough",
      repeatedPrefixShare: 0.6,
      batchableShare: 0,
      inferred: { avgInputTokens: true },
    },
  ],
};

describe("validateIntakeOutput", () => {
  it("accepts a well-formed intake result", () => {
    const r = validateIntakeOutput(valid);
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual([]);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].modelId).toBe("openai/gpt-6.3-astra");
  });

  it("rejects an unknown model id", () => {
    const r = validateIntakeOutput({
      lines: [{ ...valid.lines[0], modelId: "openai/gpt-99" }],
    });
    expect(r.ok).toBe(false);
    expect(r.errors.join(" ")).toContain("not a known model");
  });

  it("rejects a missing task type", () => {
    const bad = { lines: [{ ...valid.lines[0] }] };
    delete (bad.lines[0] as Record<string, unknown>).taskType;
    const r = validateIntakeOutput(bad);
    expect(r.ok).toBe(false);
    expect(r.errors.join(" ")).toContain("taskType");
  });

  it("rejects negative numbers and shares above 1", () => {
    const r = validateIntakeOutput({
      lines: [
        { ...valid.lines[0], requestsPerMonth: -5, repeatedPrefixShare: 1.5 },
      ],
    });
    expect(r.ok).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
  });

  it("rejects non-object input and empty line lists", () => {
    expect(validateIntakeOutput(null).ok).toBe(false);
    expect(validateIntakeOutput("hello").ok).toBe(false);
    expect(validateIntakeOutput({ lines: [] }).ok).toBe(false);
    expect(validateIntakeOutput({}).ok).toBe(false);
  });

  it("caps the number of lines at 10", () => {
    const many = {
      lines: Array.from({ length: 12 }, (_, i) => ({
        ...valid.lines[0],
        label: `Line ${i + 1}`,
      })),
    };
    const r = validateIntakeOutput(many);
    expect(r.ok).toBe(false);
    expect(r.errors.join(" ")).toContain("Too many workload lines");
  });
});
