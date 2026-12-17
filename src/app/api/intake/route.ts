/**
 * POST /api/intake — plain-English workload intake.
 *
 * Server-only: GEMINI_API_KEY is read from the environment here and
 * never reaches the client bundle. All logic (validation, rate limit,
 * daily cap, fallback) lives in src/lib/intake.ts so it is unit-tested
 * without a server.
 */
import { NextResponse } from "next/server";
import { handleIntake, newIntakeState } from "../../../lib/intake";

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
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const result = await handleIntake(description, ip, {
    apiKey: process.env.GEMINI_API_KEY,
    state,
  });
  return NextResponse.json(result.body, { status: result.status });
}
