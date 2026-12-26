import { ImageResponse } from "next/og";
import { getPublicReportById } from "@/lib/reports-store";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReportById(id);

  const annual = report
    ? `$${Math.round(report.summary.totalAnnualSavings).toLocaleString("en-US")}/yr`
    : "$0/yr";
  const current = report
    ? `$${Math.round(report.summary.currentMonthlySpend).toLocaleString("en-US")}/mo`
    : "—";
  const optimised = report
    ? `$${Math.round(report.summary.finalMeterlineMonthlySpend).toLocaleString("en-US")}/mo`
    : "—";
  const pct = report ? `${report.summary.savingsPercent.toFixed(0)}%` : "0%";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#ffffff",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "10px",
              backgroundColor: "#10b981",
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "22px",
              fontWeight: 800,
            }}
          >
            TL
          </div>
          <div style={{ fontSize: "28px", fontWeight: 700 }}>
            TokenLens by Meterline
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div
            style={{
              fontSize: "24px",
              color: "#94a3b8",
              textTransform: "uppercase",
              letterSpacing: "2px",
            }}
          >
            Verified Annual LLM Savings
          </div>
          <div
            style={{
              fontSize: "88px",
              fontWeight: 800,
              color: "#34d399",
              lineHeight: 1.05,
            }}
          >
            {annual}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "28px",
              color: "#cbd5e1",
              marginTop: "8px",
            }}
          >
            {`${current} current → ${optimised} optimised (${pct} reduction)`}
          </div>
        </div>

        <div style={{ fontSize: "20px", color: "#64748b" }}>
          Model Downgrade · Prompt Caching · Batch API · Routing · 20% Committed
        </div>
      </div>
    ),
    size
  );
}
