import { NextResponse } from "next/server";
import { buildLocalBriefFromText } from "@/lib/samples";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { message?: string };
    const message = typeof body?.message === "string" ? body.message : "";
    if (message.trim().length < 10) {
      return NextResponse.json(
        { error: "Message must be at least 10 characters." },
        { status: 400 }
      );
    }
    return NextResponse.json({ brief: buildLocalBriefFromText(message) });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
