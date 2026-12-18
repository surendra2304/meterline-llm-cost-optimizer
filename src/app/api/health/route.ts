/**
 * GET /api/health — which server features are configured on this
 * deployment. Booleans and backend kind only; never key values.
 */
import { NextResponse } from "next/server";
import { storeKind } from "../../../lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    intakeConfigured: Boolean(process.env.GEMINI_API_KEY),
    store: storeKind(),
    emailConfigured: Boolean(process.env.RESEND_API_KEY),
  });
}
