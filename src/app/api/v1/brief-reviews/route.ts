import { maskText, unmaskResult, type PrivacyMode } from "../../../../lib/privacy";
import { detectInjectionSignals } from "../../../../lib/privacy/injectionDetector";
import { enforceRateLimit } from "../../../../lib/security/rateLimit";
import {
  checkCloudQuota,
  recordCloudCall,
  recordUpstreamFailure,
  recordUpstreamSuccess,
} from "../../../../lib/security/quotaBreaker";
import { askAI, type BriefResult } from "../../../../lib/aiExtractor";

export type ErrorCode =
  | "MALFORMED_JSON"
  | "VALIDATION_ERROR"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "PROVIDER_UNAVAILABLE"
  | "DAILY_QUOTA_REACHED"
  | "INTERNAL_ERROR";

export interface ApiErrorEnvelope {
  error: {
    code: ErrorCode;
    message: string;
    details: Array<{ field: string; message: string }>;
    fallbackAvailable: boolean;
    timestamp: string;
    path: string;
  };
}

const MAX_BODY_BYTES = 32 * 1024;
const VALID_DOMAINS = ["auto", "website", "app", "design", "copy", "general"] as const;
const VALID_MODES: readonly PrivacyMode[] = ["quick_ai", "masked_ai", "offline"];
const PATH = "/api/v1/brief-reviews";

function buildError(
  code: ErrorCode,
  message: string,
  status: number,
  details: Array<{ field: string; message: string }> = [],
  fallbackAvailable = true,
  extraHeaders: Record<string, string> = {}
): Response {
  const payload: ApiErrorEnvelope = {
    error: {
      code,
      message,
      details,
      fallbackAvailable,
      timestamp: new Date().toISOString(),
      path: PATH,
    },
  };
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function toExtractorProjectType(
  domainHint: string
): BriefResult["projectType"] {
  if (domainHint === "app" || domainHint === "design" || domainHint === "copy") {
    return domainHint;
  }
  return "website";
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();

  // 1. Rate-limit check
  const rl = enforceRateLimit(request);
  const rateHeaders: Record<string, string> = {
    "X-RateLimit-Limit": String(rl.limit),
    "X-RateLimit-Remaining": String(rl.remaining),
    "X-RateLimit-Reset": String(rl.resetUnixSec),
    "Set-Cookie": rl.setCookieHeader,
  };

  if (!rl.allowed) {
    return buildError(
      "RATE_LIMITED",
      "Rate limit exceeded. Wait or switch to Stage 3 Local Offline Mode.",
      429,
      [],
      true,
      { ...rateHeaders, "Retry-After": String(rl.retryAfterSec) }
    );
  }

  // 2. Enforce JSON Content-Type & 32 KB body limit
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return buildError(
      "VALIDATION_ERROR",
      "Content-Type must be application/json.",
      422,
      [{ field: "content-type", message: "Expected application/json" }],
      true,
      rateHeaders
    );
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return buildError(
      "PAYLOAD_TOO_LARGE",
      "Request body exceeds 32 KB limit.",
      413,
      [],
      true,
      rateHeaders
    );
  }

  // 3. Parse JSON safely
  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return buildError("MALFORMED_JSON", "Body must be a JSON object.", 400, [], true, rateHeaders);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return buildError("MALFORMED_JSON", "Invalid JSON payload.", 400, [], true, rateHeaders);
  }

  // 4. Validate request fields
  const details: Array<{ field: string; message: string }> = [];
  if (typeof body.text !== "string") {
    details.push({ field: "text", message: "text must be a string" });
  } else {
    const len = body.text.trim().length;
    if (len < 10 || len > 10000) {
      details.push({ field: "text", message: "text must be between 10 and 10,000 characters" });
    }
  }

  const domainHint = typeof body.domainHint === "string" ? body.domainHint : "auto";
  if (!VALID_DOMAINS.includes(domainHint as (typeof VALID_DOMAINS)[number])) {
    details.push({ field: "domainHint", message: "Invalid domainHint" });
  }

  const privacyMode = (typeof body.privacyMode === "string"
    ? body.privacyMode
    : "masked_ai") as PrivacyMode;
  if (!VALID_MODES.includes(privacyMode)) {
    details.push({ field: "privacyMode", message: "Invalid privacyMode" });
  }

  const maxQuestions = body.maxQuestions === undefined ? 5 : Number(body.maxQuestions);
  if (!Number.isInteger(maxQuestions) || maxQuestions < 3 || maxQuestions > 7) {
    details.push({ field: "maxQuestions", message: "maxQuestions must be an integer 3..7" });
  }

  if (details.length > 0) {
    return buildError("VALIDATION_ERROR", "Validation failed.", 422, details, true, rateHeaders);
  }

  const trimmedText = (body.text as string).trim();
  const extraPhrases = Array.isArray(body.extraPhrases)
    ? body.extraPhrases.filter((x): x is string => typeof x === "string")
    : [];

  // 5. Daily quota & upstream circuit breaker
  const quota = checkCloudQuota();
  if (!quota.allowed) {
    const code = quota.reason ?? "DAILY_QUOTA_REACHED";
    return buildError(
      code,
      "Cloud quota or upstream capacity reached. Switch to Stage 3 Local Offline Mode.",
      503,
      [],
      true,
      rateHeaders
    );
  }

  // 6. Scan for prompt-injection signals & mask if requested
  const injectionSignals = detectInjectionSignals(trimmedText);
  const projectType = toExtractorProjectType(domainHint);

  try {
    recordCloudCall();
    let finalResult: BriefResult;

    if (privacyMode === "masked_ai") {
      const masked = maskText(trimmedText, extraPhrases);
      const aiRes = await askAI(masked.maskedText, projectType);
      finalResult = unmaskResult(aiRes, masked.replacements);
    } else {
      finalResult = await askAI(trimmedText, projectType);
    }

    recordUpstreamSuccess();

    // Anonymous metadata log only (ZERO raw text!)
    console.info({
      event: "brief_review_ok",
      privacyMode,
      httpStatus: 200,
      totalMs: Date.now() - startedAt,
      injectionSignalCount: injectionSignals.length,
    });

    return Response.json(
      { ...finalResult, injectionSignals },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "X-Content-Type-Options": "nosniff",
          ...rateHeaders,
        },
      }
    );
  } catch {
    recordUpstreamFailure();
    return buildError(
      "PROVIDER_UNAVAILABLE",
      "Upstream AI provider unavailable. Use Stage 3 Local Offline Mode.",
      503,
      [],
      true,
      rateHeaders
    );
  }
}