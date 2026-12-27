"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { optimizeWorkload } from "@/lib/cost-engine";
import {
  MODELS,
  PROVIDER_LABELS,
  TASK_TYPE_LABELS,
  getModelsByProvider,
} from "@/lib/models";
import type {
  OptimizationSummary,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";
import { ResultsView } from "./ResultsView";
import { ThemeToggle } from "./ThemeToggle";

const STORAGE_KEY = "tokenlens_workload_v1";

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: "default-1",
    label: "Customer Support Bot",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 40_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 65,
    batchablePct: 0,
  },
  {
    id: "default-2",
    label: "Nightly Ticket Tagger",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 200_000,
    avgInputTokens: 600,
    avgOutputTokens: 40,
    taskType: "classification_extraction",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPct: 20,
    batchablePct: 100,
  },
];

const EXAMPLE_PROMPTS = [
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  "Coding assistant on Claude Opus with 15k requests/mo (~3k input, 800 output tokens) plus a RAG search pipeline on Gemini 2.5 Pro doing 120k queries/mo.",
];

const FAQ_ITEMS = [
  {
    q: "Is my data stored?",
    a: "Your workload form stays in your browser's localStorage. We only store a report in Supabase if you explicitly submit your email to generate a shareable link—and public /r/[id] URLs strip your email and company name.",
  },
  {
    q: "How accurate is this?",
    a: "All cost math is 100% deterministic using published per-token list prices (verified 2026-12-25), real cache-hit and batch multipliers, and sequential non-overlapping levers verified in our automated test suite.",
  },
  {
    q: "Where is AI used in TokenLens?",
    a: "Only in the optional plain-English parser (Groq) to turn prose into form fields. Every inferred field is marked with an 'AI inferred' badge for your review, and you can use the manual form with AI completely off.",
  },
  {
    q: "Why doesn't TokenLens stack caching savings on my old model?",
    a: "Because caching savings on a model you just replaced aren't real savings. We apply model downgrades first, then calculate caching, batching, routing, and Meterline's 20% committed discount on the remaining spend.",
  },
  {
    q: "What if my setup is already optimized?",
    a: "If your savings are under $50/month, TokenLens tells you honestly instead of inventing savings, and lets you opt into price-drop alerts for your current stack.",
  },
];

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
      AI inferred
    </span>
  );
}

