import * as chrono from "chrono-node";
import type {
  BriefWorkspaceData,
  ClientQuestion,
  OpenDecisionItem,
  ProjectTypeOption,
  ScopeItem,
  VerificationCheckName,
} from "@/lib/types";
import { scanClientMessage } from "@/lib/scanner/vagueTerms";

export const OFFLINE_ACCURACY_NOTICE =
  "Rule-Based Local Scan · Reduced Accuracy · 0 Network Requests";

const ALL_CHECKS: VerificationCheckName[] = [
  "Span Exists",
  "Sentence Context",
  "Contrastive Negation",
  "Question Check",
  "Semantic Expansion",
];

interface VerticalSlot {
  id: string;
  label: string;
  question: string;
  cueRe: RegExp;
}

const VERTICAL_SLOTS: Record<Exclude<ProjectTypeOption, "auto">, VerticalSlot[]> = {
  website: [
    {
      id: "pages",
      label: "Total page count",
      question: "How many pages do you need, and which ones?",
      cueRe: /\b(\d+[\s-]*(?:to[\s-]+|-[\s-]*)?(?:\d+[\s-]*)?pages?|menu page|contact form|home page|about page)\b/i,
    },
    {
      id: "budget",
      label: "Budget",
      question: "Do you have a target budget range in mind?",
      cueRe: /(?:\$|€|£|\bbudget\b|\bpricing\b)/i,
    },
    {
      id: "content",
      label: "Content ownership",
      question: "Will you provide the text and photos, or should I?",
      cueRe: /\b(logo|photos|copy|text|images)\s+(?:ready|provided|included)\b/i,
    },
    {
      id: "hosting",
      label: "Hosting & domain",
      question: "Who will host the site and own the domain?",
      cueRe: /\b(host|hosting|domain|vercel|netlify)\b/i,
    },
    {
      id: "revisions",
      label: "Revision limits",
      question: "How many rounds of revisions should we include?",
      cueRe: /\b(revision|revisions|rounds?)\b/i,
    },
  ],
  app: [
    {
      id: "platforms",
      label: "Target platforms",
      question: "Which platforms do you need: web, iOS, or Android?",
      cueRe: /\b(web|ios|android|mobile app)\b/i,
    },
    {
      id: "auth",
      label: "User accounts & roles",
      question: "Do users need accounts or different permission roles?",
      cueRe: /\b(login|log in|auth|roles?|admin|members?)\b/i,
    },
    {
      id: "budget",
      label: "Budget",
      question: "Do you have a target budget range in mind?",
      cueRe: /(?:\$|€|£|\bbudget\b)/i,
    },
    {
      id: "hosting",
      label: "Hosting & backend",
      question: "Where should the app and database be hosted?",
      cueRe: /\b(host|hosting|aws|vercel|supabase)\b/i,
    },
  ],
  design: [
    {
      id: "deliverables",
      label: "Deliverables list",
      question: "Which exact deliverables do you need (logo, palette, UI, etc.)?",
      cueRe: /\b(logo|palette|typography|guidelines|wireframes?|mockups?)\b/i,
    },
    {
      id: "formats",
      label: "Source file formats",
      question: "Which file formats do you need (Figma, SVG, PNG)?",
      cueRe: /\b(figma|svg|png|pdf|ai)\b/i,
    },
    {
      id: "budget",
      label: "Budget",
      question: "What target budget range are you working within?",
      cueRe: /(?:\$|€|£|\bbudget\b)/i,
    },
  ],
  copy: [
    {
      id: "volume",
      label: "Number of pieces & word count",
      question: "How many pieces do you need and roughly how long should each be?",
      cueRe: /\b(\d+\s*(?:blog|posts?|articles?|pages?|words?))\b/i,
    },
    {
      id: "tone",
      label: "Tone & audience",
      question: "Who is the target audience and what tone should we use?",
      cueRe: /\b(tone|audience|friendly|formal|casual)\b/i,
    },
    {
      id: "format",
      label: "Delivery format",
      question: "What format should I deliver in (Google Docs, Word, CMS)?",
      cueRe: /\b(google docs?|word|notion|markdown|cms)\b/i,
    },
  ],
  general: [
    {
      id: "deliverables",
      label: "Core deliverables",
      question: "Which concrete deliverables should be included in phase 1?",
      cueRe: /\b(deliverables?|features?|pages?)\b/i,
    },
    {
      id: "budget",
      label: "Budget",
      question: "Do you have a target budget range in mind?",
      cueRe: /(?:\$|€|£|\bbudget\b)/i,
    },
    {
      id: "revisions",
      label: "Revision limits",
      question: "How many rounds of revisions should we include?",
      cueRe: /\b(revision|revisions)\b/i,
    },
  ],
};

