import { createClient } from "@supabase/supabase-js";
import type { OptimizationSummary, WorkloadLine } from "./types";

export interface StoredReportRecord {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
  summary: OptimizationSummary;
  email?: string;
  companyName?: string;
  role?: string;
  spendBand?: string;
  priceDropAlertOnly?: boolean;
}

export interface PublicReport {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
  summary: OptimizationSummary;
}

// Local in-memory fallback when Supabase env vars are absent (local dev / CI)
const memoryReports = new Map<string, StoredReportRecord>();

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function saveLeadAndReport(input: {
  id: string;
  lines: WorkloadLine[];
  summary: OptimizationSummary;
  email: string;
  companyName?: string;
  role?: string;
  spendBand?: string;
  priceDropAlertOnly?: boolean;
}): Promise<{ ok: boolean; storage: "supabase" | "memory"; error?: string }> {
  const record: StoredReportRecord = {
    id: input.id,
    createdAt: new Date().toISOString(),
    lines: input.lines,
    summary: input.summary,
    email: input.email,
    companyName: input.companyName,
    role: input.role,
    spendBand: input.spendBand,
    priceDropAlertOnly: input.priceDropAlertOnly ?? false,
  };

  memoryReports.set(input.id, record);

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { ok: true, storage: "memory" };
  }

  const { error } = await supabase.from("tokenlens_reports").insert({
    id: record.id,
    created_at: record.createdAt,
    email: record.email,
    company_name: record.companyName ?? null,
    role: record.role ?? null,
    spend_band: record.spendBand ?? null,
    price_drop_alert_only: record.priceDropAlertOnly ?? false,
    current_monthly_spend: record.summary.currentMonthlySpend,
    optimised_monthly_spend: record.summary.finalMeterlineMonthlySpend,
    annual_savings: record.summary.totalAnnualSavings,
    workload_lines: record.lines,
    optimization_summary: record.summary,
  });

  if (error) {
    return { ok: false, storage: "supabase", error: error.message };
  }

  return { ok: true, storage: "supabase" };
}

/**
 * Fetches a public report by ID, strictly stripping email, companyName, role, and spendBand.
 */
export async function getPublicReportById(
  id: string
): Promise<PublicReport | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("tokenlens_reports")
      .select("id, created_at, workload_lines, optimization_summary")
      .eq("id", id)
      .single();

    if (!error && data) {
      return {
        id: data.id as string,
        createdAt: data.created_at as string,
        lines: data.workload_lines as WorkloadLine[],
        summary: data.optimization_summary as OptimizationSummary,
      };
    }
  }

  const mem = memoryReports.get(id);
  if (!mem) return null;

  return {
    id: mem.id,
    createdAt: mem.createdAt,
    lines: mem.lines,
    summary: mem.summary,
  };
}
