"use client";

import { formatUSD } from "../lib/engine";
import type { Report } from "../lib/types";

const LEVER_LABELS: Record<string, string> = {
  downgrade: "Downgrade",
  caching: "Prompt caching",
  batch: "Batch pricing",
  routing: "Routing",
  meterline: "Meterline −20%",
};

export default function ResultsView({ report }: { report: Report }) {
  const maxLever = Math.max(
    1,
    ...report.lines.flatMap((l) => l.levers.map((x) => x.savings)),
  );
  const savingsPct =
    report.currentMonthly > 0
      ? Math.round((report.monthlySavings / report.currentMonthly) * 100)
      : 0;

  return (
    <section aria-live="polite" aria-label="Cost optimisation results">
      <h2>Your results</h2>

      <div className="headline">
        <div className="stat">
          <div className="k">You spend now</div>
          <div className="v">{formatUSD(report.currentMonthly)} / mo</div>
        </div>
        <div className="stat">
          <div className="k">Optimised spend</div>
          <div className="v">{formatUSD(report.optimisedMonthly)} / mo</div>
        </div>
        <div className="stat highlight">
          <div className="k">You could save</div>
          <div className="v good">{formatUSD(report.annualSavings)} / year</div>
          <div className="sub">
            {formatUSD(report.monthlySavings)} / month — {savingsPct}% of your
            current bill
          </div>
        </div>
      </div>

      {report.alreadyEfficient ? (
        <div className="notice good">
          <strong>Honest answer: you are already efficient.</strong> Your
          potential saving is under $50/month. Don&apos;t switch models for
          that — instead, leave your email below and we&apos;ll tell you when
          prices drop for your stack.
        </div>
      ) : report.monthlySavings >= 1000 ? (
        <div className="notice">
          <strong>You&apos;re leaving over $1,000/month on the table.</strong>{" "}
          That&apos;s exactly the workload Meterline&apos;s committed capacity
          is built for — leave your email below and we&apos;ll show you how to
          capture more of it.
        </div>
      ) : null}

      {report.lines.map((r) => (
        <article className="card" key={r.line.id}>
          <h3>
            {r.line.label || "Workload line"} — {r.currentModel.name} →{" "}
            {r.recommendedModel.name}
          </h3>
          <p className="muted">{r.reason}</p>
          <p>
            <span className="line-saving">
              Saves {formatUSD(r.monthlySavings)} / month
            </span>{" "}
            <span className="muted">
              ({formatUSD(r.currentMonthlyCost)} →{" "}
              {formatUSD(r.optimisedMonthlyCost)})
            </span>
          </p>
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Lever</th>
                <th className="num">Saves / mo</th>
                <th>How</th>
              </tr>
            </thead>
            <tbody>
              {r.levers.map((l) => (
                <tr key={l.lever} className={l.savings <= 0 ? "zero" : undefined}>
                  <td>{LEVER_LABELS[l.lever]}</td>
                  <td className="num">{formatUSD(l.savings)}</td>
                  <td>{l.detail}</td>
                </tr>
              ))}
              <tr>
                <td><strong>Total for this line</strong></td>
                <td className="num"><strong>{formatUSD(r.monthlySavings)}</strong></td>
                <td>
                  {formatUSD(r.currentMonthlyCost)} → {formatUSD(r.optimisedMonthlyCost)} / mo
                </td>
              </tr>
            </tbody>
          </table>
          </div>

          <h3 style={{ marginTop: 20 }}>Top 3 model options</h3>
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Model</th>
                <th className="num">Cost / mo</th>
                <th>Trade-off</th>
              </tr>
            </thead>
            <tbody>
              {r.topOptions.map((o) => (
                <tr
                  key={o.model.id}
                  className={
                    o.model.id === r.recommendedModel.id
                      ? "recommended"
                      : undefined
                  }
                >
                  <td>
                    {o.model.name}
                    {o.model.id === r.recommendedModel.id && (
                      <span className="badge">Recommended</span>
                    )}
                  </td>
                  <td className="num">{formatUSD(o.monthlyCost)}</td>
                  <td>{o.tradeOff}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </article>
      ))}

      <div className="card">
        <h3>Where the savings come from</h3>
        {(
          ["downgrade", "caching", "batch", "routing", "meterline"] as const
        ).map((lever) => {
          const total = report.lines.reduce(
            (s, r) => s + (r.levers.find((l) => l.lever === lever)?.savings ?? 0),
            0,
          );
          const pct = Math.round((total / Math.max(1, maxLever)) * 100);
          const share =
            report.monthlySavings > 0
              ? Math.round((total / report.monthlySavings) * 100)
              : 0;
          return (
            <div className="bar-row" key={lever}>
              <span>{LEVER_LABELS[lever]}</span>
              <div className="bar-track" role="img" aria-label={`${LEVER_LABELS[lever]} saves ${formatUSD(total)} per month`}>
                <div
                  className={`bar-fill${lever === "meterline" ? " meterline" : ""}`}
                  style={{ width: `${Math.max(total > 0 ? 2 : 0, pct)}%` }}
                />
              </div>
              <span className="bar-val">{formatUSD(total)}{total > 0 ? ` (${share}%)` : ""}</span>
            </div>
          );
        })}
        <p className="small">
          Each bar is that lever&apos;s share of your monthly saving. Levers
          apply in order — downgrade, caching, batch, routing, then the
          Meterline discount — so no dollar is counted twice.
        </p>
      </div>
    </section>
  );
}
