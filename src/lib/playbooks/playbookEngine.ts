import type { BriefItem } from "../types";
import type { OpenDecision, ProjectType } from "../laneTypes";
import domains from "./domains.json";

export interface PlaybookSlot {
  id: string;
  label: string;
  category: OpenDecision["category"];
  riskWeight: number;
  blocksQuote: boolean;
  matchKeywords: string[];
  defaultQuestion: string;
}

const DOMAINS = domains as unknown as Record<ProjectType, PlaybookSlot[]>;

export function getSlots(projectType: ProjectType): PlaybookSlot[] {
  return DOMAINS[projectType] ?? DOMAINS.general;
}

// Simple keyword scoring. Order doubles as tie-break priority.
const DETECT: [Exclude<ProjectType, "general">, [RegExp, number][]][] = [
  ["website", [[/\bwebsite\b|\bweb site\b/i, 3], [/\blanding page\b|\bhomepage\b|\bwordpress\b|\bshopify\b|\bwebflow\b/i, 2], [/\bsite\b|\bpages?\b|\bdomain\b|\bhosting\b/i, 1]]],
  ["app", [[/\bapp\b|\bios\b|\bandroid\b|\bmobile app\b|\bweb app\b/i, 3], [/\blog ?in\b|\bauth\w*\b|\bapi\b|\bdatabase\b|\bbackend\b|\bsaas\b/i, 1]]],
  ["design", [[/\blogo\b|\bbranding\b|\bposter\b|\bflyer\b|\bfigma\b|\bmockup\b|\billustration\b/i, 3], [/\bbanner\b|\bicons?\b|\btemplates?\b|\bbrand\b|\bui design\b|\bgraphic\b/i, 1]]],
  ["copy", [[/\bcopywriting\b|\bblog posts?\b|\barticles?\b|\bnewsletter\b|\bheadlines?\b/i, 3], [/\bcopy\b|\bwords\b|\bseo\b|\bcaptions?\b|\bproduct descriptions?\b|\bscript\b/i, 1]]],
];

export function detectProjectType(text: string): ProjectType {
  let best: ProjectType = "general";
  let bestScore = 0;
  for (const [type, rules] of DETECT) {
    let score = 0;
    for (const [re, w] of rules) {
      const g = new RegExp(re.source, "gi");
      score += (text.match(g)?.length ?? 0) * w;
    }
    if (score > bestScore) {
      best = type;
      bestScore = score;
    }
  }
  return best;
}

const TIMELINE_RE = new RegExp(
  "\\b(by|before|until|within|in)\\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next\\s+\\w+|q[1-4]|\\d+\\s*(days?|weeks?|months?))\\b" +
    "|\\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+\\d{1,2}\\b",
  "i",
);

export interface EvaluateArgs {
  projectType: ProjectType;
  confirmed: BriefItem[];
  /** optional LLM slot tags: confirmed item id -> slot ids */
  slotTags?: Record<string, string[]>;
}

/** Slots without a confirmed match lock to "To be confirmed" and come back as open decisions. */
export function evaluate({ projectType, confirmed, slotTags = {} }: EvaluateArgs): OpenDecision[] {
  const blobs = confirmed.map((c) => ({ id: c.id, blob: `${c.text} ${c.quote}`.toLowerCase() }));
  const open: OpenDecision[] = [];

  for (const slot of getSlots(projectType)) {
    const tagged = confirmed.some((c) => (slotTags[c.id] ?? []).includes(slot.id));
    const keyword = blobs.some(({ blob }) => {
      if (slot.matchKeywords.some((k) => blob.includes(k.toLowerCase()))) return true;
      return slot.category === "timeline" && TIMELINE_RE.test(blob);
    });
    if (tagged || keyword) continue;

    open.push({
      id: `${projectType}_${slot.id}`,
      label: slot.label,
      category: slot.category,
      blocksQuote: slot.blocksQuote,
      defaultQuestion: slot.defaultQuestion,
      value: "To be confirmed",
      isResolved: false,
    });
  }
  return open;
}
