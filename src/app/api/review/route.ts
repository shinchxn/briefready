import { NextResponse } from "next/server";
import { askAI, type BriefResult } from "@/lib/aiExtractor";
import {
  BriefReviewRequestSchema,
  ExtractedCandidateSchema,
} from "@/lib/schemas/brief";

export async function POST(req: Request) {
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
        { status: 400 }
      );
    }

    const { text, projectType, mode } = parsed.data;

    if (mode === "offline") {
      return NextResponse.json(
        { error: "Offline mode must execute locally with 0 network requests." },
        { status: 400 }
      );
    }

    if (!process.env.NVIDIA_NIM_API_KEY) {
      return NextResponse.json(
        {
          error: "AI provider key is not configured.",
          fallback: true,
        },
        { status: 503 }
      );
    }

    const aiProjectType: BriefResult["projectType"] =
      projectType === "app" ||
      projectType === "design" ||
      projectType === "copy"
        ? projectType
        : "website";

    const rawResult = await askAI(text, aiProjectType);

    if (rawResult.mode === "offline") {
      return NextResponse.json(
        {
          error: "The AI service didn't respond (503).",
          fallback: true,
        },
        { status: 503 }
      );
    }

    const candidate = ExtractedCandidateSchema.parse(rawResult);
    return NextResponse.json({ candidate });
  } catch {
    return NextResponse.json(
      { error: "Failed to process review request.", fallback: true },
      { status: 503 }
    );
  }
}
