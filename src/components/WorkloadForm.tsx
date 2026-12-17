"use client";

import { MODELS } from "../lib/pricing";
import type { TaskType, QualityRequirement, WorkloadLine } from "../lib/types";

const TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: "chat", label: "Chat" },
  { value: "classification", label: "Classification / extraction" },
  { value: "summarisation", label: "Summarisation" },
  { value: "code", label: "Code generation" },
  { value: "rag", label: "RAG / Q&A" },
  { value: "agentic", label: "Agentic / multi-step" },
];

const QUALITIES: { value: QualityRequirement; label: string }[] = [
  { value: "frontier", label: "Must stay frontier" },
  { value: "good-enough", label: "Good enough is fine" },
  { value: "cheapest", label: "Cheapest that works" },
];

const PROVIDERS = [...new Set(MODELS.map((m) => m.provider))];

interface Props {
  lines: WorkloadLine[];
  onChange: (lines: WorkloadLine[]) => void;
  /** AI-review mode: per-line map of fields the LLM inferred (estimated). */
  inferred?: Record<string, Record<string, boolean>>;
}

const FIELD_LABELS: Record<string, string> = {
  label: "name",
  modelId: "model",
  requestsPerMonth: "requests/month",
  avgInputTokens: "input tokens",
  avgOutputTokens: "output tokens",
  taskType: "task type",
  quality: "quality",
  repeatedPrefixShare: "repeated prefix share",
  batchableShare: "batchable share",
};

function updateLine(lines: WorkloadLine[], id: string, patch: Partial<WorkloadLine>): WorkloadLine[] {
  return lines.map((l) => (l.id === id ? { ...l, ...patch } : l));
}

export default function WorkloadForm({ lines, onChange, inferred }: Props) {
  return (
    <div>
      {lines.map((line, i) => (
        <section className="card" key={line.id} aria-label={`Workload line ${i + 1}`}>
          <div className="line-head">
            <h3>Line {i + 1}</h3>
            {lines.length > 1 && (
              <button
                type="button"
                className="btn-danger btn-sm"
                onClick={() => onChange(lines.filter((l) => l.id !== line.id))}
              >
                Remove line
              </button>
            )}
          </div>

          {inferred?.[line.id] &&
            Object.keys(inferred[line.id]).filter((k) => inferred[line.id][k]).length > 0 && (
              <p className="notice info" role="status">
                Inferred by AI (estimated, please check):{" "}
                {Object.keys(inferred[line.id])
                  .filter((k) => inferred[line.id][k])
                  .map((k) => FIELD_LABELS[k] ?? k)
                  .join(", ")}
              </p>
            )}

          <label htmlFor={`${line.id}-label`}>What is this workload?</label>
          <input
            id={`${line.id}-label`}
            value={line.label}
            onChange={(e) => onChange(updateLine(lines, line.id, { label: e.target.value }))}
            placeholder="e.g. Support bot, nightly ticket tagging"
          />

          <div className="grid two">
            <div>
              <label htmlFor={`${line.id}-model`}>Current model</label>
              <select
                id={`${line.id}-model`}
                value={line.modelId}
                onChange={(e) => onChange(updateLine(lines, line.id, { modelId: e.target.value }))}
              >
                {PROVIDERS.map((p) => (
                  <optgroup key={p} label={p}>
                    {MODELS.filter((m) => m.provider === p).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — ${m.inputPerM}/${m.outputPerM} per 1M tokens
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${line.id}-task`}>Task type</label>
              <select
                id={`${line.id}-task`}
                value={line.taskType}
                onChange={(e) => onChange(updateLine(lines, line.id, { taskType: e.target.value as TaskType }))}
              >
                {TASK_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid three">
            <div>
              <label htmlFor={`${line.id}-req`}>Requests / month</label>
              <input
                id={`${line.id}-req`}
                type="number" inputMode="numeric" min={0} step={100}
                value={line.requestsPerMonth}
                onChange={(e) => onChange(updateLine(lines, line.id, { requestsPerMonth: Math.max(0, Number(e.target.value) || 0) }))}
              />
            </div>
            <div>
              <label htmlFor={`${line.id}-in`}>Avg input tokens / request</label>
              <input
                id={`${line.id}-in`}
                type="number" inputMode="numeric" min={0}
                value={line.avgInputTokens}
                onChange={(e) => onChange(updateLine(lines, line.id, { avgInputTokens: Math.max(0, Number(e.target.value) || 0) }))}
              />
            </div>
            <div>
              <label htmlFor={`${line.id}-out`}>Avg output tokens / request</label>
              <input
                id={`${line.id}-out`}
                type="number" inputMode="numeric" min={0}
                value={line.avgOutputTokens}
                onChange={(e) => onChange(updateLine(lines, line.id, { avgOutputTokens: Math.max(0, Number(e.target.value) || 0) }))}
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${line.id}-quality`}>Quality requirement</label>
            <select
              id={`${line.id}-quality`}
              value={line.quality}
              onChange={(e) => onChange(updateLine(lines, line.id, { quality: e.target.value as QualityRequirement }))}
            >
              {QUALITIES.map((q) => (
                <option key={q.value} value={q.value}>{q.label}</option>
              ))}
            </select>
          </div>

          <div className="grid two">
            <div>
              <label htmlFor={`${line.id}-prefix`}>
                Repeated prefix share: {Math.round(line.repeatedPrefixShare * 100)}%
              </label>
              <input
                id={`${line.id}-prefix`}
                type="range" min={0} max={1} step={0.05}
                value={line.repeatedPrefixShare}
                onChange={(e) => onChange(updateLine(lines, line.id, { repeatedPrefixShare: Number(e.target.value) }))}
              />
              <p className="small">Share of input that is the same system prompt or shared context — this is what prompt caching saves on.</p>
            </div>
            <div>
              <label htmlFor={`${line.id}-batch`}>
                Can wait 24h: {Math.round(line.batchableShare * 100)}%
              </label>
              <input
                id={`${line.id}-batch`}
                type="range" min={0} max={1} step={0.05}
                value={line.batchableShare}
                onChange={(e) => onChange(updateLine(lines, line.id, { batchableShare: Number(e.target.value) }))}
              />
              <p className="small">Share of requests that can wait up to 24 hours — this is what batch pricing saves on.</p>
            </div>
          </div>
        </section>
      ))}

      <button
        type="button"
        className="btn-ghost"
        onClick={() =>
          onChange([
            ...lines,
            {
              id: `line-${Date.now()}`,
              label: "",
              modelId: "openai/gpt-6.2-sol",
              requestsPerMonth: 10000,
              avgInputTokens: 1000,
              avgOutputTokens: 200,
              taskType: "chat",
              quality: "good-enough",
              repeatedPrefixShare: 0.3,
              batchableShare: 0,
            },
          ])
        }
      >
        + Add another workload line
      </button>
    </div>
  );
}
