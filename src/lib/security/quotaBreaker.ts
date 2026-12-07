const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CONSECUTIVE_FAILURES = 5;
const COOLDOWN_MS = 60 * 1000; // 1 minute upstream cooldown

let dayWindowStart = Date.now();
let dailyCloudCalls = 0;
let consecutiveFailures = 0;
let breakerOpenUntil = 0;

function getDailyCap(): number {
  const n = Number(process.env.DAILY_CLOUD_CALL_CAP ?? 500);
  return Number.isFinite(n) && n > 0 ? n : 500;
}

function rollDayIfNeeded(nowMs: number): void {
  if (nowMs - dayWindowStart >= DAY_MS) {
    dayWindowStart = nowMs;
    dailyCloudCalls = 0;
  }
}

export function checkCloudQuota(nowMs = Date.now()): {
  allowed: boolean;
  reason?: "DAILY_QUOTA_REACHED" | "PROVIDER_UNAVAILABLE";
} {
  rollDayIfNeeded(nowMs);
  if (dailyCloudCalls >= getDailyCap()) {
    return { allowed: false, reason: "DAILY_QUOTA_REACHED" };
  }
  if (nowMs < breakerOpenUntil) {
    return { allowed: false, reason: "PROVIDER_UNAVAILABLE" };
  }
  return { allowed: true };
}

export function recordCloudCall(nowMs = Date.now()): void {
  rollDayIfNeeded(nowMs);
  dailyCloudCalls += 1;
}

export function recordUpstreamSuccess(): void {
  consecutiveFailures = 0;
  breakerOpenUntil = 0;
}

export function recordUpstreamFailure(nowMs = Date.now()): void {
  consecutiveFailures += 1;
  if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
    breakerOpenUntil = nowMs + COOLDOWN_MS;
  }
}

export function resetQuotaBreakerForTests(): void {
  dayWindowStart = Date.now();
  dailyCloudCalls = 0;
  consecutiveFailures = 0;
  breakerOpenUntil = 0;
}