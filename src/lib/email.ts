/**
 * Transactional email via Resend (Day 4).
 *
 * RESEND_API_KEY is server-only env. Until a Resend account is created
 * and the key set, sendReportEmail returns { status: "not_configured" }
 * and the API/UI say so plainly — the lead and report are still saved
 * and the shareable link is shown, but no email is claimed sent.
 * Default sender is Resend's sandbox onboarding address, which only
 * delivers to the account owner's own inbox until a domain is verified;
 * set RESEND_FROM once a domain is verified.
 */
import { formatUSD } from "./engine";

export type EmailStatus = "sent" | "not_configured" | "failed";

export interface EmailResult {
  status: EmailStatus;
  /** Resend message id when sent. */
  id?: string;
  error?: string;
}

export function buildReportEmail(args: {
  to: string;
  reportUrl: string;
  monthlySavings: number;
  annualSavings: number;
  from?: string;
}) {
  const subject =
    args.monthlySavings >= 50
      ? `Your LLM cost report: ${formatUSD(args.annualSavings)}/year in potential savings`
      : "Your LLM cost report from Meterline";
  const text = [
    "Hi,",
    "",
    "Here is the LLM cost report you asked us to save:",
    args.reportUrl,
    "",
    args.monthlySavings >= 50
      ? `Headline: ${formatUSD(args.monthlySavings)}/month (${formatUSD(args.annualSavings)}/year) in potential savings across model downgrades, prompt caching, batch pricing, routing and Meterline committed capacity.`
      : "Headline: your setup is already efficient — potential savings are under $50/month, and the report says so honestly. We will email you when prices drop for your stack.",
    "",
    "The public report link shows models, volumes and savings only — your email and company are not on it.",
    "",
    "— Meterline Cost Optimizer",
  ].join("\n");
  return {
    from: args.from || "Meterline <onboarding@resend.dev>",
    to: [args.to],
    subject,
    text,
  };
}

export async function sendReportEmail(
  args: Parameters<typeof buildReportEmail>[0],
  deps: { apiKey?: string; fetchFn?: typeof fetch } = {},
): Promise<EmailResult> {
  if (!deps.apiKey) return { status: "not_configured" };
  const fetchFn = deps.fetchFn ?? fetch;
  try {
    const res = await fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${deps.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildReportEmail(args)),
      // Bounded wait (Day 5): a hung email provider must never hang
      // the lead save — the report link is returned either way.
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return { status: "failed", error: `Resend returned ${res.status}` };
    }
    const data = (await res.json()) as { id?: string };
    return { status: "sent", id: data.id };
  } catch {
    return { status: "failed", error: "Resend could not be reached" };
  }
}
