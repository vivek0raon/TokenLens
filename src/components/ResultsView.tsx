"use client";

import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Info,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { PROVIDER_LABELS, TASK_TYPE_LABELS } from "@/lib/models";
import type { OptimizationSummary, WorkloadLine } from "@/lib/types";

function fmtUsd(value: number): string {
  if (value >= 1000) {
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
  return `$${value.toFixed(2)}`;
}

/**
 * Generates a deterministic plain-English executive summary of the report.
 */
function buildPlainEnglishSummary(summary: OptimizationSummary): {
  headline: string;
  actions: string[];
} {
  const lineCount = summary.lines.length;
  const lineWord = lineCount === 1 ? "workload" : "workloads";
  const pctStr = `${summary.savingsPercent.toFixed(0)}%`;

  if (summary.totalMonthlySavings < 50) {
    return {
      headline: `Your ${lineCount} ${lineWord} currently cost ${fmtUsd(summary.currentMonthlySpend)}/month. After checking model downgrades, prompt caching, batch pricing, routing, and Meterline's 20% committed discount, your total potential savings are ${fmtUsd(summary.totalMonthlySavings)}/month (${fmtUsd(summary.totalAnnualSavings)}/year)—meaning your stack is already lean.`,
      actions: [
        "Keep your current model choices—switching won't yield meaningful savings right now.",
        "Subscribe to price-drop alerts below so you're notified if providers cut rates for your stack.",
      ],
    };
  }

  const topLine = [...summary.lines].sort(
    (a, b) => b.totalMonthlySavings - a.totalMonthlySavings
  )[0];

  const actions: string[] = [];
  if (summary.leverTotals.downgrade > 0 && topLine) {
    actions.push(
      `Switch ${topLine.label} from ${topLine.currentModel.name} to ${topLine.recommendedModel.name} to capture ${fmtUsd(summary.leverTotals.downgrade)}/month in model-tier savings.`
    );
  }
  if (summary.leverTotals.caching > 0) {
    actions.push(
      `Enable prompt caching on repeated system/context prefixes to save ${fmtUsd(summary.leverTotals.caching)}/month.`
    );
  }
  if (summary.leverTotals.batch > 0) {
    actions.push(
      `Move deferrable jobs to 24-hour batch APIs to cut another ${fmtUsd(summary.leverTotals.batch)}/month.`
    );
  }
  if (summary.leverTotals.routing > 0) {
    actions.push(
      `Route simpler requests to an economy model via a gateway to save ${fmtUsd(summary.leverTotals.routing)}/month.`
    );
  }
  actions.push(
    `Layer Meterline's flat 20% committed capacity discount on top for an extra ${fmtUsd(summary.leverTotals.committed)}/month.`
  );

  return {
    headline: `You are currently spending ${fmtUsd(summary.currentMonthlySpend)}/month across ${lineCount} ${lineWord}. By applying these changes in order, your bill drops to ${fmtUsd(summary.finalMeterlineMonthlySpend)}/month—saving ${fmtUsd(summary.totalMonthlySavings)}/month (${fmtUsd(summary.totalAnnualSavings)}/year, a ${pctStr} reduction) without sacrificing your quality bar.`,
    actions,
  };
}

/**
 * Segmented tick-bar meter inspired by modern AI spend dashboards.
 */
function SegmentedMeter({
  ratio,
  activeClass = "bg-zinc-900 dark:bg-zinc-100",
  ticks = 28,
}: {
  ratio: number;
  activeClass?: string;
  ticks?: number;
}) {
  const filled = Math.max(
    ratio > 0 ? 1 : 0,
    Math.min(ticks, Math.round(ratio * ticks))
  );
  return (
    <div className="flex items-center gap-[2px]" aria-hidden="true">
      {Array.from({ length: ticks }).map((_, i) => (
        <span
          key={i}
          className={`h-2.5 w-1.5 rounded-[1.5px] transition-all duration-300 ${
            i < filled ? activeClass : "bg-zinc-200 dark:bg-zinc-800"
          }`}
        />
      ))}
    </div>
  );
}

interface ResultsViewProps {
  summary: OptimizationSummary;
  lines: WorkloadLine[];
  isPublicReport?: boolean;
  onSelectPriceDropOnly?: () => void;
}

export function ResultsView({
  summary,
  lines,
  isPublicReport = false,
  onSelectPriceDropOnly,
}: ResultsViewProps) {
  const highSavings = summary.totalMonthlySavings >= 1000;
  const lowSavings = summary.totalMonthlySavings < 50;
  const plainSummary = buildPlainEnglishSummary(summary);

  const levers = [
    {
      key: "downgrade",
      label: "Model Downgrade",
      value: summary.leverTotals.downgrade,
      tickClass: "bg-emerald-600 dark:bg-emerald-500",
    },
    {
      key: "caching",
      label: "Prompt Caching",
      value: summary.leverTotals.caching,
      tickClass: "bg-teal-600 dark:bg-teal-500",
    },
    {
      key: "batch",
      label: "Batch Pricing (24h)",
      value: summary.leverTotals.batch,
      tickClass: "bg-cyan-600 dark:bg-cyan-500",
    },
    {
      key: "routing",
      label: "Complexity Routing",
      value: summary.leverTotals.routing,
      tickClass: "bg-sky-600 dark:bg-sky-500",
    },
    {
      key: "committed",
      label: "Meterline Committed (20%)",
      value: summary.leverTotals.committed,
      tickClass: "bg-zinc-900 dark:bg-zinc-100",
    },
  ];

  const maxLever = Math.max(1, ...levers.map((l) => l.value));

  return (
    <section
      aria-label="Optimization Results"
      className="animate-fade-in-up scroll-mt-20 space-y-6"
      id="results-section"
    >
      {/* Plain-English Summary Card */}
      <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2">
          <FileText
            className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            Report Summary in Plain English
          </h3>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          {plainSummary.headline}
        </p>
        <ul className="mt-3 space-y-1.5 border-t border-zinc-100 pt-3 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          {plainSummary.actions.map((action, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span>{action}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Top Bento Row: 4-Metric Strip + Segmented Lever Card */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Unified 4-KPI Strip + 12-Month Spend Trajectory */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-7">
          <div className="grid grid-cols-2 divide-y divide-zinc-100 dark:divide-zinc-800 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="pb-3 pr-3 sm:pb-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Current / Mo
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-zinc-50">
                {fmtUsd(summary.currentMonthlySpend)}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {lines.length} workload {lines.length === 1 ? "line" : "lines"}
              </p>
            </div>

            <div className="pb-3 pl-3 sm:px-4 sm:pb-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Optimised / Mo
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-zinc-50">
                {fmtUsd(summary.finalMeterlineMonthlySpend)}
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                List: {fmtUsd(summary.optimisedListMonthlySpend)}
              </p>
            </div>

            <div className="pt-3 pr-3 sm:px-4 sm:pt-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Annual Savings
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums dark:text-emerald-400">
                {fmtUsd(summary.totalAnnualSavings)}
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {fmtUsd(summary.totalMonthlySavings)}/mo saved
              </p>
            </div>

            <div className="pt-3 pl-3 sm:pl-4 sm:pt-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Reduction
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-zinc-50">
                {summary.savingsPercent.toFixed(0)}%
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                No double-count
              </p>
            </div>
          </div>

          {/* Animated 12-month bar comparison */}
          <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                12-Month Cumulative Spend
              </span>
              <span className="font-medium text-zinc-600 tabular-nums dark:text-zinc-300">
                {fmtUsd(summary.currentMonthlySpend * 12)} →{" "}
                <strong className="text-emerald-700 dark:text-emerald-400">
                  {fmtUsd(summary.finalMeterlineMonthlySpend * 12)}
                </strong>
              </span>
            </div>
            <div className="mt-3 grid h-16 grid-cols-12 items-end gap-1.5">
              {Array.from({ length: 12 }).map((_, m) => {
                const hPct = Math.round(((m + 1) / 12) * 100);
                const optRatio =
                  summary.currentMonthlySpend > 0
                    ? summary.finalMeterlineMonthlySpend /
                      summary.currentMonthlySpend
                    : 1;
                const optHeight = Math.max(8, Math.round(hPct * optRatio));
                return (
                  <div
                    key={m}
                    className="flex h-full items-end justify-center gap-0.5"
                    title={`Month ${m + 1}`}
                  >
                    <div
                      className="animate-grow-up w-1.5 rounded-t bg-zinc-200 transition-all duration-500 dark:bg-zinc-700"
                      style={{
                        height: `${hPct}%`,
                        animationDelay: `${m * 35}ms`,
                      }}
                    />
                    <div
                      className="animate-grow-up w-1.5 rounded-t bg-emerald-600 transition-all duration-500 dark:bg-emerald-500"
                      style={{
                        height: `${optHeight}%`,
                        animationDelay: `${m * 35 + 80}ms`,
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500">
              <span>M1</span>
              <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-zinc-300 dark:bg-zinc-700" />{" "}
                  Current
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-emerald-600 dark:bg-emerald-500" />{" "}
                  Optimised
                </span>
              </div>
              <span>M12</span>
            </div>
          </div>
        </div>

        {/* Right: Spend / Savings by Lever with Segmented Meters */}
        <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Savings by Lever
            </h3>
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Monthly
            </span>
          </div>

          <div className="mt-4 space-y-3.5">
            {levers.map((lever) => (
              <div key={lever.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {lever.label}
                  </span>
                  <span className="font-semibold text-zinc-950 tabular-nums dark:text-zinc-50">
                    {fmtUsd(lever.value)}
                  </span>
                </div>
                <SegmentedMeter
                  ratio={lever.value / maxLever}
                  activeClass={lever.tickClass}
                  ticks={28}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* High-Savings Meterline CTA OR Honest Low-Savings Banner */}
      {highSavings && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-900 bg-zinc-950 p-6 text-white dark:border-emerald-500/40 dark:bg-zinc-900 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              High-Impact Workload (&gt;$1,000/mo savings)
            </div>
            <h3 className="mt-2 text-lg font-semibold tracking-tight">
              Capture {fmtUsd(summary.totalAnnualSavings)}/yr with Meterline
              Committed Capacity &amp; Routing
            </h3>
            <p className="mt-1 text-sm text-zinc-300">
              Flat 20% committed discount on top of list optimisations plus
              automatic complexity routing via one OpenAI-compatible gateway.
            </p>
          </div>
          {!isPublicReport && (
            <a
              href="#save-report"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              Book Meterline Review
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      {lowSavings && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/80 p-5 dark:border-amber-500/30 dark:bg-amber-950/30 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <div>
              <h3 className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                Your setup is already lean (under $50/mo in savings)
              </h3>
              <p className="mt-1 text-sm text-amber-900 dark:text-amber-300">
                We won&apos;t invent fake savings. Your current models and
                volumes are already close to the efficiency frontier. Want an
                alert when providers drop prices for your stack?
              </p>
            </div>
          </div>
          {!isPublicReport && onSelectPriceDropOnly && (
            <a
              href="#save-report"
              onClick={onSelectPriceDropOnly}
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-zinc-900 dark:text-amber-200 dark:hover:bg-zinc-800"
            >
              Notify me on price drops
            </a>
          )}
        </div>
      )}

      {/* Per-Line Breakdown Ledger + Top-3 Options */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            Workload Ledger &amp; Top-3 Model Alternatives
          </h3>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Downgrade → Cache → Batch → Route → 20% Committed
          </span>
        </div>

        {summary.lines.map((lineRes, index) => {
          const origLine = lines[index];
          const savedRatio =
            lineRes.currentMonthlyCost > 0
              ? lineRes.finalMeterlineMonthlyCost / lineRes.currentMonthlyCost
              : 1;

          return (
            <div
              key={lineRes.lineId}
              className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-2xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 pb-4 dark:border-zinc-800 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {lineRes.label}
                    </h4>
                    {origLine && (
                      <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {TASK_TYPE_LABELS[origLine.taskType]}
                      </span>
                    )}
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {lineRes.currentModel.name} →{" "}
                      {lineRes.recommendedModel.name}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {lineRes.reason}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="space-y-1 text-right">
                    <div className="text-xs font-semibold text-zinc-950 tabular-nums dark:text-zinc-50">
                      {fmtUsd(lineRes.finalMeterlineMonthlyCost)}{" "}
                      <span className="font-normal text-zinc-400 dark:text-zinc-500">
                        of {fmtUsd(lineRes.currentMonthlyCost)}/mo
                      </span>
                    </div>
                    <SegmentedMeter
                      ratio={savedRatio}
                      activeClass="bg-emerald-600 dark:bg-emerald-500"
                      ticks={20}
                    />
                  </div>
                  <div className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 tabular-nums dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                    -{fmtUsd(lineRes.totalMonthlySavings)}/mo
                  </div>
                </div>
              </div>

              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                <strong className="font-medium text-zinc-700 dark:text-zinc-300">
                  Routing:
                </strong>{" "}
                {lineRes.routingReason}
              </p>

              {/* Top 3 Model Options Table */}
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 text-[11px] uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                      <th className="py-2 pr-4 font-medium">Model Option</th>
                      <th className="py-2 pr-4 font-medium">Tier</th>
                      <th className="py-2 pr-4 font-medium">List Cost</th>
                      <th className="py-2 pr-4 font-medium">
                        With Cache &amp; Batch
                      </th>
                      <th className="py-2 font-medium">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {lineRes.topOptions.map((opt) => (
                      <tr
                        key={opt.model.id}
                        className={
                          opt.isRecommended
                            ? "bg-emerald-50/40 dark:bg-emerald-950/25"
                            : ""
                        }
                      >
                        <td className="py-2.5 pr-4 font-medium text-zinc-900 dark:text-zinc-100">
                          <div className="flex items-center gap-1.5">
                            {opt.isRecommended && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            )}
                            <span>{opt.model.name}</span>
                            <span className="font-normal text-zinc-500 dark:text-zinc-400">
                              ({PROVIDER_LABELS[opt.model.provider]})
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            {opt.qualityTier}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-zinc-700 tabular-nums dark:text-zinc-300">
                          {fmtUsd(opt.monthlyCostStandard)}/mo
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-zinc-950 tabular-nums dark:text-zinc-50">
                          {fmtUsd(opt.monthlyCostOptimised)}/mo
                        </td>
                        <td className="py-2.5 text-zinc-600 dark:text-zinc-400">
                          {opt.tradeOff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
