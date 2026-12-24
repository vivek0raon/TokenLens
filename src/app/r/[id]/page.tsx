import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultsView } from "@/components/ResultsView";
import { getPublicReportById } from "@/lib/reports-store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReportById(id);

  if (!report) {
    return { title: "Report Not Found — TokenLens" };
  }

  const annual = Math.round(
    report.summary.totalAnnualSavings
  ).toLocaleString("en-US");
  const title = `Save $${annual}/yr on LLM APIs — TokenLens Report`;
  const description = `Current spend $${report.summary.currentMonthlySpend.toFixed(0)}/mo → Optimised $${report.summary.finalMeterlineMonthlySpend.toFixed(0)}/mo (${report.summary.savingsPercent.toFixed(0)}% reduction).`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      images: [`/r/${id}/opengraph-image`],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/r/${id}/opengraph-image`],
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReportById(id);

  if (!report) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
              TL
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              TokenLens by Meterline
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Run Your Own Workload
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Public Cost Optimization Report · ID {report.id}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              LLM Workload Savings Breakdown
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Generated {new Date(report.createdAt).toLocaleDateString("en-US")} ·
            Email &amp; company stripped
          </p>
        </div>

        <ResultsView
          summary={report.summary}
          lines={report.lines}
          isPublicReport
        />

        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            Want to check your own LLM API bill?
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Takes 30 seconds. No login required.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Optimize My Workload
          </Link>
        </div>
      </main>
    </div>
  );
}
