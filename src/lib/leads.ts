/**
 * Lead capture (Day 4): validate -> recompute the report server-side
 * (client totals are never trusted) -> store lead (private) + public
 * report (email/company stripped by construction) -> send the report
 * link by transactional email when Resend is configured.
 */
import { computeReport } from "./engine";
import { validateIntakeOutput } from "./schema";
import type { EmailResult } from "./email";
import type { LeadRecord, PublicReport, Store } from "./store";
import type { WorkloadLine } from "./types";

export const LEAD_RATE_LIMIT_PER_HOUR = 5;
export const SPEND_BANDS = [
  "under-100",
  "100-1000",
  "1000-10000",
  "10000-plus",
  "not-sure",
] as const;

export interface LeadInput {
  email: string;
  company: string | null;
  role: string | null;
  spendBand: string | null;
  lines: WorkloadLine[];
}

export type LeadValidation =
  | { ok: true; value: LeadInput }
  | { ok: false; errors: string[] };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function optionalText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed.length ? trimmed : null;
}

/** Validate an untrusted lead payload. Never throws. */
export function validateLeadInput(body: unknown): LeadValidation {
  const errors: string[] = [];
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, errors: ["Request body must be a JSON object."] };
  }
  const b = body as Record<string, unknown>;

  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 254) {
    errors.push("A valid email address is required.");
  }

  const spendBand = optionalText(b.spendBand, 32);
  if (spendBand && !(SPEND_BANDS as readonly string[]).includes(spendBand)) {
    errors.push("Monthly spend band is not a recognised value.");
  }

  // Reuse the intake schema validator for workload lines: same shape,
  // same limits (known model ids, bounded numbers, max 10 lines).
  const linesResult = validateIntakeOutput({ lines: b.lines });
  if (!linesResult.ok) errors.push(...linesResult.errors);

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      email,
      company: optionalText(b.company, 120),
      role: optionalText(b.role, 80),
      spendBand,
      lines: linesResult.lines.map((l, i) => ({
        id: `line-${i + 1}`,
        label: l.label,
        modelId: l.modelId,
        requestsPerMonth: l.requestsPerMonth,
        avgInputTokens: l.avgInputTokens,
        avgOutputTokens: l.avgOutputTokens,
        taskType: l.taskType,
        quality: l.quality,
        repeatedPrefixShare: l.repeatedPrefixShare,
        batchableShare: l.batchableShare,
      })),
    },
  };
}

export function newId(): string {
  // 12 chars from crypto randomness; unguessable enough for a public
  // report link that contains no personal data.
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64url");
}

export interface LeadDeps {
  store: Store | null;
  /** Origin used to build the absolute report URL, e.g. https://… */
  origin: string;
  sendEmail: (args: {
    to: string;
    reportUrl: string;
    monthlySavings: number;
    annualSavings: number;
  }) => Promise<EmailResult>;
  now?: () => Date;
  idFn?: () => string;
}

export interface LeadResponse {
  status: number;
  body:
    | {
        ok: true;
        reportId: string;
        reportUrl: string;
        emailStatus: EmailResult["status"];
        monthlySavings: number;
        annualSavings: number;
      }
    | { ok: false; error: string };
}

export async function handleLead(
  body: unknown,
  deps: LeadDeps,
): Promise<LeadResponse> {
  const validated = validateLeadInput(body);
  if (!validated.ok) {
    return { status: 400, body: { ok: false, error: validated.errors.join(" ") } };
  }
  if (!deps.store) {
    return {
      status: 503,
      body: {
        ok: false,
        error:
          "Report storage is not configured on this deployment yet, so we cannot save your report. Your results above are still yours to screenshot.",
      },
    };
  }

  const { email, company, role, spendBand, lines } = validated.value;
  const report = computeReport(lines);
  const now = (deps.now ?? (() => new Date()))();
  const reportId = (deps.idFn ?? newId)();
  const publicReport: PublicReport = {
    id: reportId,
    createdAt: now.toISOString(),
    lines,
    report,
  };
  const lead: LeadRecord = {
    id: (deps.idFn ?? newId)(),
    email,
    company,
    role,
    spendBand,
    reportId,
    monthlySavings: report.monthlySavings,
    annualSavings: report.annualSavings,
    createdAt: now.toISOString(),
  };

  try {
    await deps.store.saveReport(publicReport);
    await deps.store.saveLead(lead);
  } catch {
    return {
      status: 502,
      body: {
        ok: false,
        error: "We could not save your report just now. Please try again in a minute.",
      },
    };
  }

  const reportUrl = `${deps.origin.replace(/\/$/, "")}/report/${reportId}`;
  const emailResult = await deps.sendEmail({
    to: email,
    reportUrl,
    monthlySavings: report.monthlySavings,
    annualSavings: report.annualSavings,
  });

  return {
    status: 201,
    body: {
      ok: true,
      reportId,
      reportUrl,
      emailStatus: emailResult.status,
      monthlySavings: report.monthlySavings,
      annualSavings: report.annualSavings,
    },
  };
}