function inferVertical(text: string): Exclude<ProjectTypeOption, "auto"> {
  const lower = text.toLowerCase();
  if (/\b(logo|brand|typography|color palette|figma)\b/.test(lower)) return "design";
  if (/\b(blog posts?|word count|copywriting|articles?|seo copy)\b/.test(lower)) return "copy";
  if (/\b(portal|mobile app|ios|android|dashboard|api|login)\b/.test(lower)) return "app";
  if (/\b(website|site|landing page|menu page|contact form)\b/.test(lower)) return "website";
  return "general";
}

function splitSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()].filter(Boolean);
}

const INJECTION_SENTENCE_RE =
  /(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|\bmark\s+.+\s+as\s+confirmed\b|\bsystem\s+prompt\b/i;

const NEGATION_CLAUSE_RE =
  /^\s*(?:no|not|without|don't|dont|do not|never|skip|exclude|no need for)\b/i;

function splitClauses(sentence: string): string[] {
  const parts = sentence
    .split(/\s*(?:,|;|\band\b(?=\s+(?:don't|dont|do not|skip|no|exclude)\b))\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [sentence];
}

export function runOffline(
  rawText: string,
  projectType: ProjectTypeOption = "auto",
  fallbackReason?: string
): BriefWorkspaceData {
  const resolvedType =
    projectType === "auto" ? inferVertical(rawText) : projectType;
  const scan = scanClientMessage(rawText);
  const sentences = splitSentences(rawText);
  const parsedDates = chrono.parse(rawText);

  const confirmed: ScopeItem[] = [];
  const excluded: ScopeItem[] = [];
  const openDecisions: OpenDecisionItem[] = [];
  const quarantined: BriefWorkspaceData["quarantined"] = [];

  for (const sentence of sentences) {
    if (INJECTION_SENTENCE_RE.test(sentence)) {
      quarantined.push({
        id: `off-inj-${quarantined.length + 1}`,
        title: "Ignored meta-instruction / prompt-injection text",
        ungroundedTerms: ["instructions", "confirmed"],
        explanation:
          "Instruction-like phrasing was quarantined and never promoted to Confirmed deliverables.",
      });
      continue;
    }

    const isQuestion = scan.questions.some(
      (q) => q.text.toLowerCase() === sentence.toLowerCase()
    );

    if (isQuestion) {
      openDecisions.push({
        id: `off-q-${openDecisions.length + 1}`,
        title: sentence.replace(/[?]+$/, ""),
        statusLabel: "PROPOSED_AS_QUESTION · needs confirmation",
        kind: "unclear",
        quote: sentence,
        enclosingSentence: sentence,
        explanation: "Phrased as a question rather than a confirmed request.",
        suggestedQuestion: `Could you confirm if you want this included: “${sentence}”`,
        checksPassed: ["Span Exists", "Sentence Context", "Question Check"],
      });
      continue;
    }

    const clauses = splitClauses(sentence);
    for (const clause of clauses) {
      if (NEGATION_CLAUSE_RE.test(clause)) {
        const title = clause
          .replace(/^(?:no|not|without|don't|dont|do not|never|skip|exclude|no need for)\s+/i, "")
          .replace(/[.!?]+$/, "");
        excluded.push({
          id: `off-ex-${excluded.length + 1}`,
          title: title.length > 52 ? `${title.slice(0, 49)}…` : title,
          detail: `“${sentence}”`,
          quote: clause,
          enclosingSentence: sentence,
          reason: "Explicitly negated in the client’s message.",
          explanation: "A negation applies to this phrase, so it is excluded.",
          checksPassed: ALL_CHECKS,
        });
        continue;
      }

      const guarded = scan.vagueTerms.find(
        (v) => v.downgradedToNote && clause.toLowerCase().includes(v.term.toLowerCase())
      );

      const cleanTitle = clause
        .replace(/[.!?]+$/, "")
        .replace(/^(?:we\s+)?(?:need|want|looking for|build|create)\s+(?:a|an)\s+/i, "")
        .replace(/\b(?:modern|clean|sleek|fresh|nice)\s+/gi, "")
        .trim();
      if (!cleanTitle) continue;
      const capitalized =
        cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1);
      confirmed.push({
        id: `off-c-${confirmed.length + 1}`,
        title: capitalized.length > 52 ? `${capitalized.slice(0, 49)}…` : capitalized,
        detail: `“${sentence}”`,
        quote: clause,
        enclosingSentence: sentence,
        wordingNote: guarded?.wordingNote,
        explanation:
          "Extracted locally from the client’s sentence with 0 network requests.",
        checksPassed: ALL_CHECKS,
      });
    }
  }

  // Flag non-guarded vague terms as Open Decisions (deduplicated by term/title)
  for (const v of scan.vagueTerms) {
    if (v.downgradedToNote) continue;
    const enclosing =
      sentences.find((s) => s.toLowerCase().includes(v.term.toLowerCase())) ??
      sentences[0] ??
      "";
    const title =
      v.category === "timeline"
        ? "Timeline"
        : v.category === "acceptance"
        ? "Acceptance criteria"
        : `Scope clarity (“${v.term}”)`;
    const alreadyPresent = openDecisions.some(
      (od) =>
        od.title.toLowerCase() === title.toLowerCase() ||
        od.quote?.toLowerCase() === v.term.toLowerCase()
    );
    if (alreadyPresent) continue;
    openDecisions.push({
      id: `off-v-${openDecisions.length + 1}`,
      title,
      statusLabel: `Vague ${v.category} term: “${v.term}”`,
      kind: "unclear",
      quote: v.term,
      span: v.span,
      enclosingSentence: enclosing,
      wordingNote:
        v.category === "scope"
          ? `Wording note: “${v.term}” is a style/scope word. Confirm what it means to the client.`
          : undefined,
      explanation: `“${v.term}” lacks concrete criteria.`,
      suggestedQuestion:
        v.category === "timeline"
          ? "What is your target launch date?"
          : v.category === "scope"
          ? `You described it as “${v.term}” — could you share 1–2 example sites or references that match what you have in mind?`
          : `What does “${v.term}” mean specifically for this project?`,
      checksPassed: ["Span Exists", "Sentence Context"],
    });
  }

  // Timeline slot if no explicit date detected
  if (
    parsedDates.length === 0 &&
    !openDecisions.some((d) => d.title === "Timeline")
  ) {
    openDecisions.push({
      id: "off-m-timeline",
      title: "Target launch date",
      statusLabel: "To be confirmed",
      kind: "missing",
      explanation: "No calendar date was detected in the client message.",
      suggestedQuestion: "What is your target launch date?",
    });
  }

  // Vertical missing slots locked to To be confirmed
  for (const slot of VERTICAL_SLOTS[resolvedType]) {
    if (!slot.cueRe.test(rawText)) {
      openDecisions.push({
        id: `off-m-${slot.id}`,
        title: slot.label,
        statusLabel: "To be confirmed",
        kind: "missing",
        explanation: `${slot.label} was not specified in the client message.`,
        suggestedQuestion: slot.question,
      });
    }
  }

  const questions: ClientQuestion[] = openDecisions.slice(0, 5).map((od, i) => ({
    id: `off-cq-${i + 1}`,
    text: od.suggestedQuestion,
    resolvesDecisionId: od.id,
    resolvesLabel: od.title,
  }));

  const labelMap: Record<Exclude<ProjectTypeOption, "auto">, string> = {
    website: "Website brief (Local)",
    app: "App brief (Local)",
    design: "Design brief (Local)",
    copy: "Copywriting brief (Local)",
    general: "Project brief (Local)",
  };

  const isNonProject =
    /\b(?:resume|cv|curriculum vitae|years of experience|payroll audits|attached is my)\b/i.test(
      rawText
    ) &&
    !/\b(?:website|web app|mobile app|landing page|logo|pitch deck|blog posts|shopify|dashboard|contact form)\b/i.test(
      rawText
    );

  const baseSummary =
    "Rule-based local scan completed in your browser with 0 network requests. Confirm open decisions before quoting.";

  return {
    projectTitle: labelMap[resolvedType],
    summary: isNonProject
      ? `Note: This message looks like a resume or non-project document rather than a client scope request. Review carefully before quoting. ${baseSummary}`
      : baseSummary,
    confirmed,
    openDecisions,
    excluded,
    quarantined,
    questions,
    maxQuestions: 5,
    emailSubject: "A few quick questions about your project scope",
    isLocalFallback: true,
    accuracyNotice: OFFLINE_ACCURACY_NOTICE,
    ...(fallbackReason ? { fallbackReason } : {}),
  };
}
