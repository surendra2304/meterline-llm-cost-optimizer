/**
 * Dynamic OG image for a shared report (Day 4): shows the savings
 * figure, generated per report with next/og. Falls back to a generic
 * card if the report cannot be loaded — never invents a number.
 */
import { ImageResponse } from "next/og";
import { formatUSD } from "../../../lib/engine";
import { getStore } from "../../../lib/store";

export const alt = "Meterline LLM Cost Optimizer report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let headline = "Stop overpaying for LLM APIs.";
  let sub = "Free LLM cost audit — cheaper models, caching, batch pricing, routing.";
  try {
    const store = getStore();
    const found = store ? await store.getReport(id) : null;
    if (found) {
      headline = found.report.alreadyEfficient
        ? "Already efficient: under $50/mo to save."
        : `${formatUSD(found.report.annualSavings)}/year in potential LLM savings`;
      sub = `${formatUSD(found.report.currentMonthly)}/mo today → ${formatUSD(found.report.optimisedMonthly)}/mo optimised. See the full breakdown.`;
    }
  } catch {
    /* generic card above */
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 72,
          backgroundColor: "#0b2a5b",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 700, color: "#9ec1ff" }}>
          Meterline Cost Optimizer
        </div>
        <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.15, marginTop: 24 }}>
          {headline}
        </div>
        <div style={{ fontSize: 34, lineHeight: 1.4, marginTop: 28, color: "#d7e6ff" }}>
          {sub}
        </div>
      </div>
    ),
    size,
  );
}
