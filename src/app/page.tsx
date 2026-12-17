"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import WorkloadForm from "../components/WorkloadForm";
import ResultsView from "../components/ResultsView";
import { computeReport } from "../lib/engine";
import { intakeLineToWorkload, type IntakeLine } from "../lib/schema";
import type { WorkloadLine } from "../lib/types";

const STORAGE_KEY = "meterline-workload-v1";
const LEAD_KEY = "meterline-lead-v1";

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: "line-1",
    label: "Support bot",
    modelId: "openai/gpt-6.3-astra",
    requestsPerMonth: 40000,
    avgInputTokens: 2000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good-enough",
    repeatedPrefixShare: 0.6,
    batchableShare: 0,
  },
  {
    id: "line-2",
    label: "Nightly ticket tagging",
    modelId: "openai/gpt-6.3-astra",
    requestsPerMonth: 200000,
    avgInputTokens: 800,
    avgOutputTokens: 50,
    taskType: "classification",
    quality: "cheapest",
    repeatedPrefixShare: 0.2,
    batchableShare: 0.9,
  },
];

function loadLines(): WorkloadLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_LINES;
    const parsed = JSON.parse(raw) as WorkloadLine[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_LINES;
    return parsed;
  } catch {
    return DEFAULT_LINES;
  }
}

