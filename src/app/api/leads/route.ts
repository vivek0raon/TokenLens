import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { optimizeWorkload } from "@/lib/cost-engine";
import {
  ProviderIdSchema,
  QualityRequirementSchema,
  TaskTypeSchema,
} from "@/lib/intake-schema";
import { checkIpRateLimit, getClientIp } from "@/lib/rate-limit";
import { saveLeadAndReport } from "@/lib/reports-store";
import type { WorkloadLine } from "@/lib/types";

const LeadRequestSchema = z.object({
  email: z.string().email("Please enter a valid email address.").max(160),
  companyName: z.string().max(120).optional(),
  role: z.string().max(80).optional(),
  spendBand: z.string().max(60).optional(),
  priceDropAlertOnly: z.boolean().optional(),
  lines: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        label: z.string().min(1).max(120),
        provider: ProviderIdSchema,
        modelId: z.string().min(1).max(80),
        requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
        avgInputTokens: z.number().int().min(1).max(2_000_000),
        avgOutputTokens: z.number().int().min(1).max(500_000),
        taskType: TaskTypeSchema,
        qualityRequirement: QualityRequirementSchema,
        repeatedPrefixPct: z.number().min(0).max(100),
        batchablePct: z.number().min(0).max(100),
      })
    )
    .min(1)
    .max(15),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkIpRateLimit(`leads:${ip}`, 5, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a minute and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = LeadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid submission." },
      { status: 400 }
    );
  }

  const { email, companyName, role, spendBand, priceDropAlertOnly, lines } =
    parsed.data;

  // Deterministic server-side recomputation (never trust client-computed savings)
  const summary = optimizeWorkload(lines as WorkloadLine[]);
  const reportId = randomUUID().replace(/-/g, "").slice(0, 12);

  const saved = await saveLeadAndReport({
    id: reportId,
    lines: lines as WorkloadLine[],
    summary,
    email,
    companyName: companyName?.trim() || undefined,
    role: role?.trim() || undefined,
    spendBand: spendBand?.trim() || undefined,
    priceDropAlertOnly,
  });

  if (!saved.ok) {
    return NextResponse.json(
      { error: `Failed to store report: ${saved.error}` },
      { status: 500 }
    );
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  const reportUrl = `${appUrl}/r/${reportId}`;

  let emailSent = false;
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const resend = new Resend(resendKey);
      const fromEmail =
        process.env.RESEND_FROM_EMAIL || "TokenLens <onboarding@resend.dev>";
      const annualSavingsStr = Math.round(
        summary.totalAnnualSavings
      ).toLocaleString("en-US");

      await resend.emails.send({
        from: fromEmail,
        to: email,
        subject: priceDropAlertOnly
          ? `Your TokenLens Stack & Price-Drop Alert`
          : `Your TokenLens LLM Cost Report: Save $${annualSavingsStr}/year`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
            <h2 style="margin-bottom: 8px;">Your TokenLens Cost Optimization Report</h2>
            <p style="color: #475569; margin-top: 0;">Current spend: <strong>$${summary.currentMonthlySpend.toFixed(2)}/mo</strong> → Optimised with Meterline: <strong>$${summary.finalMeterlineMonthlySpend.toFixed(2)}/mo</strong></p>
            <p style="font-size: 18px; font-weight: 700; color: #059669;">Potential Annual Savings: $${annualSavingsStr}/yr</p>
            <p style="margin: 24px 0;">
              <a href="${reportUrl}" style="background: #0f172a; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: 600;">View Shareable Report</a>
            </p>
            <p style="font-size: 12px; color: #64748b;">Note: Your email and company name are stripped from the public report URL so you can share it safely with your team.</p>
          </div>
        `,
      });
      emailSent = true;
    } catch {
      // Non-fatal: report is still saved and shareable URL is returned
      emailSent = false;
    }
  }

  return NextResponse.json({
    id: reportId,
    reportUrl: `/r/${reportId}`,
    storage: saved.storage,
    emailSent,
  });
}
