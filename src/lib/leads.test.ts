import { describe, expect, it, vi } from "vitest";
import { buildReportEmail, sendReportEmail } from "./email";
import { handleIntake, newIntakeState, DAILY_SPEND_CAP_USD } from "./intake";
import { handleLead, validateLeadInput } from "./leads";
import { RateLimiter } from "./ratelimit";
import type { LeadRecord, PublicReport, Store } from "./store";

const LINE = {
  label: "Support bot",
  modelId: "openai/gpt-6.3-astra",
  requestsPerMonth: 40000,
  avgInputTokens: 2000,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good-enough",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
};

function fakeStore(): Store & {
  leads: LeadRecord[];
  reports: PublicReport[];
  usage: { calls: number; spendUsd: number };
} {
  const store = {
    kind: "vercel-blob" as const,
    leads: [] as LeadRecord[],
    reports: [] as PublicReport[],
    usage: { calls: 0, spendUsd: 0 },
    async saveLead(lead: LeadRecord) {
      store.leads.push(lead);
    },
    async saveReport(report: PublicReport) {
      store.reports.push(report);
    },
    async getReport(id: string) {
      return store.reports.find((r) => r.id === id) ?? null;
    },
    async getDailyUsage(day: string) {
      return { day, ...store.usage };
    },
    async addDailyUsage(day: string, spendUsd: number) {
      store.usage.calls += 1;
      store.usage.spendUsd += spendUsd;
      return { day, ...store.usage };
    },
  };
  return store;
}

describe("lead validation", () => {
  it("accepts email + optional fields + valid lines", () => {
    const result = validateLeadInput({
      email: "  Person@Company.com ",
      company: "Acme",
      role: "Eng lead",
      spendBand: "1000-10000",
      lines: [LINE],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.email).toBe("person@company.com");
      expect(result.value.lines[0].id).toBe("line-1");
    }
  });

  it("rejects bad email, unknown spend band and unknown model", () => {
    expect(validateLeadInput({ email: "nope", lines: [LINE] }).ok).toBe(false);
    expect(
      validateLeadInput({ email: "a@b.com", spendBand: "lots", lines: [LINE] }).ok,
    ).toBe(false);
    expect(
      validateLeadInput({
        email: "a@b.com",
        lines: [{ ...LINE, modelId: "made/up" }],
      }).ok,
    ).toBe(false);
    expect(validateLeadInput({ email: "a@b.com", lines: [] }).ok).toBe(false);
  });
});

describe("handleLead", () => {
  it("stores lead privately, public report stripped, returns shareable URL", async () => {
    const store = fakeStore();
    let n = 0;
    const result = await handleLead(
      { email: "a@company.com", company: "SecretCo", lines: [LINE] },
      {
        store,
        origin: "https://example.vercel.app",
        sendEmail: async () => ({ status: "not_configured" as const }),
        idFn: () => `id-${++n}`,
      },
    );
    expect(result.status).toBe(201);
    if (result.body.ok) {
      expect(result.body.reportUrl).toBe(
        "https://example.vercel.app/report/id-1",
      );
      expect(result.body.emailStatus).toBe("not_configured");
      expect(result.body.annualSavings).toBeGreaterThan(0);
    }
    expect(store.leads[0].email).toBe("a@company.com");
    const publicJson = JSON.stringify(store.reports[0]);
    expect(publicJson).not.toContain("a@company.com");
    expect(publicJson).not.toContain("SecretCo");
    // Server recomputed the report from the lines.
    expect(store.reports[0].report.currentMonthly).toBeGreaterThan(0);
  });

  it("fails honestly with 503 when no backend is configured", async () => {
    const result = await handleLead(
      { email: "a@company.com", lines: [LINE] },
      {
        store: null,
        origin: "https://example.vercel.app",
        sendEmail: async () => ({ status: "sent" as const }),
      },
    );
    expect(result.status).toBe(503);
    expect(result.body.ok).toBe(false);
  });
});