export default function Home() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);
  const [intakeText, setIntakeText] = useState("");
  const [intakeNote, setIntakeNote] = useState<string | null>(null);
  const [intakeBusy, setIntakeBusy] = useState(false);
  // AI-extracted lines waiting for review. While this is set, the
  // results are hidden: nothing is calculated until the user confirms.
  const [pending, setPending] = useState<WorkloadLine[] | null>(null);
  const [pendingInferred, setPendingInferred] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [email, setEmail] = useState("");
  const [leadSaved, setLeadSaved] = useState(false);

  useEffect(() => {
    setLines(loadLines());
    try {
      const lead = localStorage.getItem(LEAD_KEY);
      if (lead) setLeadSaved(true);
    } catch {
      /* storage unavailable — form still works in-memory */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* storage unavailable — form still works in-memory */
    }
  }, [lines, hydrated]);

  const report = useMemo(() => {
    try {
      return computeReport(lines);
    } catch {
      return null;
    }
  }, [lines]);

  async function handleIntake() {
    if (!intakeText.trim()) {
      setIntakeNote("Describe your workload first — or just use the manual form below.");
      return;
    }
    setIntakeBusy(true);
    setIntakeNote(null);
    try {
      // Relative path: resolves to /api/intake on the server deploy,
      // and 404s on the static GitHub Pages build (fallback below).
      const res = await fetch("api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: intakeText }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; lines: IntakeLine[] }
        | { ok: false; error?: string }
        | null;
      if (!res.ok || !data || !data.ok) {
        setIntakeNote(
          (data && !data.ok && data.error) ||
            "AI intake is unavailable on this deployment. Fill in the manual form below instead — the cost math works exactly the same.",
        );
        return;
      }
      const stamp = Date.now();
      const extracted = data.lines.map((l, i) =>
        intakeLineToWorkload(l, `intake-${stamp}-${i}`),
      );
      const inferred: Record<string, Record<string, boolean>> = {};
      data.lines.forEach((l, i) => {
        inferred[extracted[i].id] = l.inferred ?? {};
      });
      setPending(extracted);
      setPendingInferred(inferred);
      setIntakeNote(
        "Here is what the AI extracted. Review and edit every value — fields marked “inferred” were estimated, not read from your words. Nothing is calculated until you confirm.",
      );
    } catch {
      setIntakeNote(
        "AI intake could not be reached. Fill in the manual form below instead — the cost math works exactly the same.",
      );
    } finally {
      setIntakeBusy(false);
    }
  }

  function confirmPending() {
    if (!pending) return;
    setLines(pending);
    setPending(null);
    setPendingInferred({});
    setIntakeNote("Workload updated from your description. The breakdown below is calculated by deterministic code, not AI.");
  }

  function discardPending() {
    setPending(null);
    setPendingInferred({});
    setIntakeNote("Discarded the AI extraction. Your manual form below is unchanged.");
  }

  function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) return;
    try {
      localStorage.setItem(LEAD_KEY, JSON.stringify({ email, at: new Date().toISOString() }));
    } catch {
      /* ignore */
    }
    setLeadSaved(true);
  }

  return (
    <main>
      <header className="site">
        <Link className="brand" href="/">Meterline<span> Cost Optimizer</span></Link>
        <span className="tag">Free · No login · Prices checked 16 Dec 2026</span>
      </header>

      <section className="hero">
        <span className="pill">Free tool — no login required</span>
        <h1>Stop overpaying for LLM APIs.</h1>
        <p className="lede">
          Most teams pick one frontier model at launch and never revisit it.
          Describe your workload and see what you spend today, which cheaper
          models meet your quality bar, and what prompt caching, batch
          pricing, routing and committed capacity would save you.
        </p>
      </section>

      <section className="card" aria-label="Describe your workload in plain English">
        <h2 style={{ marginTop: 0 }}>Describe it in plain English</h2>
        <p className="muted">
          Example: “We run a support bot on a GPT-6-class model, about 40k
          chats a month with a long system prompt, and a nightly job that tags
          200k tickets.”
        </p>
        <label htmlFor="intake">Your workload, in your own words</label>
        <textarea
          id="intake"
          value={intakeText}
          onChange={(e) => setIntakeText(e.target.value)}
          maxLength={2000}
          placeholder="We run a support bot on GPT-6-class, 40k chats a month…"
        />
        <div className="row">
          <button type="button" className="btn-primary" onClick={handleIntake} disabled={intakeBusy}>
            {intakeBusy ? "Reading your description…" : "Turn this into workload lines"}
          </button>
        </div>
        {intakeNote && <div className="notice info" role="status">{intakeNote}</div>}
        <p className="small">
          The AI only fills the form — it never touches the cost math. You
          review and edit every extracted value before anything is calculated.
          Full prompt in PROMPTS.md.
        </p>
      </section>

      {pending ? (
        <>
          <h2>Review the extracted workload</h2>
          <p className="muted">
            Edit anything that looks wrong. Results stay hidden until you
            confirm — the AI fills the form, you approve it, then
            deterministic code does the math.
          </p>
          <WorkloadForm lines={pending} onChange={setPending} inferred={pendingInferred} />
          <div className="row">
            <button type="button" className="btn-primary" onClick={confirmPending}>
              Looks right — calculate my savings
            </button>
            <button type="button" className="btn-ghost" onClick={discardPending}>
              Discard and use the manual form
            </button>
          </div>
        </>
      ) : (
        <>
          <h2>Your workload</h2>
          <p className="muted">
            Fill in each line below. Your entries are saved in this browser and
            survive a reload.
          </p>
          <WorkloadForm lines={lines} onChange={setLines} />
          {report && <ResultsView report={report} />}
        </>
      )}

      <section className="card soft" aria-label="Save your report">
        <h2 style={{ marginTop: 0 }}>Save your report</h2>
        {leadSaved ? (
          <p role="status">
            Saved. When the backend lands (Day 4) your report link will be
            emailed to you. For now it is stored only in this browser.
          </p>
        ) : (
          <form onSubmit={handleLeadSubmit}>
            <p className="muted">
              Enter your email and we&apos;ll send you a link to this report —
              and tell you when prices drop for your stack.
            </p>
            <label htmlFor="lead-email">Work email</label>
            <input
              id="lead-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
            <button type="submit" className="btn-primary">Email me my report</button>
            <p className="small">
              No spam, no selling your address. The email backend ships on Day
              4; until then your address is stored only in this browser.
            </p>
          </form>
        )}
      </section>

      <footer className="site">
        <p>
          Meterline is a fictional company created for the Credex take-home.
          Prices are list prices from official provider pages, checked
          15–16 Dec 2026 — see PRICING_SOURCES.md in the repo. The cost math is
          deterministic code; the only AI in this tool fills the form above.
        </p>
        <p>
          <a href="https://github.com/surendra2304/meterline-llm-cost-optimizer">Source on GitHub</a>
        </p>
      </footer>
    </main>
  );
}
