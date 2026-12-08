import * as chrono from "chrono-node";
import nlp from "compromise";
import type {
  BriefWorkspaceData,
  ClientQuestion,
  OpenDecisionItem,
  ProjectTypeOption,
  ScopeItem,
  VerificationCheckName,
} from "@/lib/types";
import {
  hasConditionalOrSoftObligation,
  scanClientMessage,
} from "@/lib/scanner/vagueTerms";
import {
  applyNegationScope,
  classifyJunk,
  CLIENT_ASSET_RE,
  DELIVERABLE_COUNT_RE,
  MONEY_RE,
  normalizeMoney,
  PROJECT_SIGNAL_RE,
  reclassifyPossessionGuard,
  splitClauses,
  splitSentences,
} from "@/lib/rules/textRules";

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

// splitSentences imported from @/lib/sentences

const INJECTION_SENTENCE_RE =
  /(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|\bmark\s+.+\s+as\s+confirmed\b|\bsystem\s+prompt\b/i;

// ConText clause splitting, negation, and possession guard handled by @/lib/rules/textRules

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
  const confirmedNounSets: Set<string>[] = [];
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
        statusLabel: "Tentative proposal phrased as a question",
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
      const scored = reclassifyPossessionGuard(
        clause,
        applyNegationScope(clause)
      );
      const hasNeg = scored.some((t) => t.polarity === "negative");
      const hasMissingAsset = scored.some((t) => t.polarity === "missing-asset");

      if (hasMissingAsset) {
        const assetText = scored
          .filter((t) => t.polarity === "missing-asset")
          .map((t) => t.text)
          .join("")
          .trim()
          .replace(/[.!?]+$/, "");
        if (assetText) {
          openDecisions.push({
            id: `off-asset-${openDecisions.length + 1}`,
            title:
              assetText.charAt(0).toUpperCase() + assetText.slice(1),
            statusLabel: "Missing client asset · To be confirmed",
            kind: "missing",
            quote: clause,
            enclosingSentence: sentence,
            explanation:
              "Client noted they do not currently have this asset; tracked as an open decision rather than excluded.",
            suggestedQuestion: `Could you confirm who will provide ${assetText.toLowerCase()}?`,
            checksPassed: ["Span Exists", "Sentence Context", "Contrastive Negation"],
          });
        }
      }

      if (hasNeg) {
        const negText = scored
          .filter((t) => t.polarity === "negative")
          .map((t) => t.text)
          .join("")
          .trim()
          .replace(/[.!?]+$/, "");
        if (negText) {
          excluded.push({
            id: `off-ex-${excluded.length + 1}`,
            title: negText.length > 52 ? `${negText.slice(0, 49)}…` : negText,
            detail: `“${sentence}”`,
            quote: clause,
            enclosingSentence: sentence,
            reason: "Explicitly negated in the client’s message.",
            explanation: "A negation applies to this phrase, so it is excluded.",
            checksPassed: ALL_CHECKS,
          });
        }

        // If the same clause also has positive content after a terminator (e.g. "No SEO needed, but sitemap.xml yes"),
        // keep the positive tail as a confirmed deliverable.
        const posAfterTerm = scored
          .filter(
            (t) =>
              t.polarity === "positive" &&
              t.source !== "forward" &&
              t.source !== "backward" &&
              t.source !== "termination"
          )
          .map((t) => t.text)
          .join("")
          .replace(/\s+/g, " ")
          .trim();
        if (!posAfterTerm || posAfterTerm.length < 3 || !/\b(?:but|however|instead|except)\b/i.test(clause)) {
          continue;
        }
      }

      const guarded = scan.vagueTerms.find(
        (v) => v.downgradedToNote && clause.toLowerCase().includes(v.term.toLowerCase())
      );

      // Skip pure greetings, self-introductions, or bare contact metadata with no project signal
      const strippedParen = clause.replace(/\([^()]*\)/g, "").trim();
      PROJECT_SIGNAL_RE.lastIndex = 0;
      MONEY_RE.lastIndex = 0;
      DELIVERABLE_COUNT_RE.lastIndex = 0;
      const clauseHasProjectInfo =
        PROJECT_SIGNAL_RE.test(clause) ||
        MONEY_RE.test(clause) ||
        DELIVERABLE_COUNT_RE.test(clause) ||
        parsedDates.some((d) => clause.includes(d.text));
      const isSignOffOrGreeting =
        /^(?:hey|hi|hello|dear\b[^.!?]*|thanks|thank\s+you|best\s+regards|regards|cheers|warm\s+regards|sincerely|sent\s+from\s+my\s+iphone|i'm\b|i\s+am\b|my\s+name\s+is\b|this\s+is\b)/i.test(
          strippedParen
        ) ||
        /^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(strippedParen) ||
        /^\+?\d[\d\s()-]{6,}$/.test(strippedParen) ||
        strippedParen.length === 0;
      if (isSignOffOrGreeting && !clauseHasProjectInfo) {
        continue;
      }

      if (hasConditionalOrSoftObligation(clause)) {
        const cleanOpt = clause
          .replace(/[.!?]+$/, "")
          .replace(/^(?:we\s+could\s+also|maybe\s+add|ideally|if\s+possible|would\s+be\s+nice(?:\s+to\s+have)?|it'd\s+be\s+great\s+if|as\s+a\s+bonus)\s*/i, "")
          .trim();
        const optTitle =
          (cleanOpt || clause).charAt(0).toUpperCase() +
          (cleanOpt || clause).slice(1);
        openDecisions.push({
          id: `off-cond-${openDecisions.length + 1}`,
          title: optTitle.length > 52 ? `${optTitle.slice(0, 49)}…` : optTitle,
          statusLabel: "Proposed, not committed",
          kind: "unclear",
          quote: clause,
          enclosingSentence: sentence,
          explanation:
            "Framed as conditional or optional rather than a firm requirement.",
          suggestedQuestion: `Could you confirm whether you want ${optTitle.toLowerCase()} included in this phase?`,
          checksPassed: ["Span Exists", "Sentence Context", "Question Check"],
        });
        continue;
      }

      const cleanTitle = clause
        .replace(/[.!?]+$/, "")
        .replace(
          /^(?:we\s+)?(?:need|want|looking for|build|create)\s+(?:a|an)\s+/i,
          ""
        )
        .replace(/\b(?:modern|clean|sleek|slick|fresh|nice)\s+/gi, "")
        .trim();
      if (!cleanTitle) continue;
      const capitalized =
        cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1);

      // Fast exact/singularized check before invoking compromise NLP
      const normWords = capitalized
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !["also", "build", "add", "create", "for", "and", "the", "with"].includes(w))
        .map((w) => (w.endsWith("s") && w.length > 4 ? w.slice(0, -1) : w));
      const normPhrase = normWords.join(" ") || capitalized.toLowerCase();
      const fastDup = confirmedNounSets.some(
        (s) =>
          s.has(normPhrase) ||
          (normWords.length >= 2 &&
            s.has(`${normWords[0]} ${normWords[1]}`))
      );
      if (fastDup) continue;

      const singularNouns = (
        nlp(capitalized).nouns().toSingular().out("array") as string[]
      )
        .map((s) =>
          s
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, " ")
            .replace(/\s+/g, " ")
            .trim()
        )
        .filter((s) => s.length >= 3);
      const itemNounSet = new Set([
        normPhrase,
        ...(normWords.length >= 2 ? [`${normWords[0]} ${normWords[1]}`] : []),
        ...singularNouns,
      ]);
      const isDuplicateDeliverable = confirmedNounSets.some((existingSet) => {
        for (const n of itemNounSet) {
          if (existingSet.has(n)) return true;
        }
        return false;
      });
      if (isDuplicateDeliverable) continue;
      confirmedNounSets.push(itemNounSet);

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

  // Multi-currency budget extraction via MONEY_RE + normalizeMoney
  MONEY_RE.lastIndex = 0;
  let moneyMatch: RegExpExecArray | null;
  const seenMoney = new Set<string>();
  while ((moneyMatch = MONEY_RE.exec(rawText)) !== null) {
    const parsed = normalizeMoney(moneyMatch);
    if (!parsed || seenMoney.has(parsed.raw)) continue;
    seenMoney.add(parsed.raw);
    const alreadyInConfirmed = confirmed.some((c) =>
      `${c.title} ${c.quote ?? ""}`.includes(parsed.raw)
    );
    if (!alreadyInConfirmed) {
      confirmed.push({
        id: `off-money-${confirmed.length + 1}`,
        title: `Budget: ${parsed.raw} (${parsed.currency})`,
        detail: `“${parsed.raw}”`,
        quote: parsed.raw,
        enclosingSentence:
          sentences.find((s) => s.includes(parsed.raw)) ?? parsed.raw,
        explanation:
          "Explicit budget amount extracted deterministically in your browser.",
        checksPassed: ALL_CHECKS,
      });
    }
  }

  // Vertical missing slots locked to To be confirmed
  MONEY_RE.lastIndex = 0;
  const hasMoney = MONEY_RE.test(rawText);
  DELIVERABLE_COUNT_RE.lastIndex = 0;
  const hasDeliverableCount = DELIVERABLE_COUNT_RE.test(rawText);
  CLIENT_ASSET_RE.lastIndex = 0;
  const hasClientAsset = CLIENT_ASSET_RE.test(rawText);

  for (const slot of VERTICAL_SLOTS[resolvedType]) {
    const isCoveredByRule =
      (slot.id === "budget" && hasMoney) ||
      (slot.id === "pages" && hasDeliverableCount) ||
      (slot.id === "content" && hasClientAsset);
    if (!isCoveredByRule && !slot.cueRe.test(rawText)) {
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

  const junkKind = classifyJunk(rawText);
  const isNonProject = junkKind !== "project";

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
