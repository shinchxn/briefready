import type {
  BriefWorkspaceData,
  MaskReplacement,
  PrivacyMode,
  ProjectTypeOption,
} from "@/lib/types";
import { ExtractedCandidateSchema } from "@/lib/schemas/brief";
import { realignBriefSpans, verifyBrief } from "@/lib/verifier/verifyBrief";
import { runOffline } from "@/lib/offline/runOffline";
import { rehydrateText, stripResidualPlaceholders } from "@/lib/privacy";

export interface RunBriefReadyParams {
  text: string;
  originalText?: string;
  replacements?: MaskReplacement[];
  projectType: ProjectTypeOption;
  mode: PrivacyMode;
  timeoutMs?: number;
}

export function rehydrateBrief(
  brief: BriefWorkspaceData,
  replacements: MaskReplacement[],
  originalText?: string
): BriefWorkspaceData {
  const r = (s: string) =>
    stripResidualPlaceholders(
      replacements.length > 0 ? rehydrateText(s, replacements) : s
    );
  const rehydrated: BriefWorkspaceData = {
    ...brief,
    projectTitle: r(brief.projectTitle),
    summary: r(brief.summary),
    confirmed: brief.confirmed.map((c) => ({
      ...c,
      title: r(c.title),
      detail: r(c.detail),
      quote: c.quote ? r(c.quote) : undefined,
      enclosingSentence: c.enclosingSentence ? r(c.enclosingSentence) : undefined,
    })),
    openDecisions: brief.openDecisions.map((d) => ({
      ...d,
      title: r(d.title),
      statusLabel: r(d.statusLabel),
      quote: d.quote ? r(d.quote) : undefined,
      enclosingSentence: d.enclosingSentence ? r(d.enclosingSentence) : undefined,
      suggestedQuestion: r(d.suggestedQuestion),
    })),
    excluded: brief.excluded.map((e) => ({
      ...e,
      title: r(e.title),
      detail: r(e.detail),
      quote: e.quote ? r(e.quote) : undefined,
      enclosingSentence: e.enclosingSentence ? r(e.enclosingSentence) : undefined,
    })),
    questions: brief.questions.map((q) => ({
      ...q,
      text: r(q.text),
      resolvesLabel: q.resolvesLabel ? r(q.resolvesLabel) : undefined,
    })),
  };
  return originalText ? realignBriefSpans(rehydrated, originalText) : rehydrated;
}

export interface RunBriefReadyResult {
  brief: BriefWorkspaceData;
  modeUsed: PrivacyMode;
  didFallback: boolean;
  fallbackReason?: string;
}

export async function runBriefReady({
  text,
  originalText,
  replacements = [],
  projectType,
  mode,
  timeoutMs = 8000,
}: RunBriefReadyParams): Promise<RunBriefReadyResult> {
  const localSource = originalText ?? text;

  // Stage 3: 100% Local Offline Mode — strictly 0 network requests
  if (mode === "offline") {
    return {
      brief: runOffline(localSource, projectType),
      modeUsed: "offline",
      didFallback: false,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch("/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, projectType, mode }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const statusLabel =
        res.status === 429
          ? "The AI service is rate-limited (429)."
          : `The AI service didn’t respond (${res.status}).`;
      return {
        brief: runOffline(localSource, projectType, statusLabel),
        modeUsed: "offline",
        didFallback: true,
        fallbackReason: statusLabel,
      };
    }

    const payload = (await res.json()) as { candidate?: unknown };
    const parsedCandidate = ExtractedCandidateSchema.safeParse(
      payload?.candidate
    );

    if (!parsedCandidate.success) {
      const reason = "The AI returned an invalid structure.";
      return {
        brief: runOffline(localSource, projectType, reason),
        modeUsed: "offline",
        didFallback: true,
        fallbackReason: reason,
      };
    }

    const verifiedBrief = rehydrateBrief(
      verifyBrief(parsedCandidate.data, text, projectType),
      replacements,
      localSource
    );

    return {
      brief: verifiedBrief,
      modeUsed: mode,
      didFallback: false,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    const reason = isTimeout
      ? "The AI service timed out (> 8s)."
      : "The AI service could not be reached.";
    return {
      brief: runOffline(localSource, projectType, reason),
      modeUsed: "offline",
      didFallback: true,
      fallbackReason: reason,
    };
  } finally {
    clearTimeout(timer);
  }
}
