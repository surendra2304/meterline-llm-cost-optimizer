import { describe, expect, it, vi } from "vitest";
import {
  handleIntake,
  newIntakeState,
  estimateCallCostUsd,
  DAILY_SPEND_CAP_USD,
  RATE_LIMIT_PER_HOUR,
} from "./intake";

const GOOD_LINE = {
  label: "Support bot",
  modelId: "openai/gpt-6.2-sol",
  requestsPerMonth: 40000,
  avgInputTokens: 2000,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good-enough",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
  inferred: { avgInputTokens: true },
};

function geminiResponse(text: string, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => ({
      candidates: [{ content: { parts: [{ text }] } }],
    }),
  } as unknown as Response;
}

const DESC = "We run a support bot, 40k chats a month.";

describe("intake endpoint logic", () => {
  it("returns validated lines on a well-formed LLM answer", async () => {
    const fetchFn = vi.fn(async () =>
      geminiResponse(JSON.stringify({ lines: [GOOD_LINE] })),
    );
    const res = await handleIntake(DESC, "1.2.3.4", {
      apiKey: "test-key",
      fetchFn: fetchFn as unknown as typeof fetch,
      state: newIntakeState(),
    });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    if (res.body.ok) {
      expect(res.body.lines).toHaveLength(1);
      expect(res.body.lines[0].inferred?.avgInputTokens).toBe(true);
    }
    // The key goes in a header to the provider, never in the URL.
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain("test-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
  });

  it("falls back to the manual form when no key is configured", async () => {
    const res = await handleIntake(DESC, "1.2.3.4", {
      apiKey: undefined,
      state: newIntakeState(),
    });
    expect(res.status).toBe(503);
    expect(res.body.ok).toBe(false);
    if (!res.body.ok) expect(res.body.fallback).toBe(true);
  });

  it("falls back when the LLM returns invalid JSON", async () => {
    const fetchFn = vi.fn(async () => geminiResponse("Sure! Here is your workload..."));
    const res = await handleIntake(DESC, "1.2.3.4", {
      apiKey: "k",
      fetchFn: fetchFn as unknown as typeof fetch,
      state: newIntakeState(),
    });
    expect(res.status).toBe(502);
    expect(res.body.ok).toBe(false);
  });

  it("falls back when the LLM output fails schema validation", async () => {
    const bad = { ...GOOD_LINE, modelId: "openai/gpt-99-ultra" };
    const fetchFn = vi.fn(async () =>
      geminiResponse(JSON.stringify({ lines: [bad] })),
    );
    const res = await handleIntake(DESC, "1.2.3.4", {
      apiKey: "k",
      fetchFn: fetchFn as unknown as typeof fetch,
      state: newIntakeState(),
    });
    expect(res.status).toBe(502);
    expect(res.body.ok).toBe(false);
  });

  it("falls back on provider error and on timeout", async () => {
    const errFetch = vi.fn(async () => geminiResponse("", false, 429));
    const r1 = await handleIntake(DESC, "1.2.3.4", {
      apiKey: "k",
      fetchFn: errFetch as unknown as typeof fetch,
      state: newIntakeState(),
    });
    expect(r1.status).toBe(502);

    const abort = new Error("aborted");
    abort.name = "AbortError";
    const timeoutFetch = vi.fn(async () => {
      throw abort;
    });
    const r2 = await handleIntake(DESC, "1.2.3.4", {
      apiKey: "k",
      fetchFn: timeoutFetch as unknown as typeof fetch,
      state: newIntakeState(),
    });
    expect(r2.status).toBe(502);
    if (!r2.body.ok) expect(r2.body.error).toContain("timed out");
  });

  it("rejects empty and over-long descriptions without calling the LLM", async () => {
    const fetchFn = vi.fn(async () => geminiResponse("{}"));
    const deps = {
      apiKey: "k",
      fetchFn: fetchFn as unknown as typeof fetch,
      state: newIntakeState(),
    };
    expect((await handleIntake("", "1.1.1.1", deps)).status).toBe(400);
    expect((await handleIntake("x".repeat(2001), "1.1.1.1", deps)).status).toBe(400);
    expect((await handleIntake(42, "1.1.1.1", deps)).status).toBe(400);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("rate-limits per IP after 10 calls in an hour", async () => {
    const fetchFn = vi.fn(async () =>
      geminiResponse(JSON.stringify({ lines: [GOOD_LINE] })),
    );
    const state = newIntakeState();
    const deps = {
      apiKey: "k",
      fetchFn: fetchFn as unknown as typeof fetch,
      state,
    };
    for (let i = 0; i < RATE_LIMIT_PER_HOUR; i++) {
      expect((await handleIntake(DESC, "9.9.9.9", deps)).status).toBe(200);
    }
    const blocked = await handleIntake(DESC, "9.9.9.9", deps);
    expect(blocked.status).toBe(429);
    // A different IP is unaffected.
    expect((await handleIntake(DESC, "8.8.8.8", deps)).status).toBe(200);
  });

  it("stops at the $5/day spend cap, checked before the call", async () => {
    const fetchFn = vi.fn(async () =>
      geminiResponse(JSON.stringify({ lines: [GOOD_LINE] })),
    );
    const state = newIntakeState();
    state.day = new Date().toISOString().slice(0, 10);
    state.dailySpendUsd = DAILY_SPEND_CAP_USD; // cap already reached
    const res = await handleIntake(DESC, "1.2.3.4", {
      apiKey: "k",
      fetchFn: fetchFn as unknown as typeof fetch,
      state,
    });
    expect(res.status).toBe(429);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("worst-case cost per call keeps 1,000 calls under the $5 cap", () => {
    const worst = estimateCallCostUsd("x".repeat(2000));
    expect(worst).toBeGreaterThan(0);
    expect(worst * 1000).toBeLessThan(DAILY_SPEND_CAP_USD);
  });
});
