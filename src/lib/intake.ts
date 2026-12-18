/**
 * Server-side plain-English intake.
 *
 * This module is the only place an LLM is called, and only to parse a
 * workload description into structured lines. It never computes costs.
 * Every failure path returns { ok: false, fallback: true } so the UI can
 * show the manual form — the tool must work with the AI turned off.
 *
 * Cost safety (brief: a visitor must not be able to run up > $5/day):
 * - input capped at 2,000 characters, output at 1,024 tokens;
 * - per-IP rate limit: 10 calls/hour;
 * - hard daily cap: estimated spend is counted BEFORE each call and
 *   the endpoint stops at $5/day (plus a 1,000-call/day backstop,
 *   which at Flash-Lite prices is ~$2.70 worst case).
 * Day 4: when a backend store is configured, the daily counter is also
 * persisted there (store.ts) and checked before each call, so the $5
 * cap is global across instances, not per-instance. The per-IP limit
 * stays in-memory per instance (documented in ARCHITECTURE.md). If the
 * store read fails, the in-memory counter still caps this instance —
 * the endpoint never runs uncapped.
 */
import { INTAKE_MODEL, SYSTEM_PROMPT, buildUserPrompt } from "./intake-prompt";
import { validateIntakeOutput, type IntakeLine } from "./schema";

export const MAX_DESCRIPTION_CHARS = 2000;
export const RATE_LIMIT_PER_HOUR = 10;
export const DAILY_SPEND_CAP_USD = 5;
export const DAILY_CALL_CAP = 1000;
export const INTAKE_TIMEOUT_MS = 8000;

/** Flash-Lite list prices, USD per 1M tokens (PRICING_SOURCES.md). */
const INPUT_USD_PER_M = 0.3;
const OUTPUT_USD_PER_M = 2.5;
const MAX_OUTPUT_TOKENS = 1024;

export interface IntakeResponse {
  status: number;
  body:
    | { ok: true; lines: IntakeLine[] }
    | { ok: false; fallback: true; error: string };
}

export interface UsageStore {
  getDailyUsage(day: string): Promise<{ calls: number; spendUsd: number }>;
  addDailyUsage(day: string, spendUsd: number): Promise<{ calls: number; spendUsd: number }>;
}

export interface IntakeDeps {
  /** Persistent daily counter (Day 4); optional for tests/static. */
  usageStore?: UsageStore | null;
  apiKey: string | undefined;
  fetchFn?: typeof fetch;
  now?: () => number;
  /** Shared limiter state; the route passes a module-level singleton. */
  state?: IntakeState;
}

export interface IntakeState {
  /** ip -> timestamps of calls in the last hour */
  hits: Map<string, number[]>;
  /** UTC date string the daily counters belong to */
  day: string;
  dailyCalls: number;
  dailySpendUsd: number;
}

export function newIntakeState(): IntakeState {
  return { hits: new Map(), day: "", dailyCalls: 0, dailySpendUsd: 0 };
}

/** Worst-case cost of one intake call, counted before the call is made. */
export function estimateCallCostUsd(description: string): number {
  const inputTokens = Math.ceil((SYSTEM_PROMPT.length + description.length) / 4);
  return (
    (inputTokens / 1_000_000) * INPUT_USD_PER_M +
    (MAX_OUTPUT_TOKENS / 1_000_000) * OUTPUT_USD_PER_M
  );
}

function fail(status: number, error: string): IntakeResponse {
  return { status, body: { ok: false, fallback: true, error } };
}

const FALLBACK_SUFFIX =
  "You can fill in the manual form below instead — the cost math works exactly the same.";

/**
 * Handle one intake request. Never throws; every failure is a fallback
 * response the UI turns into "use the manual form".
 */
