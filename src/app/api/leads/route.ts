/**
 * POST /api/leads — save a lead + public report, email the report link.
 * Server-only keys: SUPABASE_SERVICE_ROLE_KEY / BLOB_READ_WRITE_TOKEN /
 * RESEND_API_KEY are read from env here and never reach the client.
 * Per-IP rate limit: 5/hour (headers on every response).
 */
import { NextResponse } from "next/server";
import { sendReportEmail } from "../../../lib/email";
import { handleLead, LEAD_RATE_LIMIT_PER_HOUR } from "../../../lib/leads";
import { clientIp, RateLimiter, rateLimitHeaders } from "../../../lib/ratelimit";
import { getStore } from "../../../lib/store";

const limiter = new RateLimiter(LEAD_RATE_LIMIT_PER_HOUR, 60 * 60 * 1000);

export async function POST(request: Request) {
  const limit = limiter.check(clientIp(request));
  const headers = rateLimitHeaders(limit);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many report saves from your connection. Try again in an hour." },
      { status: 429, headers },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const result = await handleLead(body, {
    store: getStore(),
    origin: new URL(request.url).origin,
    sendEmail: (args) =>
      sendReportEmail(
        { ...args, from: process.env.RESEND_FROM },
        { apiKey: process.env.RESEND_API_KEY },
      ),
  });
  return NextResponse.json(result.body, { status: result.status, headers });
}
