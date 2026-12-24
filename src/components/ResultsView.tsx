"use client";

import { ArrowRight, CheckCircle2, Info, Sparkles, TrendingDown } from "lucide-react";
import { PROVIDER_LABELS, TASK_TYPE_LABELS } from "@/lib/models";
import type { OptimizationSummary, WorkloadLine } from "@/lib/types";

function fmtUsd(value: number): string {
  if (value >= 1000) {
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
  return `$${value.toFixed(2)}`;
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

  const levers = [
    {
      key: "downgrade",
      label: "Model Downgrade",
      value: summary.leverTotals.downgrade,
      color: "bg-emerald-600",
      desc: "Cheaper model meeting your task quality bar",
    },
    {
      key: "caching",
      label: "Prompt Caching",
      value: summary.leverTotals.caching,
      color: "bg-teal-600",
      desc: "90% hit rate on repeated system/context prefix",
    },
    {
      key: "batch",
      label: "Batch Pricing (24h)",
      value: summary.leverTotals.batch,
      color: "bg-cyan-600",
      desc: "Async 50% discount on deferrable traffic",
    },
    {
      key: "routing",
      label: "Complexity Routing",
      value: summary.leverTotals.routing,
      color: "bg-sky-600",
      desc: "Offload easy requests to an economy model",
    },
    {
      key: "committed",
      label: "Meterline Committed (20%)",
      value: summary.leverTotals.committed,
      color: "bg-slate-800",
      desc: "Flat 20% committed capacity discount on list",
    },
  ];

  const maxLever = Math.max(1, ...levers.map((l) => l.value));

  return (
    <section
      aria-label="Optimization Results"
      className="space-y-8"
      id="results-section"
    >
      {/* Headline Numbers */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="text-sm font-medium text-slate-600">
            Current Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {fmtUsd(summary.currentMonthlySpend)}
            <span className="text-base font-normal text-slate-500">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Published list prices across {lines.length} workload{" "}
            {lines.length === 1 ? "line" : "lines"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="text-sm font-medium text-slate-600">
            Optimised Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {fmtUsd(summary.finalMeterlineMonthlySpend)}
            <span className="text-base font-normal text-slate-500">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            List-optimised: {fmtUsd(summary.optimisedListMonthlySpend)}/mo + 20%
            Meterline committed
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 shadow-xs">
          <p className="text-sm font-semibold text-emerald-900">
            Potential Annual Savings
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-700">
            {fmtUsd(summary.totalAnnualSavings)}
            <span className="text-base font-normal text-emerald-700">/yr</span>
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-800">
            {fmtUsd(summary.totalMonthlySavings)}/mo saved (
            {summary.savingsPercent.toFixed(0)}% reduction)
          </p>
        </div>
      </div>

      {/* High-Savings Meterline CTA OR Honest Low-Savings Banner */}
      {highSavings && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-900 bg-slate-900 p-6 text-white sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              High-Impact Workload (&gt;$1,000/mo savings)
            </div>
            <h3 className="mt-2 text-lg font-semibold">
              Capture {fmtUsd(summary.totalAnnualSavings)}/yr with Meterline
              Committed Capacity &amp; Routing
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              Meterline locks in a flat 20% committed discount on top of list
              optimisations and routes easy traffic automatically via one
              OpenAI-compatible gateway.
            </p>
          </div>
          {!isPublicReport && (
            <a
              href="#save-report"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Book Meterline Review
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      {lowSavings && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <h3 className="text-sm font-semibold text-amber-950">
                Your setup is already lean (under $50/mo in savings)
              </h3>
              <p className="mt-1 text-sm text-amber-900">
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
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100"
            >
              Notify me on price drops
            </a>
          )}
        </div>
      )}

      {/* Lever Contribution Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Savings by Optimization Lever (No Double-Counting)
            </h3>
            <p className="text-xs text-slate-600">
              Applied sequentially: Downgrade → Prompt Caching → Batch →
              Complexity Routing → Meterline Committed (20%)
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Monthly USD saved
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {levers.map((lever) => {
            const pct = Math.min(100, (lever.value / maxLever) * 100);
            return (
              <div key={lever.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-slate-900">
                      {lever.label}
                    </span>
                    <span className="ml-2 hidden text-xs text-slate-500 sm:inline">
                      — {lever.desc}
                    </span>
                  </div>
                  <span className="font-semibold text-slate-900">
                    {fmtUsd(lever.value)}/mo
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${lever.color} transition-all duration-300`}
                    style={{ width: `${lever.value > 0 ? Math.max(3, pct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Line Breakdown & Top-3 Options */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-slate-900">
          Per-Workload Breakdown &amp; Top-3 Model Options
        </h3>

        {summary.lines.map((lineRes, index) => {
          const origLine = lines[index];
          return (
            <div
              key={lineRes.lineId}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-semibold text-slate-900">
                      {lineRes.label}
                    </h4>
                    {origLine && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {TASK_TYPE_LABELS[origLine.taskType]}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{lineRes.reason}</p>
                </div>

                <div className="flex items-center gap-3 text-sm">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Current → Optimised</p>
                    <p className="font-semibold text-slate-900">
                      {fmtUsd(lineRes.currentMonthlyCost)} →{" "}
                      <span className="text-emerald-700">
                        {fmtUsd(lineRes.finalMeterlineMonthlyCost)}/mo
                      </span>
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                    Save {fmtUsd(lineRes.totalMonthlySavings)}/mo
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
                <span>
                  Current:{" "}
                  <strong className="text-slate-900">
                    {lineRes.currentModel.name}
                  </strong>{" "}
                  ({PROVIDER_LABELS[lineRes.currentModel.provider]})
                </span>
                <span>
                  Recommended:{" "}
                  <strong className="text-emerald-700">
                    {lineRes.recommendedModel.name}
                  </strong>{" "}
                  ({PROVIDER_LABELS[lineRes.recommendedModel.provider]})
                </span>
                <span>Routing: {lineRes.routingReason}</span>
              </div>

              {/* Top 3 Model Options Table */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                      <th className="py-2 pr-4 font-medium">Model Option</th>
                      <th className="py-2 pr-4 font-medium">Task Tier</th>
                      <th className="py-2 pr-4 font-medium">List Cost</th>
                      <th className="py-2 pr-4 font-medium">
                        With Cache &amp; Batch
                      </th>
                      <th className="py-2 font-medium">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lineRes.topOptions.map((opt) => (
                      <tr
                        key={opt.model.id}
                        className={opt.isRecommended ? "bg-emerald-50/50" : ""}
                      >
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          <div className="flex items-center gap-1.5">
                            {opt.isRecommended && (
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-emerald-600"
                                aria-hidden="true"
                              />
                            )}
                            <span>{opt.model.name}</span>
                            <span className="text-xs font-normal text-slate-500">
                              ({PROVIDER_LABELS[opt.model.provider]})
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                            {opt.qualityTier}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-slate-700">
                          {fmtUsd(opt.monthlyCostStandard)}/mo
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-slate-900">
                          {fmtUsd(opt.monthlyCostOptimised)}/mo
                        </td>
                        <td className="py-2.5 text-xs text-slate-600">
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