export function OptimizerClient() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);

  // Plain-English intake state
  const [intakeText, setIntakeText] = useState("");
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [intakeNotice, setIntakeNotice] = useState<string | null>(null);

  // Results state (explicitly triggered after review/edit)
  const [summary, setSummary] = useState<OptimizationSummary | null>(null);

  // Lead capture state
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("$1k–$10k/mo");
  const [priceDropOnly, setPriceDropOnly] = useState(false);
  const [leadLoading, setLeadLoading] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [savedReportUrl, setSavedReportUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // FAQ accordion & Demo video facade state
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showDemoPlayer, setShowDemoPlayer] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkloadLine[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLines(parsed);
        }
      }
    } catch {
      // Ignore corrupt localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore quota errors
    }
  }, [lines, hydrated]);

  async function handlePlainEnglishExtract(e: React.FormEvent) {
    e.preventDefault();
    setIntakeError(null);
    setIntakeNotice(null);
    setIntakeLoading(true);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: intakeText }),
      });

      const data = (await res.json()) as {
        lines?: WorkloadLine[];
        error?: string;
      };

      if (!res.ok || !data.lines) {
        setIntakeError(
          data.error ||
            "AI intake could not parse your text. Edit the manual workload form below."
        );
        return;
      }

      setLines(data.lines);
      setSummary(null);
      setSavedReportUrl(null);
      setIntakeNotice(
        "Fields extracted below. Please review any 'AI inferred' values, then click Calculate Savings."
      );
    } catch {
      setIntakeError(
        "Network error reaching AI intake. Falling back to the manual form below."
      );
    } finally {
      setIntakeLoading(false);
    }
  }

  function updateLine(index: number, patch: Partial<WorkloadLine>) {
    setLines((prev) =>
      prev.map((line, i) => {
        if (i !== index) return line;
        const next = { ...line, ...patch };
        if (patch.provider && patch.provider !== line.provider) {
          const providerModels = getModelsByProvider(patch.provider);
          next.modelId = providerModels[0]?.id ?? MODELS[0].id;
        }
        return next;
      })
    );
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        label: `Workload ${prev.length + 1}`,
        provider: "openai",
        modelId: "gpt-4o",
        requestsPerMonth: 25_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 250,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 40,
        batchablePct: 0,
      },
    ]);
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  function handleCalculate() {
    const result = optimizeWorkload(lines);
    setSummary(result);
    setSavedReportUrl(null);
    setLeadError(null);
    setTimeout(() => {
      document
        .getElementById("results-section")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }

  async function handleSaveReport(e: React.FormEvent) {
    e.preventDefault();
    setLeadError(null);
    setLeadLoading(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName: companyName || undefined,
          role: role || undefined,
          spendBand: spendBand || undefined,
          priceDropAlertOnly: priceDropOnly,
          lines,
        }),
      });
      const data = (await res.json()) as {
        reportUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.reportUrl) {
        setLeadError(data.error || "Could not save report.");
        return;
      }
      setSavedReportUrl(data.reportUrl);
    } catch {
      setLeadError("Network error saving report. Please try again.");
    } finally {
      setLeadLoading(false);
    }
  }

  function handleCopyLink() {
    if (!savedReportUrl) return;
    const full = `${window.location.origin}${savedReportUrl}`;
    navigator.clipboard.writeText(full);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 transition-colors duration-200 dark:bg-zinc-950 dark:text-zinc-50">
      {/* Top Nav */}
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/90 backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-950 text-xs font-bold tracking-tight text-emerald-400 dark:bg-emerald-500 dark:text-zinc-950">
              TL
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                TokenLens
              </span>
              <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                by Meterline
              </span>
            </div>
          </div>
          <nav className="flex items-center gap-4 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <a
              href="#workloads"
              className="hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              Workloads
            </a>
            {summary && (
              <a
                href="#results-section"
                className="hover:text-zinc-950 dark:hover:text-zinc-50"
              >
                Results
              </a>
            )}
            <a
              href="#demo-video"
              className="hidden hover:text-zinc-950 dark:hover:text-zinc-50 sm:inline"
            >
              Demo
            </a>
            <a
              href="#faq"
              className="hover:text-zinc-950 dark:hover:text-zinc-50"
            >
              FAQ
            </a>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero */}
        <section className="animate-fade-in-up flex flex-col justify-between gap-4 border-b border-zinc-200/80 pb-6 dark:border-zinc-800 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              18 models · 6 providers · 100% deterministic math
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-3xl">
              Stop paying frontier prices for every LLM call.
            </h1>
            <p className="max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
              Describe your workload in plain English or edit the ledger below.
              Get an instant breakdown of model downgrades, prompt caching,
              batch pricing, and routing savings—no login required.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            Pricing verified 2026-12-25
          </div>
        </section>

        {/* Feature 2: Plain-English Intake */}
        <section
          aria-label="Plain-English AI Intake"
          className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-center gap-2">
            <Wand2
              className="h-4 w-4 text-zinc-800 dark:text-zinc-200"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Option A: Describe your workload in plain English
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Our AI parser extracts structured fields for you to review and edit
            before any cost math runs.
          </p>

          <form onSubmit={handlePlainEnglishExtract} className="mt-3.5 space-y-3">
            <label htmlFor="intake-textarea" className="sr-only">
              Describe your LLM workload
            </label>
            <textarea
              id="intake-textarea"
              rows={3}
              maxLength={1500}
              value={intakeText}
              onChange={(e) => setIntakeText(e.target.value)}
              placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-emerald-500 dark:focus:bg-zinc-950"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setIntakeText(ex)}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  >
                    Try example {i + 1}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
                  {intakeText.length}/1500
                </span>
                <button
                  type="submit"
                  disabled={intakeLoading || intakeText.trim().length < 10}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                >
                  {intakeLoading ? "Extracting..." : "Parse Workload"}
                </button>
              </div>
            </div>
          </form>

          {intakeError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>{intakeError}</span>
            </div>
          )}

          {intakeNotice && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <Check
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>{intakeNotice}</span>
            </div>
          )}
        </section>

        {/* Feature 1: Multi-line Workload Editor */}
        <section
          id="workloads"
          aria-label="Workload Configuration"
          className="scroll-mt-20 space-y-4 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                Workload Lines ({lines.length})
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Review or edit each workload line below. Saved automatically in
                your browser.
              </p>
            </div>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Workload Line
            </button>
          </div>

          <div className="space-y-4">
            {lines.map((line, idx) => {
              const inferred = new Set(line.inferredFields ?? []);
              const providerModels = getModelsByProvider(line.provider);

              return (
                <div
                  key={line.id}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label={`Workload ${idx + 1} name`}
                      value={line.label}
                      onChange={(e) =>
                        updateLine(idx, { label: e.target.value })
                      }
                      className="w-full max-w-xs rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-sm font-semibold text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        aria-label={`Remove ${line.label}`}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label
                        htmlFor={`provider-${idx}`}
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Provider
                        <InferredBadge show={inferred.has("provider")} />
                      </label>
                      <select
                        id={`provider-${idx}`}
                        value={line.provider}
                        onChange={(e) =>
                          updateLine(idx, {
                            provider: e.target.value as ProviderId,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                      >
                        {(Object.keys(PROVIDER_LABELS) as ProviderId[]).map(
                          (pid) => (
                            <option key={pid} value={pid}>
                              {PROVIDER_LABELS[pid]}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`model-${idx}`}
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Current Model
                        <InferredBadge show={inferred.has("modelId")} />
                      </label>
                      <select
                        id={`model-${idx}`}
                        value={line.modelId}
                        onChange={(e) =>
                          updateLine(idx, { modelId: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                      >
                        {providerModels.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} (${m.inputPer1M}/${m.outputPer1M})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`task-${idx}`}
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Task Type
                        <InferredBadge show={inferred.has("taskType")} />
                      </label>
                      <select
                        id={`task-${idx}`}
                        value={line.taskType}
                        onChange={(e) =>
                          updateLine(idx, {
                            taskType: e.target.value as TaskType,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                      >
                        {(Object.keys(TASK_TYPE_LABELS) as TaskType[]).map(
                          (t) => (
                            <option key={t} value={t}>
                              {TASK_TYPE_LABELS[t]}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`quality-${idx}`}
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Quality Requirement
                        <InferredBadge
                          show={inferred.has("qualityRequirement")}
                        />
                      </label>
                      <select
                        id={`quality-${idx}`}
                        value={line.qualityRequirement}
                        onChange={(e) =>
                          updateLine(idx, {
                            qualityRequirement: e.target
                              .value as QualityRequirement,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                      >
                        <option value="must_stay_frontier">
                          Must stay frontier
                        </option>
                        <option value="good_enough">Good enough is fine</option>
                        <option value="cheapest_that_works">
                          Cheapest that works
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`req-${idx}`}
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Requests / Month
                        <InferredBadge
                          show={inferred.has("requestsPerMonth")}
                        />
                      </label>
                      <input
                        id={`req-${idx}`}
                        type="number"
                        min={1}
                        value={line.requestsPerMonth}
                        onChange={(e) =>
                          updateLine(idx, {
                            requestsPerMonth: Math.max(
                              1,
                              Number(e.target.value) || 1
                            ),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`in-${idx}`}
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Avg Input Tokens
                        <InferredBadge show={inferred.has("avgInputTokens")} />
                      </label>
                      <input
                        id={`in-${idx}`}
                        type="number"
                        min={1}
                        value={line.avgInputTokens}
                        onChange={(e) =>
                          updateLine(idx, {
                            avgInputTokens: Math.max(
                              1,
                              Number(e.target.value) || 1
                            ),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`out-${idx}`}
                        className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        Avg Output Tokens
                        <InferredBadge show={inferred.has("avgOutputTokens")} />
                      </label>
                      <input
                        id={`out-${idx}`}
                        type="number"
                        min={1}
                        value={line.avgOutputTokens}
                        onChange={(e) =>
                          updateLine(idx, {
                            avgOutputTokens: Math.max(
                              1,
                              Number(e.target.value) || 1
                            ),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor={`prefix-${idx}`}
                          className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                          Prefix %
                          <InferredBadge
                            show={inferred.has("repeatedPrefixPct")}
                          />
                        </label>
                        <input
                          id={`prefix-${idx}`}
                          type="number"
                          min={0}
                          max={100}
                          value={line.repeatedPrefixPct}
                          onChange={(e) =>
                            updateLine(idx, {
                              repeatedPrefixPct: Math.min(
                                100,
                                Math.max(0, Number(e.target.value) || 0)
                              ),
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`batch-${idx}`}
                          className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                          Batch %
                          <InferredBadge show={inferred.has("batchablePct")} />
                        </label>
                        <input
                          id={`batch-${idx}`}
                          type="number"
                          min={0}
                          max={100}
                          value={line.batchablePct}
                          onChange={(e) =>
                            updateLine(idx, {
                              batchablePct: Math.min(
                                100,
                                Math.max(0, Number(e.target.value) || 0)
                              ),
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleCalculate}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.99]"
            >
              Calculate Savings
            </button>
          </div>
        </section>

        {/* Feature 4: Results */}
        {summary && (
          <>
            <ResultsView
              summary={summary}
              lines={lines}
              onSelectPriceDropOnly={() => setPriceDropOnly(true)}
            />

            {/* Feature 5 & 6: Lead Capture + Shareable Report URL */}
            <section
              id="save-report"
              aria-label="Save and Share Report"
              className="scroll-mt-20 rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <h3 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                {priceDropOnly
                  ? "Get notified when model prices drop for your stack"
                  : "Save & Share This Report"}
              </h3>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                We&apos;ll email you a permanent link and generate a clean
                public URL (your email and company name are stripped from the
                public page).
              </p>

              {savedReportUrl ? (
                <div className="mt-4 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/40">
                  <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-200">
                    Report saved! Share your public link:
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 ring-1 ring-emerald-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-emerald-500/30">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}${savedReportUrl}`
                        : savedReportUrl}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {copied ? "Copied" : "Copy Link"}
                    </button>
                    <a
                      href={savedReportUrl}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                    >
                      Open Report
                      <ExternalLink
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSaveReport}
                  className="mt-4 grid gap-4 sm:grid-cols-2"
                >
                  <div>
                    <label
                      htmlFor="lead-email"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Work Email *
                    </label>
                    <input
                      id="lead-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lead-company"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Company Name (optional, stripped from public URL)
                    </label>
                    <input
                      id="lead-company"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Acme Labs"
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lead-role"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Role (optional)
                    </label>
                    <input
                      id="lead-role"
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="CTO / Staff Engineer"
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lead-spend"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Monthly LLM Spend Band (optional)
                    </label>
                    <select
                      id="lead-spend"
                      value={spendBand}
                      onChange={(e) => setSpendBand(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
                    >
                      <option value="<$500/mo">&lt;$500/mo</option>
                      <option value="$500–$1k/mo">$500–$1k/mo</option>
                      <option value="$1k–$10k/mo">$1k–$10k/mo</option>
                      <option value="$10k–$50k/mo">$10k–$50k/mo</option>
                      <option value="$50k+/mo">$50k+/mo</option>
                    </select>
                  </div>

                  {leadError && (
                    <p
                      role="alert"
                      className="text-sm font-medium text-rose-700 dark:text-rose-400 sm:col-span-2"
                    >
                      {leadError}
                    </p>
                  )}

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={leadLoading}
                      className="rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                    >
                      {leadLoading
                        ? "Generating Shareable Report..."
                        : "Email & Create Shareable Link"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </>
        )}

        {/* Demo Video Section (before FAQ) */}
        <section
          id="demo-video"
          aria-label="Product Walkthrough Demo"
          className="scroll-mt-20 rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PlayCircle
                className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                  90-Second Product Walkthrough
                </h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Watch plain-English intake, deterministic lever math, and
                  shareable report generation end-to-end.
                </p>
              </div>
            </div>
            <a
              href="https://www.youtube.com/watch?v=rSEUy0QNmqs"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              Watch on YouTube
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          <div className="mt-4 aspect-video w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 dark:border-zinc-800">
            {showDemoPlayer ? (
              <iframe
                className="h-full w-full"
                src="https://www.youtube.com/embed/rSEUy0QNmqs?autoplay=1"
                title="TokenLens by Meterline — Product Demo"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                onClick={() => setShowDemoPlayer(true)}
                aria-label="Play 90-second TokenLens demo video"
                className="group relative flex h-full w-full items-center justify-center overflow-hidden bg-zinc-950"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://img.youtube.com/vi/rSEUy0QNmqs/maxresdefault.jpg"
                  alt="TokenLens 90-second walkthrough thumbnail"
                  className="h-full w-full object-cover opacity-85 transition duration-300 group-hover:scale-[1.01] group-hover:opacity-100"
                  loading="lazy"
                />
                <span className="absolute inline-flex items-center gap-2 rounded-full bg-zinc-950/90 px-5 py-3 text-sm font-semibold text-white shadow-lg ring-1 ring-white/20 transition group-hover:bg-emerald-600">
                  <PlayCircle className="h-5 w-5" aria-hidden="true" />
                  Play Demo Video
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Social Proof (Mocked) + Interactive Accordion FAQ */}
        <section className="grid gap-6 border-t border-zinc-200 pt-8 dark:border-zinc-800 md:grid-cols-12">
          <div className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 md:col-span-5">
            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
              Mocked Social Proof (Sample Testimonial)
            </span>
            <blockquote className="mt-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              &ldquo;We were sending 300k classification calls a month to GPT-4o
              just because we set it up at launch. TokenLens showed us $3,400/mo
              in immediate savings without touching our core chat quality.&rdquo;
            </blockquote>
            <p className="mt-3 text-xs font-semibold text-zinc-950 dark:text-zinc-100">
              — Engineering Lead, Series A B2B SaaS (mocked example)
            </p>
          </div>

          <div id="faq" className="scroll-mt-20 space-y-3 md:col-span-7">
            <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200/90 bg-white shadow-2xs dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold text-zinc-950 transition hover:bg-zinc-50/80 dark:text-zinc-100 dark:hover:bg-zinc-800/50"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 dark:text-zinc-400 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <div
                      className={`grid transition-all duration-200 ease-out ${
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="px-5 pb-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
