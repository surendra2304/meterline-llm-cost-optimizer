/**
 * POST /api/intake — plain-English workload intake.
 *
 * Server-only: GEMINI_API_KEY is read from the environment here and
 * never reaches the client bundle. All logic (validation, rate limit,
 * daily cap, fallback) lives in src/lib/intake.ts so it is unit-tested
 * without a server.
 */
import { NextResponse } from "next/server";
import {
  handleIntake,
  newIntakeState,
  RATE_LIMIT_PER_HOUR,
} from "../../../lib/intake";
import { clientIp } from "../../../lib/ratelimit";
import { getStore } from "../../../lib/store";

// One limiter state per server instance (see intake.ts header).
const state = newIntakeState();

export async function POST(request: Request) {
  let description: unknown;
  try {
    const body = (await request.json()) as { description?: unknown };
    description = body?.description;
  } catch {
    description = undefined;
  }
  const ip = clientIp(request);
  const result = await handleIntake(description, ip, {
    apiKey: process.env.GEMINI_API_KEY,
    state,
    usageStore: getStore(),
  });
  return NextResponse.json(result.body, {
    status: result.status,
    headers: { "X-RateLimit-Limit": String(RATE_LIMIT_PER_HOUR) },
  });
}
