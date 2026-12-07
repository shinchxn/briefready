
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
export interface BriefItem {
  id: string;
  text: string;
  quote: string;
  reason?: string;
}

export interface BriefResult {
  mode: "quick_ai" | "masked_ai" | "offline";
  projectType: "website" | "app" | "design" | "copy";
  confirmed: BriefItem[];
  unclear: BriefItem[];
  excluded: BriefItem[];
  missing: string[];
  quarantined: BriefItem[];
  questions: string[];
}

type ProjectType = BriefResult["projectType"];

interface ChecklistItem {
  label: string;
  question: string;
  priority: number; // 0 scope, 2 deadline/budget, 3 content/assets, 4 style
}

const CHECKLISTS: Record<ProjectType, ChecklistItem[]> = {
  website: [
    { label: "Page count", question: "How many pages do you need, and which ones?", priority: 0 },
    { label: "Core features", question: "Which core features must the site have (forms, shop, dashboard, etc.)?", priority: 0 },
    { label: "Who writes text/images", question: "Will you provide the text and images, or should I create them?", priority: 3 },
    { label: "Hard deadline", question: "Is there a hard deadline for launch?", priority: 2 },
    { label: "Revision limit", question: "How many rounds of revisions are included?", priority: 2 },
    { label: "Hosting/domain", question: "Do you already have hosting and a domain, or should I set them up?", priority: 3 },
  ],
  app: [
    { label: "Platforms", question: "Which platforms do you need: web, iOS, Android?", priority: 0 },
    { label: "User login/roles", question: "Do users need accounts or different roles?", priority: 0 },
    { label: "Main screens/data", question: "What are the main screens and what data should the app handle?", priority: 0 },
    { label: "External APIs", question: "Should it connect to any external services or APIs?", priority: 3 },
    { label: "Hosting", question: "Where should the app and backend be hosted?", priority: 3 },
    { label: "Hard deadline", question: "Is there a hard deadline for release?", priority: 2 },
  ],
  design: [
    { label: "Deliverables list", question: "Exactly which deliverables do you need (logo, banners, UI screens, etc.)?", priority: 0 },
    { label: "Source file formats", question: "Which file formats do you need (Figma, SVG, AI, PNG)?", priority: 3 },
    { label: "Visual references", question: "Can you share any visual references or brand guidelines?", priority: 4 },
    { label: "Revision limit", question: "How many rounds of revisions are included?", priority: 2 },
    { label: "Hard deadline", question: "Is there a hard deadline for delivery?", priority: 2 },
  ],
  copy: [
    { label: "Number of pieces & word count", question: "How many pieces do you need, and roughly how long should each be?", priority: 0 },
    { label: "Tone/audience", question: "Who is the target audience and what tone should it have?", priority: 4 },
    { label: "SEO keywords", question: "Do you have target SEO keywords?", priority: 3 },
    { label: "Revision limit", question: "How many rounds of revisions are included?", priority: 2 },
    { label: "Delivery format", question: "What format should I deliver in (Google Doc, Word, CMS)?", priority: 3 },
    { label: "Hard deadline", question: "Is there a hard deadline for delivery?", priority: 2 },
  ],
};

const NIM_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const MODELS = [
  "nvidia/nemotron-3.5-bolt-e4b",
  "nvidia/nemotron-3.5-lightning-30b-a3b",
  "meta/llama-3.3-70b-instruct",
];

function buildPrompt(projectType: ProjectType): string {
  const labels = CHECKLISTS[projectType].map((c) => c.label);
  return `You extract scope from a freelance client's message. Return STRICT JSON only, no prose, no markdown.
Never guess or invent missing details. Every item MUST include "quote": the exact words copied from the message.

Schema:
{
  "confirmed": [{"text": "short label", "quote": "exact words"}],
  "unclear": [{"text": "short label", "quote": "exact words", "reason": "why unclear"}],
  "excluded": [{"text": "short label", "quote": "exact words", "reason": "client said no"}],
  "answered": [{"item": "<checklist item>", "quote": "exact words"}]
}

- confirmed: clearly requested things.
- unclear: vague words (e.g. "modern", "quickly") or questions/maybes (e.g. "can you also add a dashboard?").
- excluded: things the client said they do NOT want.
- answered: only checklist items the message clearly answers. Checklist: ${JSON.stringify(labels)}.`;
}

