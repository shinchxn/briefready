import { maskText, unmaskResult } from "../../../lib/privacy";
import type { BriefResult } from "../../../lib/types";

// Temporary pipeline stub until your teammates push src/lib/runBriefReady.ts.
// Once they push it, you'll replace this stub call with runBriefReady().

const VALID_MODES = ["quick_ai", "masked_ai", "offline"] as const;
const VALID_PROJECT_TYPES = ["website", "app", "design", "copy"] as const;

type ReviewMode = (typeof VALID_MODES)[number];
type ProjectType = (typeof VALID_PROJECT_TYPES)[number];

// In-memory rate limit store: ip -> { count, resetAt }
const RATE_LIMIT_MAX = 15;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

const SAFE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "local";
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);

  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, retryAfterSec };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function jsonError(
  message: string,
  status: number,
  extra: Record<string, unknown> = {},
  extraHeaders: Record<string, string> = {}
): Response {
  return Response.json(
    { error: message, ...extra },
    { status, headers: { ...SAFE_HEADERS, ...extraHeaders } }
  );
}

// Temporary stub until teammates push askAI / verifyResult / runBriefReady
async function runTeamPipelineStub(
  textForAnalysis: string,
  mode: ReviewMode,
  projectType: ProjectType
): Promise<BriefResult> {
  return {
    mode,
    projectType,
    confirmed: [
      {
        id: "stub-1",
        text: "Received request (stub pipeline)",
        quote: textForAnalysis.slice(0, 80),
      },
    ],
    unclear: [],
    excluded: [],
    missing: ["Deadline: To be confirmed"],
    quarantined: [],
    questions: ["When do you need this completed?"],
  };
}

export async function POST(request: Request): Promise<Response> {
  // 1. Rate-limit check (stops API spam before doing any heavy work)
  const ip = getClientIp(request);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return jsonError(
      "Too many requests. Please wait or switch to Offline Mode.",
      429,
      { fallbackOffline: true },
      { "Retry-After": String(limit.retryAfterSec) }
    );
  }

  // 2. Parse JSON safely
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  // 3. Validate text length (10 to 10,000 characters)
  if (typeof body.text !== "string") {
    return jsonError("Field 'text' must be a string.", 400);
  }
  const trimmedText = body.text.trim();
  if (trimmedText.length < 10 || trimmedText.length > 10000) {
    return jsonError(
      "Request text must be between 10 and 10,000 characters.",
      400
    );
  }

  // 4. Validate mode & projectType (with safe defaults)
  const mode: ReviewMode = VALID_MODES.includes(body.mode as ReviewMode)
    ? (body.mode as ReviewMode)
    : "masked_ai";

  const projectType: ProjectType = VALID_PROJECT_TYPES.includes(
    body.projectType as ProjectType
  )
    ? (body.projectType as ProjectType)
    : "website";

  const extraWordsToHide = Array.isArray(body.extraWordsToHide)
    ? body.extraWordsToHide.filter((w): w is string => typeof w === "string")
    : [];

  // SECURITY RULE: Never log raw user text or secrets!

  try {
    if (mode === "masked_ai") {
      // Mask secrets BEFORE sending text to the AI pipeline
      const { maskedText, map } = maskText(trimmedText, extraWordsToHide);
      const maskedResult = await runTeamPipelineStub(maskedText, mode, projectType);
      // Unmask secrets strictly in memory before returning to browser
      const finalResult = unmaskResult(maskedResult, map);
      return Response.json(finalResult, { status: 200, headers: SAFE_HEADERS });
    }

    const result = await runTeamPipelineStub(trimmedText, mode, projectType);
    return Response.json(result, { status: 200, headers: SAFE_HEADERS });
  } catch {
    // Clean error telling the frontend UI to switch to Offline Mode
    return jsonError(
      "AI review failed or timed out. Please try Offline Mode.",
      503,
      { fallbackOffline: true }
    );
  }
}