import { NextResponse } from "next/server";
import { INTAKE_SYSTEM_PROMPT } from "@/lib/intake-prompt";
import { validateAndNormalizeIntake } from "@/lib/intake-schema";
import {
  MAX_INTAKE_INPUT_CHARS,
  canSpendOnLlm,
  checkIpRateLimit,
  getClientIp,
  recordLlmSpend,
} from "@/lib/rate-limit";

// Groq intake models (primary + fallback if a model ID is deprecated)
const GROQ_INTAKE_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.6-27b",
];
// Conservative upper-bound token pricing ($0.59 / 1M input, $0.79 / 1M output) for spend cap tracking
const GROQ_INPUT_PER_1M = 0.59;
const GROQ_OUTPUT_PER_1M = 0.79;
const GROQ_TIMEOUT_MS = 8000;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkIpRateLimit(`intake:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Please wait before trying AI intake again.",
        fallback: true,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  let body: { description?: unknown };
  try {
    body = (await request.json()) as { description?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", fallback: true },
      { status: 400 }
    );
  }

  const description =
    typeof body.description === "string" ? body.description.trim() : "";

  if (!description || description.length < 10) {
    return NextResponse.json(
      {
        error: "Please enter at least 10 characters describing your workload.",
        fallback: true,
      },
      { status: 400 }
    );
  }

  if (description.length > MAX_INTAKE_INPUT_CHARS) {
    return NextResponse.json(
      {
        error: `Input exceeds maximum length of ${MAX_INTAKE_INPUT_CHARS} characters.`,
        fallback: true,
      },
      { status: 400 }
    );
  }

  if (!canSpendOnLlm(0.005)) {
    return NextResponse.json(
      {
        error:
          "Daily AI intake budget cap reached. Please use the manual workload form below.",
        fallback: true,
      },
      { status: 503 }
    );
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI intake is currently offline (missing GROQ_API_KEY). Please enter your workload manually below.",
        fallback: true,
      },
      { status: 503 }
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS);

  try {
    let groqRes: Response | null = null;
    for (const model of GROQ_INTAKE_MODELS) {
      groqRes = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model,
            temperature: 0.1,
            max_tokens: 900,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: INTAKE_SYSTEM_PROMPT },
              { role: "user", content: description },
            ],
          }),
        }
      );

      if (groqRes.status !== 404) {
        break;
      }
    }

    clearTimeout(timer);

    if (!groqRes || !groqRes.ok) {
      return NextResponse.json(
        {
          error: `AI intake provider returned ${groqRes?.status ?? 502}. Falling back to manual form.`,
          fallback: true,
        },
        { status: 502 }
      );
    }

    const data = (await groqRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const promptTokens = data.usage?.prompt_tokens ?? 700;
    const completionTokens = data.usage?.completion_tokens ?? 300;
    const actualCost =
      (promptTokens / 1_000_000) * GROQ_INPUT_PER_1M +
      (completionTokens / 1_000_000) * GROQ_OUTPUT_PER_1M;
    recordLlmSpend(actualCost);

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        {
          error: "AI intake returned an empty response. Please use the manual form.",
          fallback: true,
        },
        { status: 502 }
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(content);
    } catch {
      return NextResponse.json(
        {
          error: "AI intake returned invalid JSON. Please use the manual form.",
          fallback: true,
        },
        { status: 422 }
      );
    }

    const validated = validateAndNormalizeIntake(parsedJson);
    if (!validated.ok) {
      return NextResponse.json(
        {
          error: `AI output failed schema validation (${validated.error}). Please use the manual form.`,
          fallback: true,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      lines: validated.lines,
      usage: { promptTokens, completionTokens, costUsd: actualCost },
    });
  } catch (err) {
    clearTimeout(timer);
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: isTimeout
          ? "AI intake timed out after 8s. Please use the manual form."
          : "AI intake failed unexpectedly. Please use the manual form.",
        fallback: true,
      },
      { status: 504 }
    );
  }
}
