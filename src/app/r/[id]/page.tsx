import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultsView } from "@/components/ResultsView";
import { ThemeToggle } from "@/components/ThemeToggle";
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
    <div className="min-h-screen bg-zinc-50 text-zinc-950 transition-colors duration-200 dark:bg-zinc-950 dark:text-zinc-50">
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/90 backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-950 text-xs font-bold tracking-tight text-emerald-400 dark:bg-emerald-500 dark:text-zinc-950">
              TL
            </div>
            <span className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              TokenLens by Meterline
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              Run Your Own Workload
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Public Cost Optimization Report · ID {report.id}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              LLM Workload Savings Breakdown
            </h1>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Generated {new Date(report.createdAt).toLocaleDateString("en-US")} ·
            Email &amp; company stripped
          </p>
        </div>

        <ResultsView
          summary={report.summary}
          lines={report.lines}
          isPublicReport
        />

        <div className="rounded-2xl border border-zinc-200/90 bg-white p-6 text-center shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            Want to check your own LLM API bill?
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Takes 30 seconds. No login required.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Optimize My Workload
          </Link>
        </div>
      </main>
    </div>
  );
}
