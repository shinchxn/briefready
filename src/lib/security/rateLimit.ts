import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const RATE_LIMIT_COOKIE_NAME = "br_rl";
const WINDOW_MS = 60 * 60 * 1000; // 1 hour

// Process-random salt so raw IPs are never stored even in RAM
const IP_HASH_SALT = randomBytes(16).toString("hex");
const FALLBACK_DEV_SECRET = randomBytes(32).toString("hex");

const ipWindowStore = new Map<string, { count: number; resetAt: number }>();

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetUnixSec: number;
  retryAfterSec: number;
  setCookieHeader: string;
}

function getHmacSecret(): string {
  return process.env.RATE_LIMIT_HMAC_SECRET || FALLBACK_DEV_SECRET;
}

function getSessionLimit(): number {
  const n = Number(process.env.RATE_LIMIT_SESSION_PER_HOUR ?? 10);
  return Number.isFinite(n) && n > 0 ? n : 10;
}

function getIpLimit(): number {
  const n = Number(process.env.RATE_LIMIT_IP_PER_HOUR ?? 30);
  return Number.isFinite(n) && n > 0 ? n : 30;
}

function signPayload(payloadB64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return null;
}

export function verifySignedRateCookie(
  rawCookieValue: string | null,
  nowMs = Date.now()
): { windowStartMs: number; count: number } | null {
  if (!rawCookieValue) return null;
  const parts = rawCookieValue.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = signPayload(payloadB64, getHmacSecret());
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null; // Forged or tampered cookie rejected cleanly
  }

  try {
    const decoded = Buffer.from(payloadB64, "base64url").toString("utf8");
    const [winStr, countStr] = decoded.split(":");
    const windowStartMs = Number(winStr);
    const count = Number(countStr);
    if (!Number.isFinite(windowStartMs) || !Number.isFinite(count) || count < 0) {
      return null;
    }
    if (nowMs - windowStartMs >= WINDOW_MS) {
      return null; // Expired window
    }
    return { windowStartMs, count };
  } catch {
    return null;
  }
}

function buildSignedCookieHeader(
  windowStartMs: number,
  count: number,
  isProd = process.env.NODE_ENV === "production"
): string {
  const payloadB64 = Buffer.from(`${windowStartMs}:${count}`, "utf8").toString("base64url");
  const sig = signPayload(payloadB64, getHmacSecret());
  const secureFlag = isProd ? "; Secure" : "";
  return `${RATE_LIMIT_COOKIE_NAME}=${payloadB64}.${sig}; HttpOnly${secureFlag}; SameSite=Lax; Path=/api/v1; Max-Age=3600`;
}

function hashClientIp(request: Request): string {
  const rawIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return createHash("sha256").update(`${IP_HASH_SALT}:${rawIp}`).digest("hex");
}

function checkIpWindow(ipHash: string, nowMs: number, ipLimit: number) {
  if (ipWindowStore.size > 500) {
    for (const [k, v] of ipWindowStore.entries()) {
      if (nowMs >= v.resetAt) ipWindowStore.delete(k);
    }
  }
  const existing = ipWindowStore.get(ipHash);
  if (!existing || nowMs >= existing.resetAt) {
    ipWindowStore.set(ipHash, { count: 1, resetAt: nowMs + WINDOW_MS });
    return { allowed: true, count: 1, resetAt: nowMs + WINDOW_MS };
  }
  if (existing.count >= ipLimit) {
    return { allowed: false, count: existing.count, resetAt: existing.resetAt };
  }
  existing.count += 1;
  return { allowed: true, count: existing.count, resetAt: existing.resetAt };
}

export function enforceRateLimit(request: Request, nowMs = Date.now()): RateLimitResult {
  const sessionLimit = getSessionLimit();
  const ipLimit = getIpLimit();

  // 1. Check signed session cookie
  const rawCookie = parseCookieHeader(request.headers.get("cookie"), RATE_LIMIT_COOKIE_NAME);
  const parsed = verifySignedRateCookie(rawCookie, nowMs);

  let windowStartMs = parsed ? parsed.windowStartMs : nowMs;
  let sessionCount = parsed ? parsed.count : 0;

  // 2. Check salted IP sliding window
  const ipHash = hashClientIp(request);
  const ipCheck = checkIpWindow(ipHash, nowMs, ipLimit);

  const sessionBlocked = sessionCount >= sessionLimit;
  const ipBlocked = !ipCheck.allowed;
  const resetAtMs = Math.min(windowStartMs + WINDOW_MS, ipCheck.resetAt);
  const resetUnixSec = Math.ceil(resetAtMs / 1000);

  if (sessionBlocked || ipBlocked) {
    const retryAfterSec = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));
    return {
      allowed: false,
      limit: sessionLimit,
      remaining: 0,
      resetUnixSec,
      retryAfterSec,
      setCookieHeader: buildSignedCookieHeader(windowStartMs, sessionCount),
    };
  }

  sessionCount += 1;
  const remaining = Math.max(0, sessionLimit - sessionCount);

  return {
    allowed: true,
    limit: sessionLimit,
    remaining,
    resetUnixSec,
    retryAfterSec: 0,
    setCookieHeader: buildSignedCookieHeader(windowStartMs, sessionCount),
  };
}

export function resetIpRateLimitForTests(): void {
  ipWindowStore.clear();
}