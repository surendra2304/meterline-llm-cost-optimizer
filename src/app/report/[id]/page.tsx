/**
 * Shareable public report (Day 4): /report/[id]
 * Email/company/role are never stored in the public report record, so
 * they cannot leak here. Models, volumes and savings are shown.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ResultsView from "../../../components/ResultsView";
import { formatUSD } from "../../../lib/engine";
import { getStore } from "../../../lib/store";

export const dynamic = "force-dynamic";

async function loadReport(id: string) {
  const store = getStore();
  if (!store) return null;
  try {
    return await store.getReport(id);
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const found = await loadReport(id);
  if (!found) return { title: "Report not found — Meterline Cost Optimizer" };
  const { report } = found;
  const title = report.alreadyEfficient
    ? "LLM cost report: already efficient — Meterline"
    : `LLM cost report: ${formatUSD(report.annualSavings)}/year in potential savings — Meterline`;
  const description = `Current spend ${formatUSD(report.currentMonthly)}/month, optimised ${formatUSD(report.optimisedMonthly)}/month. See which cheaper models, caching, batch pricing and routing get you there.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const found = await loadReport(id);
  if (!found) notFound();

  return (
    <main>
      <header className="site">
        <Link className="brand" href="/">
          Meterline<span> Cost Optimizer</span>
        </Link>
        <span className="tag">Shared report · {found.createdAt.slice(0, 10)}</span>
      </header>
      <section className="hero">
        <span className="pill">Public report — no email or company shown</span>
        <h1>
          {found.report.alreadyEfficient
            ? "This LLM setup is already efficient."
            : `${formatUSD(found.report.annualSavings)} a year left on the table.`}
        </h1>
        <p className="lede">
          Calculated by deterministic code from published provider list
          prices — model downgrades, prompt caching, batch pricing,
          routing and Meterline committed capacity, applied in order so
          no dollar is counted twice.
        </p>
      </section>
      <ResultsView report={found.report} />
      <section className="card soft">
        <h2 style={{ marginTop: 0 }}>Run your own numbers</h2>
        <p className="muted">
          Free, no login. Describe your workload in plain English or fill
          in the form, and get your own shareable report.
        </p>
        <Link className="btn-primary" href="/">
          Audit my LLM spend
        </Link>
      </section>
      <footer className="site">
        <p>
          Meterline is a fictional company created for the Credex
          take-home. Prices are list prices from official provider
          pages — see PRICING_SOURCES.md in the repo.
        </p>
      </footer>
    </main>
  );
}
