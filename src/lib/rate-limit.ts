/**
 * In-memory per-IP rate limiter and hard daily LLM spend cap (<$5/day).
 * In a multi-instance deployment, swap the Map backing store for Upstash Redis / Vercel KV.
 */

interface RateBucket {
  count: number;
  resetAt: number;
}

const ipBuckets = new Map<string, RateBucket>();

interface DailySpendState {
  dateKey: string;
  spentUsd: number;
  requestCount: number;
}

let dailySpend: DailySpendState = {
  dateKey: new Date().toISOString().slice(0, 10),
  spentUsd: 0,
  requestCount: 0,
};

export const MAX_INTAKE_INPUT_CHARS = 1500;
export const HARD_DAILY_LLM_CAP_USD = Math.min(
  4.99,
  Number(process.env.DAILY_LLM_SPEND_CAP_USD ?? "4.50") || 4.5
);

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "127.0.0.1";
}

export function checkIpRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const bucket = ipBuckets.get(key);

  if (!bucket || now >= bucket.resetAt) {
    ipBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: maxRequests - 1,
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  if (bucket.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.count),
    retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}

function rollDayIfNeeded(): void {
  const today = new Date().toISOString().slice(0, 10);
  if (dailySpend.dateKey !== today) {
    dailySpend = { dateKey: today, spentUsd: 0, requestCount: 0 };
  }
}

export function canSpendOnLlm(estimatedMaxCostUsd = 0.005): boolean {
  rollDayIfNeeded();
  return dailySpend.spentUsd + estimatedMaxCostUsd <= HARD_DAILY_LLM_CAP_USD;
}

export function recordLlmSpend(actualCostUsd: number): void {
  rollDayIfNeeded();
  dailySpend.spentUsd += Math.max(0, actualCostUsd);
  dailySpend.requestCount += 1;
}

export function getDailyLlmStatus(): DailySpendState & { capUsd: number } {
  rollDayIfNeeded();
  return { ...dailySpend, capUsd: HARD_DAILY_LLM_CAP_USD };
}
