import { NextResponse } from "next/server";
import { askAI, type BriefResult } from "@/lib/aiExtractor";
import {
  BriefReviewRequestSchema,
  ExtractedCandidateSchema,
} from "@/lib/schemas/brief";
import { enforceRateLimit } from "@/lib/security/rateLimit";
import {
  checkCloudQuota,
  recordCloudCall,
  recordUpstreamFailure,
  recordUpstreamSuccess,
} from "@/lib/security/quotaBreaker";

const SECURITY_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

export async function POST(req: Request) {
  const rl = enforceRateLimit(req);
  const rateHeaders: Record<string, string> = {
    ...SECURITY_HEADERS,
    "X-RateLimit-Limit": String(rl.limit),
    "X-RateLimit-Remaining": String(rl.remaining),
    "X-RateLimit-Reset": String(rl.resetUnixSec),
    "Set-Cookie": rl.setCookieHeader,
  };

  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Wait or switch to Local Offline mode.",
        fallback: true,
      },
      {
        status: 429,
        headers: { ...rateHeaders, "Retry-After": String(rl.retryAfterSec) },
      }
    );
  }

  try {
    const rawBody = (await req.json()) as Record<string, unknown>;
    const normalizedInput = {
      text:
        typeof rawBody?.text === "string"
          ? rawBody.text
          : typeof rawBody?.message === "string"
          ? rawBody.message
          : "",
      projectType: rawBody?.projectType ?? "auto",
      mode: rawBody?.mode ?? "masked_ai",
    };

    const parsed = BriefReviewRequestSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request." },
        { status: 400, headers: rateHeaders }
      );
    }

    const { text, projectType, mode } = parsed.data;

    if (mode === "offline") {
      return NextResponse.json(
        { error: "Offline mode must execute locally with 0 network requests." },
        { status: 400, headers: rateHeaders }
      );
    }

    const quota = checkCloudQuota();
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: quota.reason ?? "Daily cloud quota reached.",
          fallback: true,
        },
        { status: 503, headers: rateHeaders }
      );
    }

    if (!process.env.NVIDIA_NIM_API_KEY) {
      return NextResponse.json(
        {
          error: "AI provider key is not configured.",
          fallback: true,
        },
        { status: 503, headers: rateHeaders }
      );
    }

    const aiProjectType: BriefResult["projectType"] | "auto" = projectType;

    recordCloudCall();
    const rawResult = await askAI(text, aiProjectType);

    if (rawResult.mode === "offline") {
      recordUpstreamFailure();
      return NextResponse.json(
        {
          error: "The AI service didn't respond (503).",
          fallback: true,
        },
        { status: 503, headers: rateHeaders }
      );
    }

    recordUpstreamSuccess();
    const candidate = ExtractedCandidateSchema.parse(rawResult);
    return NextResponse.json({ candidate }, { status: 200, headers: rateHeaders });
  } catch {
    recordUpstreamFailure();
    return NextResponse.json(
      { error: "Failed to process review request.", fallback: true },
      { status: 503, headers: rateHeaders }
    );
  }
}