export async function handleIntake(
  description: unknown,
  ip: string,
  deps: IntakeDeps,
): Promise<IntakeResponse> {
  const now = deps.now ?? Date.now;
  const state = deps.state ?? newIntakeState();
  const fetchFn = deps.fetchFn ?? fetch;

  if (typeof description !== "string" || description.trim().length === 0) {
    return fail(400, `Describe your workload first, or use the manual form below.`);
  }
  if (description.length > MAX_DESCRIPTION_CHARS) {
    return fail(
      400,
      `That description is too long (max ${MAX_DESCRIPTION_CHARS} characters). Shorten it, or use the manual form below.`,
    );
  }
  if (!deps.apiKey) {
    return fail(
      503,
      `AI intake is not configured on this deployment. ${FALLBACK_SUFFIX}`,
    );
  }

  // Daily cap, checked before the call (never after).
  const today = new Date(now()).toISOString().slice(0, 10);
  if (state.day !== today) {
    state.day = today;
    state.dailyCalls = 0;
    state.dailySpendUsd = 0;
  }
  const estimated = estimateCallCostUsd(description);

  // Per-IP rate limit checked first (10 calls/hour), so a rate-limited
  // request never consumes daily spend-cap budget. The hit is recorded
  // below, once the caps pass.
  const hourAgo = now() - 60 * 60 * 1000;
  const hits = (state.hits.get(ip) ?? []).filter((t) => t > hourAgo);
  if (hits.length >= RATE_LIMIT_PER_HOUR) {
    state.hits.set(ip, hits);
    return fail(
      429,
      `Too many AI intake requests from your connection (limit ${RATE_LIMIT_PER_HOUR}/hour). ${FALLBACK_SUFFIX}`,
    );
  }
  // Persistent global cap (Day 4): counted BEFORE the call, like the
  // in-memory one. A store failure falls back to the in-memory counter
  // below rather than disabling the cap.
  if (deps.usageStore) {
    try {
      const persisted = await deps.usageStore.getDailyUsage(today);
      if (
        persisted.calls >= DAILY_CALL_CAP ||
        persisted.spendUsd + estimated > DAILY_SPEND_CAP_USD
      ) {
        return fail(
          429,
          `AI intake has hit its daily budget cap and is paused until tomorrow. ${FALLBACK_SUFFIX}`,
        );
      }
      await deps.usageStore.addDailyUsage(today, estimated);
    } catch {
      /* fall through to the in-memory cap */
    }
  }
  if (
    state.dailyCalls >= DAILY_CALL_CAP ||
    state.dailySpendUsd + estimated > DAILY_SPEND_CAP_USD
  ) {
    return fail(
      429,
      `AI intake has hit its daily budget cap and is paused until tomorrow. ${FALLBACK_SUFFIX}`,
    );
  }

  hits.push(now());
  state.hits.set(ip, hits);
  state.dailyCalls += 1;
  state.dailySpendUsd += estimated;

  let text: string;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetchFn(
        `https://generativelanguage.googleapis.com/v1beta/models/${INTAKE_MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": deps.apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: "user", parts: [{ text: buildUserPrompt(description) }] }],
            generationConfig: {
              temperature: 0,
              responseMimeType: "application/json",
              maxOutputTokens: MAX_OUTPUT_TOKENS,
            },
          }),
          signal: controller.signal,
        },
      );
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) {
      return fail(
        502,
        `AI intake is unavailable right now (provider returned ${res.status}). ${FALLBACK_SUFFIX}`,
      );
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!text) {
      return fail(502, `AI intake returned an empty answer. ${FALLBACK_SUFFIX}`);
    }
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "AbortError";
    return fail(
      502,
      timedOut
        ? `AI intake timed out. ${FALLBACK_SUFFIX}`
        : `AI intake could not be reached. ${FALLBACK_SUFFIX}`,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail(502, `AI intake returned data we could not read. ${FALLBACK_SUFFIX}`);
  }
  const validated = validateIntakeOutput(parsed);
  if (!validated.ok) {
    return fail(
      502,
      `AI intake could not turn that into workload lines (${validated.errors.join(" ")}). ${FALLBACK_SUFFIX}`,
    );
  }
  return { status: 200, body: { ok: true, lines: validated.lines } };
}