function cleanJson(raw: string): string {
  let s = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start !== -1 && end > start) s = s.slice(start, end + 1);
  return s;
}

async function callNim(model: string, system: string, user: string, apiKey: string): Promise<string> {
  const res = await fetch(NIM_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 2048,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) {
    const err: any = new Error(`NIM ${model} -> ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data: any = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}

async function getJson(system: string, user: string, apiKey: string): Promise<any> {
  let lastErr: unknown;
  for (const model of MODELS) {
    try {
      let content = await callNim(model, system, user, apiKey);
      try {
        return JSON.parse(cleanJson(content));
      } catch {
        // retry once on broken JSON
        content = await callNim(
          model,
          system,
          user + "\n\nYour last reply was not valid JSON. Reply with the JSON object only.",
          apiKey
        );
        return JSON.parse(cleanJson(content));
      }
    } catch (e: any) {
      lastErr = e;
      // fall through to next model on 404/429/5xx or bad JSON
      if (e?.status && ![404, 429].includes(e.status) && e.status < 500) throw e;
    }
  }
  throw lastErr ?? new Error("All models failed");
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

function toItems(
  arr: any,
  prefix: string,
  text: string,
  quarantined: BriefItem[]
): BriefItem[] {
  const out: BriefItem[] = [];
  if (!Array.isArray(arr)) return out;
  const hay = norm(text);
  arr.forEach((raw: any, i: number) => {
    if (!raw || typeof raw.text !== "string") return;
    const quote = typeof raw.quote === "string" ? raw.quote : "";
    const item: BriefItem = {
      id: `${prefix}${i + 1}`,
      text: raw.text,
      quote,
      ...(typeof raw.reason === "string" ? { reason: raw.reason } : {}),
    };
    if (quote && hay.includes(norm(quote))) {
      out.push(item);
    } else {
      quarantined.push({ ...item, id: `q${quarantined.length + 1}`, reason: "Quote not found in client message (possible AI guess)" });
    }
  });
  return out;
}

function buildQuestions(
  projectType: ProjectType,
  missingLabels: string[],
  unclear: BriefItem[]
): string[] {
  const cands: { p: number; q: string }[] = [];
  for (const c of CHECKLISTS[projectType]) {
    if (missingLabels.includes(c.label)) cands.push({ p: c.priority, q: c.question });
  }
  for (const u of unclear) {
    cands.push({ p: 1, q: `You mentioned "${u.quote}". Could you clarify what you mean by that?` });
  }
  cands.sort((a, b) => a.p - b.p);
  return cands.slice(0, 5).map((c) => c.q);
}

export async function askAI(text: string, projectType: ProjectType): Promise<BriefResult> {
  const checklist = CHECKLISTS[projectType];
  const apiKey = process.env.NVIDIA_NIM_API_KEY;

  const result: BriefResult = {
    mode: "quick_ai",
    projectType,
    confirmed: [],
    unclear: [],
    excluded: [],
    missing: [],
    quarantined: [],
    questions: [],
  };

  let answered: string[] = [];

  if (!apiKey) {
    result.mode = "offline";
  } else {
    try {
      const json = await getJson(buildPrompt(projectType), `Client message:\n"""${text}"""`, apiKey);
      result.confirmed = toItems(json.confirmed, "c", text, result.quarantined);
      result.unclear = toItems(json.unclear, "u", text, result.quarantined);
      result.excluded = toItems(json.excluded, "x", text, result.quarantined);

      const hay = norm(text);
      if (Array.isArray(json.answered)) {
        for (const a of json.answered) {
          if (a && typeof a.item === "string" && typeof a.quote === "string" && hay.includes(norm(a.quote))) {
            answered.push(a.item);
          }
        }
      }
    } catch (e) {
      console.error("[askAI] AI failed, falling back to offline:", (e as Error).message);
      result.mode = "offline";
    }
  }

  const missingLabels = checklist.map((c) => c.label).filter((l) => !answered.includes(l));
  result.missing = missingLabels.map((l) => `${l}: To be confirmed`);
  result.questions = buildQuestions(projectType, missingLabels, result.unclear);
  return result;
}