describe("rate limiter", () => {
  it("allows up to the limit per window, then blocks with retry-after", () => {
    const limiter = new RateLimiter(3, 60_000);
    const t = 1_000_000;
    expect(limiter.check("1.2.3.4", t).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", t + 1).remaining).toBe(1);
    expect(limiter.check("1.2.3.4", t + 2).allowed).toBe(true);
    const blocked = limiter.check("1.2.3.4", t + 3);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    // A different IP is unaffected; the window slides.
    expect(limiter.check("5.6.7.8", t + 3).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", t + 60_001).allowed).toBe(true);
  });
});

describe("persistent daily spend cap", () => {
  it("refuses intake before the LLM call when persisted spend hits $5", async () => {
    const store = fakeStore();
    store.usage = { calls: 900, spendUsd: DAILY_SPEND_CAP_USD };
    const fetchFn = vi.fn(async () => new Response("{}", { status: 200 }));
    const result = await handleIntake("support bot", "1.2.3.4", {
      apiKey: "test-key",
      fetchFn: fetchFn as unknown as typeof fetch,
      state: newIntakeState(),
      usageStore: store,
    });
    expect(result.status).toBe(429);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("records worst-case spend in the store before calling the LLM", async () => {
    const store = fakeStore();
    const fetchFn = vi.fn(async () =>
      Response.json({
        candidates: [
          { content: { parts: [{ text: JSON.stringify({ lines: [LINE] }) }] } },
        ],
      }),
    );
    const result = await handleIntake("support bot on GPT", "1.2.3.4", {
      apiKey: "test-key",
      fetchFn: fetchFn as unknown as typeof fetch,
      state: newIntakeState(),
      usageStore: store,
    });
    expect(result.status).toBe(200);
    expect(store.usage.calls).toBe(1);
    expect(store.usage.spendUsd).toBeGreaterThan(0);
    expect(store.usage.spendUsd).toBeLessThan(0.01);
  });
});

describe("transactional email", () => {
  it("builds a report email containing the link and savings", () => {
    const email = buildReportEmail({
      to: "a@company.com",
      reportUrl: "https://example.vercel.app/report/abc",
      monthlySavings: 500,
      annualSavings: 6000,
    });
    expect(email.to).toEqual(["a@company.com"]);
    expect(email.text).toContain("https://example.vercel.app/report/abc");
    expect(email.subject).toContain("$6,000");
  });

  it("reports not_configured without a key and never claims sent", async () => {
    const result = await sendReportEmail(
      {
        to: "a@company.com",
        reportUrl: "https://example.vercel.app/report/abc",
        monthlySavings: 1,
        annualSavings: 12,
      },
      {},
    );
    expect(result.status).toBe("not_configured");
  });

  it("sends via Resend API shape when a key is configured", async () => {
    const fetchFn = vi.fn(async () => Response.json({ id: "msg-123" }));
    const result = await sendReportEmail(
      {
        to: "a@company.com",
        reportUrl: "https://example.vercel.app/report/abc",
        monthlySavings: 1,
        annualSavings: 12,
      },
      { apiKey: "re_test", fetchFn: fetchFn as unknown as typeof fetch },
    );
    expect(result).toEqual({ status: "sent", id: "msg-123" });
    expect(fetchFn).toHaveBeenCalledWith(
      "https://api.resend.com/emails",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("bounds the email wait with an abort signal and fails honestly on timeout", async () => {
    let seenSignal: unknown;
    const fetchFn = vi.fn(async (_url: string, init?: RequestInit) => {
      seenSignal = init?.signal;
      throw new DOMException("timed out", "TimeoutError");
    });
    const result = await sendReportEmail(
      {
        to: "a@company.com",
        reportUrl: "https://example.vercel.app/report/abc",
        monthlySavings: 1,
        annualSavings: 12,
      },
      { apiKey: "re_test", fetchFn: fetchFn as unknown as typeof fetch },
    );
    expect(seenSignal).toBeInstanceOf(AbortSignal);
    expect(result.status).toBe("failed");
  });
});
