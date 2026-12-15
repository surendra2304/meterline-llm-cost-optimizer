/**
 * Validation for LLM intake output.
 *
 * The intake LLM (see PROMPTS.md) must return JSON matching this schema.
 * Anything that fails validation is rejected and the user falls back to
 * the manual form — an invalid LLM answer must never reach the cost
 * engine. This file is the ONLY place LLM output is trusted, and only
 * after it passes here.
 */
import { MODEL_BY_ID } from "./pricing";
import type { TaskType, QualityRequirement, WorkloadLine } from "./types";

export interface IntakeLine {
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  repeatedPrefixShare: number;
  batchableShare: number;
  /** True when the LLM inferred this value rather than reading it verbatim. */
  inferred?: Record<string, boolean>;
}

export interface IntakeResult {
  ok: boolean;
  lines: IntakeLine[];
  /** Human-readable problems, shown to the user when validation fails. */
  errors: string[];
}

const TASK_TYPES: TaskType[] = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
];
const QUALITIES: QualityRequirement[] = ["frontier", "good-enough", "cheapest"];

const MAX_LINES = 10;
const MAX_REQUESTS_PER_MONTH = 1_000_000_000;
const MAX_TOKENS_PER_REQUEST = 1_000_000;

/**
 * Validate a parsed JSON value as intake output. Never throws — returns
 * { ok: false, errors } on any problem.
 */
export function validateIntakeOutput(value: unknown): IntakeResult {
  const errors: string[] = [];
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, lines: [], errors: ["Intake output must be a JSON object."] };
  }
  const obj = value as Record<string, unknown>;
  if (!Array.isArray(obj.lines)) {
    return { ok: false, lines: [], errors: ["Intake output must contain a 'lines' array."] };
  }
  if (obj.lines.length === 0) {
    return { ok: false, lines: [], errors: ["Intake output contains no workload lines."] };
  }
  if (obj.lines.length > MAX_LINES) {
    errors.push(`Too many workload lines (${obj.lines.length}); maximum is ${MAX_LINES}.`);
  }

  const lines: IntakeLine[] = [];
  obj.lines.slice(0, MAX_LINES).forEach((raw, i) => {
    const prefix = `Line ${i + 1}`;
    if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
      errors.push(`${prefix}: must be an object.`);
      return;
    }
    const l = raw as Record<string, unknown>;
    const lineErrors: string[] = [];

    if (typeof l.label !== "string" || l.label.trim().length === 0) {
      lineErrors.push("label is required");
    }
    if (typeof l.modelId !== "string" || !MODEL_BY_ID[l.modelId]) {
      lineErrors.push(`modelId '${String(l.modelId)}' is not a known model`);
    }
    const num = (key: string, max: number): number | null => {
      const v = l[key];
      if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
        lineErrors.push(`${key} must be a number >= 0`);
        return null;
      }
      if (v > max) lineErrors.push(`${key} exceeds the maximum (${max})`);
      return v;
    };
    const requests = num("requestsPerMonth", MAX_REQUESTS_PER_MONTH);
    const inTok = num("avgInputTokens", MAX_TOKENS_PER_REQUEST);
    const outTok = num("avgOutputTokens", MAX_TOKENS_PER_REQUEST);
    const prefixShare = num("repeatedPrefixShare", 1);
    const batchShare = num("batchableShare", 1);
    if (prefixShare !== null && prefixShare > 1)
      lineErrors.push("repeatedPrefixShare must be between 0 and 1");
    if (batchShare !== null && batchShare > 1)
      lineErrors.push("batchableShare must be between 0 and 1");
    if (
      typeof l.taskType !== "string" ||
      !TASK_TYPES.includes(l.taskType as TaskType)
    ) {
      lineErrors.push(`taskType '${String(l.taskType)}' is not valid`);
    }
    if (
      typeof l.quality !== "string" ||
      !QUALITIES.includes(l.quality as QualityRequirement)
    ) {
      lineErrors.push(`quality '${String(l.quality)}' is not valid`);
    }

    if (lineErrors.length > 0) {
      errors.push(`${prefix}: ${lineErrors.join("; ")}.`);
      return;
    }
    lines.push({
      label: (l.label as string).trim(),
      modelId: l.modelId as string,
      requestsPerMonth: requests as number,
      avgInputTokens: inTok as number,
      avgOutputTokens: outTok as number,
      taskType: l.taskType as TaskType,
      quality: l.quality as QualityRequirement,
      repeatedPrefixShare: prefixShare as number,
      batchableShare: batchShare as number,
      inferred:
        l.inferred && typeof l.inferred === "object"
          ? (l.inferred as Record<string, boolean>)
          : {},
    });
  });

  if (errors.length > 0) return { ok: false, lines: [], errors };
  return { ok: true, lines, errors: [] };
}

/** Convert a validated intake line into a workload line for the engine. */
export function intakeLineToWorkload(line: IntakeLine, id: string): WorkloadLine {
  return {
    id,
    label: line.label,
    modelId: line.modelId,
    requestsPerMonth: Math.round(line.requestsPerMonth),
    avgInputTokens: Math.round(line.avgInputTokens),
    avgOutputTokens: Math.round(line.avgOutputTokens),
    taskType: line.taskType,
    quality: line.quality,
    repeatedPrefixShare: line.repeatedPrefixShare,
    batchableShare: line.batchableShare,
  };
}
