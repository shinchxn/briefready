
import { NvidiaNimAdapter } from "./llm/nvidiaNimAdapter";
import type { LlmExtractorPort } from "./llm/provider";
import type { BriefItem, BriefResult, ProjectType } from "./types";
import { detectProjectType, evaluate, getSlots } from "./playbooks/playbookEngine";
import { rank } from "./playbooks/questionRanker";

type PublicType = BriefResult["projectType"];

/**
 * Main entry. Returns the team's shared BriefResult.
 * Throws ProviderUnavailableError if both NIM models fail.
 */
export async function askAI(
  text: string,
  projectType: PublicType | "auto" = "auto",
  maxQuestions = 5,
  adapter: LlmExtractorPort = new NvidiaNimAdapter(),
): Promise<BriefResult> {
  const type: ProjectType =
    projectType === "auto" ? detectProjectType(text) : projectType;

  const slots = getSlots(type);

  const { candidates } = await adapter.extract({
    text,
    projectType: type,
    slotHints: slots.map((s) => ({
      id: s.id,
      label: s.label,
    })),
  });

  const confirmed: BriefItem[] = [];
  const unclear: BriefItem[] = [];
  const excluded: BriefItem[] = [];

  const slotTags: Record<string, string[]> = {};
  const validSlots = new Set(slots.map((s) => s.id));

  for (const c of candidates.items) {
    // Only accept claims with an exact quote from the client's message.
    // Invalid or missing quotes are discarded rather than presented as facts.
    if (!c.quote || !text.includes(c.quote)) {
      continue;
    }

    const bucket =
      c.status === "confirmed"
        ? confirmed
        : c.status === "unclear"
          ? unclear
          : excluded;

    const prefix =
      c.status === "confirmed"
        ? "c"
        : c.status === "unclear"
          ? "u"
          : "x";

    const item: BriefItem = {
      id: `${prefix}${bucket.length + 1}`,
      text: c.text,
      quote: c.quote,
      provenance: "client_confirmed",
      ...(c.reason.trim()
        ? { reason: c.reason.trim() }
        : {}),
    };

    bucket.push(item);

    if (c.status === "confirmed") {
      const tags = c.slotIds.filter((id) => validSlots.has(id));

      if (tags.length) {
        slotTags[item.id] = tags;
      }
    }
  }

  const openDecisions = evaluate({
    projectType: type,
    confirmed,
    slotTags,
  });

  const questions = rank({
    unclear,
    openDecisions,
    maxQuestions,
  });

  return {
    mode: "quick_ai",
    projectType: type,
    confirmed,
    addedByYou: [],
    unclear,
    excluded,
    openDecisions,
    unsupportedSuggestions: [],
    questions,
  };
}

export type { BriefItem, BriefResult, ProjectType } from "./types";
