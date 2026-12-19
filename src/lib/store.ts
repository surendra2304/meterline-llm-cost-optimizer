/**
 * Real-backend storage for leads, public reports and the daily LLM
 * spend counter (Day 4).
 *
 * Two adapters, chosen by which server-side env vars are set:
 *
 * 1. Supabase (preferred, per the brief): SUPABASE_URL +
 *    SUPABASE_SERVICE_ROLE_KEY. Plain PostgREST `fetch`, no SDK, so the
 *    server surface stays small and the service-role key never reaches
 *    the client. Tables + RLS are in supabase/schema.sql. When those
 *    two variables are set, this adapter is used automatically.
 * 2. Vercel Blob (private store, BLOB_READ_WRITE_TOKEN): the live
 *    backend on the current deployment. Creating a Supabase project
 *    needs an interactive account sign-in, which was not available to
 *    the build environment on Day 4, so a private Blob store was
 *    provisioned on the existing Vercel project instead of faking a
 *    database. Leads are stored as private blobs (never public URLs);
 *    only the stripped public report is ever rendered.
 *
 * If neither is configured, getStore() returns null and callers fail
 * honestly (the UI keeps the report link client-side) — nothing is
 * silently dropped while claiming it was saved.
 */
import { get, put } from "@vercel/blob";
import type { Report, WorkloadLine } from "./types";

export interface LeadRecord {
  id: string;
  email: string;
  company: string | null;
  role: string | null;
  spendBand: string | null;
  reportId: string;
  monthlySavings: number;
  annualSavings: number;
  createdAt: string;
}

/** Public report: email/company/role are never in here by construction. */
export interface PublicReport {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
  report: Report;
}

export interface DailyUsage {
  day: string;
  calls: number;
  spendUsd: number;
}

export interface Store {
  kind: "supabase" | "vercel-blob";
  saveLead(lead: LeadRecord): Promise<void>;
  saveReport(report: PublicReport): Promise<void>;
  getReport(id: string): Promise<PublicReport | null>;
  getDailyUsage(day: string): Promise<DailyUsage>;
  /** Add one call + its worst-case estimated cost; returns new totals. */
  addDailyUsage(day: string, spendUsd: number): Promise<DailyUsage>;
}

/* ---------------- Supabase (PostgREST) ---------------- */

class SupabaseStore implements Store {
  kind = "supabase" as const;
  constructor(
    private url: string,
    private serviceKey: string,
    private fetchFn: typeof fetch = fetch,
  ) {}

  private async rest(path: string, init: RequestInit): Promise<Response> {
    return this.fetchFn(`${this.url.replace(/\/$/, "")}/rest/v1/${path}`, {
      signal: AbortSignal.timeout(8000),
      ...init,
      headers: {
        apikey: this.serviceKey,
        Authorization: `Bearer ${this.serviceKey}`,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });
  }

  async saveLead(lead: LeadRecord): Promise<void> {
    const res = await this.rest("leads", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        id: lead.id,
        email: lead.email,
        company: lead.company,
        role: lead.role,
        spend_band: lead.spendBand,
        report_id: lead.reportId,
        monthly_savings: lead.monthlySavings,
        annual_savings: lead.annualSavings,
        created_at: lead.createdAt,
      }),
    });
    if (!res.ok) throw new Error(`Supabase leads insert failed (${res.status})`);
  }

  async saveReport(report: PublicReport): Promise<void> {
    const res = await this.rest("reports", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        id: report.id,
        lines: report.lines,
        report: report.report,
        created_at: report.createdAt,
      }),
    });
    if (!res.ok) throw new Error(`Supabase reports insert failed (${res.status})`);
  }

  async getReport(id: string): Promise<PublicReport | null> {
    const res = await this.rest(
      `reports?id=eq.${encodeURIComponent(id)}&select=id,lines,report,created_at`,
      { method: "GET" },
    );
    if (!res.ok) throw new Error(`Supabase reports read failed (${res.status})`);
    const rows = (await res.json()) as {
      id: string;
      lines: WorkloadLine[];
      report: Report;
      created_at: string;
    }[];
    if (!rows.length) return null;
    return {
      id: rows[0].id,
      lines: rows[0].lines,
      report: rows[0].report,
      createdAt: rows[0].created_at,
    };
  }

  async getDailyUsage(day: string): Promise<DailyUsage> {
    const res = await this.rest(
      `daily_usage?day=eq.${encodeURIComponent(day)}&select=day,calls,spend_usd`,
      { method: "GET" },
    );
    if (!res.ok) throw new Error(`Supabase usage read failed (${res.status})`);
    const rows = (await res.json()) as { calls: number; spend_usd: number }[];
    return rows.length
      ? { day, calls: rows[0].calls, spendUsd: Number(rows[0].spend_usd) }
      : { day, calls: 0, spendUsd: 0 };
  }

  async addDailyUsage(day: string, spendUsd: number): Promise<DailyUsage> {
    // Atomic increment via the RPC defined in supabase/schema.sql —
    // a read-modify-write here would race under concurrent intakes.
    const res = await this.rest("rpc/increment_daily_usage", {
      method: "POST",
      body: JSON.stringify({ p_day: day, p_spend: spendUsd }),
    });
    if (!res.ok) throw new Error(`Supabase usage increment failed (${res.status})`);
    const rows = (await res.json()) as { calls: number; spend_usd: number }[];
    return { day, calls: rows[0].calls, spendUsd: Number(rows[0].spend_usd) };
  }
}

/* ---------------- Vercel Blob (private) ---------------- */

class BlobStore implements Store {
  kind = "vercel-blob" as const;

  private async putJson(path: string, value: unknown): Promise<void> {
    await put(path, JSON.stringify(value), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
  }

  private async getJson<T>(path: string): Promise<T | null> {
    const result = await get(path, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const text = await new Response(result.stream).text();
    return JSON.parse(text) as T;
  }

  async saveLead(lead: LeadRecord): Promise<void> {
    await this.putJson(`leads/${lead.id}.json`, lead);
  }

  async saveReport(report: PublicReport): Promise<void> {
    await this.putJson(`reports/${report.id}.json`, report);
  }

  async getReport(id: string): Promise<PublicReport | null> {
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return null;
    return this.getJson<PublicReport>(`reports/${id}.json`);
  }

  async getDailyUsage(day: string): Promise<DailyUsage> {
    const found = await this.getJson<DailyUsage>(`usage/${day}.json`);
    return found ?? { day, calls: 0, spendUsd: 0 };
  }

  async addDailyUsage(day: string, spendUsd: number): Promise<DailyUsage> {
    // Read-modify-write: Blob has no atomic increment. Two concurrent
    // intakes can under-count by at most one call's worst-case estimate
    // (~$0.003); the per-instance in-memory cap in intake.ts and the
    // 1,000-call backstop bound the exposure. Supabase's RPC is atomic.
    const current = await this.getDailyUsage(day);
    const next: DailyUsage = {
      day,
      calls: current.calls + 1,
      spendUsd: current.spendUsd + spendUsd,
    };
    await this.putJson(`usage/${day}.json`, next);
    return next;
  }
}

/** Pick the configured backend, or null if none is configured. */
export function getStore(env: NodeJS.ProcessEnv = process.env): Store | null {
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    return new SupabaseStore(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  }
  if (env.BLOB_READ_WRITE_TOKEN) {
    return new BlobStore();
  }
  return null;
}

export function storeKind(env: NodeJS.ProcessEnv = process.env): string {
  return getStore(env)?.kind ?? "none";
}
