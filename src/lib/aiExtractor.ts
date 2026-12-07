import { NvidiaNimAdapter } from "./llm/nvidiaNimAdapter";
import type { LlmExtractorPort } from "./llm/provider";
import type { ProjectType } from "./laneTypes";
import { detectProjectType, evaluate, getSlots } from "./playbooks/playbookEngine";
import { rank } from "./playbooks/questionRanker";
import type { BriefItem, BriefResult } from "./types";

type PublicType = BriefResult["projectType"];

/**
 * Main entry. Returns the team's shared BriefResult.
 * Throws ProviderUnavailableError if both NIM models fail (API layer -> offline mode).
 */
export async function askAI(
  text: string,
  projectType: PublicType | "auto" = "auto",
  maxQuestions = 5,
  adapter: LlmExtractorPort = new NvidiaNimAdapter(),
): Promise<BriefResult> {
  const type: ProjectType = projectType === "auto" ? detectProjectType(text) : projectType;
  const slots = getSlots(type);

  const { candidates } = await adapter.extract({
    text,
    projectType: type,
    slotHints: slots.map((s) => ({ id: s.id, label: s.label })),
  });

  const confirmed: BriefItem[] = [];
  const unclear: BriefItem[] = [];
  const excluded: BriefItem[] = [];
  const quarantined: BriefItem[] = [];
  const slotTags: Record<string, string[]> = {};
  const validSlots = new Set(slots.map((s) => s.id));

  for (const c of candidates.items) {
    // Fact-check: quote must be verbatim in the client's message, else quarantine.
    if (!c.quote || !text.includes(c.quote)) {
      quarantined.push({
        id: `q${quarantined.length + 1}`,
        text: c.text,
        quote: c.quote,
        reason: "AI guess: quote not found in the client's message",
      });
      continue;
    }

    const bucket = c.status === "confirmed" ? confirmed : c.status === "unclear" ? unclear : excluded;
    const prefix = c.status === "confirmed" ? "c" : c.status === "unclear" ? "u" : "x";
    const item: BriefItem = {
      id: `${prefix}${bucket.length + 1}`,
      text: c.text,
      quote: c.quote,
      ...(c.reason.trim() ? { reason: c.reason.trim() } : {}),
    };
    bucket.push(item);

    if (c.status === "confirmed") {
      const tags = c.slotIds.filter((id) => validSlots.has(id));
      if (tags.length) slotTags[item.id] = tags;
    }
  }

  const openDecisions = evaluate({ projectType: type, confirmed, slotTags });
  const questions = rank({ unclear, openDecisions, maxQuestions });

  return {
    mode: "quick_ai",
    projectType: type === "general" ? "website" : type,
    confirmed,
    unclear,
    excluded,
    missing: openDecisions.map((d) => `${d.label}: To be confirmed`),
    quarantined,
    questions: questions.map((q) => q.text),
  };
}
