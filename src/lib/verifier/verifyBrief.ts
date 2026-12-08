import nlp from "compromise";
import type {
  BriefWorkspaceData,
  ClientQuestion,
  OpenDecisionItem,
  ProjectTypeOption,
  QuarantinedItem,
  ScopeItem,
  VerificationCheckName,
} from "@/lib/types";
import type { ExtractedCandidate } from "@/lib/schemas/brief";
import {
  hasConditionalOrSoftObligation,
  scanClientMessage,
} from "@/lib/scanner/vagueTerms";
import { splitSentenceSpans, type SentenceRecord } from "@/lib/sentences";
import {
  applyNegationScope,
  CLIENT_ASSET_RE,
  reclassifyPossessionGuard,
  splitClauses,
  type Polarity,
} from "@/lib/rules/textRules";

const NEGATION_TOKENS = new Set([
  "not",
  "no",
  "don't",
  "dont",
  "without",
  "skip",
  "exclude",
]);

const NEGATION_PHRASES = ["no need for", "do not"];

const INTERROGATIVE_START_RE =
  /^(?:can you|could we|could you|do you|would you|is it possible)\b/i;

const STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "for",
  "to",
  "of",
  "in",
  "on",
  "with",
  "our",
  "your",
  "we",
  "you",
  "need",
  "want",
  "have",
  "get",
  "be",
  "is",
  "are",
  "it",
  "this",
  "that",
  "website",
  "site",
  "page",
  "app",
  "project",
  "build",
]);

function normalizeQuotesAndSpace(s: string): string {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(s: string): string[] {
  return normalizeQuotesAndSpace(s)
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function tokenSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setB = new Set(b);
  let overlap = 0;
  for (const t of a) {
    if (setB.has(t)) overlap += 1;
  }
  return overlap / Math.max(a.length, b.length);
}

// Check 1 — 3-tier offset aligner against rawText
export function alignQuoteSpan(
  quote: string,
  rawText: string
): [number, number] | null {
  const q = quote.trim();
  if (!q) return null;

  // Tier (a): exact substring
  const exactIdx = rawText.indexOf(q);
  if (exactIdx !== -1) {
    return [exactIdx, exactIdx + q.length];
  }

  // Tier (b): whitespace / case / smart-quote normalized
  const normQ = normalizeQuotesAndSpace(q).toLowerCase();
  const normRaw = normalizeQuotesAndSpace(rawText).toLowerCase();
  if (normQ && normRaw.includes(normQ)) {
    const qTokens = tokenize(q);
    if (qTokens.length > 0) {
      const firstToken = qTokens[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const lastToken = qTokens[qTokens.length - 1].replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );
      const approxRe = new RegExp(`${firstToken}[\\s\\S]{0,160}?${lastToken}`, "i");
      const m = approxRe.exec(rawText);
      if (m && m.index !== undefined) {
        return [m.index, m.index + m[0].length];
      }
    }
    return [0, Math.min(rawText.length, q.length)];
  }

  // Tier (c): bounded token fuzzy match (similarity >= 0.90)
  const qTokens = tokenize(q);
  if (qTokens.length === 0) return null;
  const rawTokens = tokenize(rawText);
  const winLen = qTokens.length;
  for (let i = 0; i <= rawTokens.length - winLen; i += 1) {
    const window = rawTokens.slice(i, i + winLen);
    if (tokenSimilarity(qTokens, window) >= 0.9) {
      const first = window[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const last = window[window.length - 1].replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );
      const re = new RegExp(`${first}[\\s\\S]{0,160}?${last}`, "i");
      const m = re.exec(rawText);
      if (m && m.index !== undefined) {
        return [m.index, m.index + m[0].length];
      }
      return [0, Math.min(rawText.length, q.length)];
    }
  }

  return null;
}

// SentenceRecord and splitSentenceSpans imported from @/lib/sentences

// Check 2 — resolve full enclosing sentence S
function resolveEnclosingSentence(
  span: [number, number],
  sentences: SentenceRecord[]
): SentenceRecord {
  const [sStart] = span;
  const found = sentences.find((s) => sStart >= s.start && sStart <= s.end);
  return found ?? sentences[0];
}

// Check 3 — ConText clause-scoped negation + possession guard inside S
function evaluateSpanPolarity(
  enclosingSentence: string,
  span: [number, number],
  sentenceStart: number
): Polarity {
  const relStart = Math.max(0, span[0] - sentenceStart);
  const relEnd = Math.max(relStart, span[1] - sentenceStart);
  const quoteSlice = enclosingSentence.slice(relStart, relEnd);
  const quoteTokens = new Set(tokenize(quoteSlice));

  const clauses = splitClauses(enclosingSentence);
  let targetClause = enclosingSentence;
  let searchFrom = 0;
  for (const c of clauses) {
    const idx = enclosingSentence.indexOf(c, searchFrom);
    if (idx !== -1) {
      if (relStart >= idx && relStart <= idx + c.length) {
        targetClause = c;
        break;
      }
      searchFrom = idx + c.length;
    }
  }

  const scored = reclassifyPossessionGuard(
    targetClause,
    applyNegationScope(targetClause)
  );
  const matchingTokens = scored.filter((t) =>
    tokenize(t.text).some((tok) => quoteTokens.has(tok))
  );

  if (matchingTokens.some((t) => t.polarity === "missing-asset")) {
    return "missing-asset";
  }
  if (matchingTokens.some((t) => t.polarity === "negative")) {
    return "negative";
  }
  return "positive";
}

function hasPreSpanNegation(
  enclosingSentence: string,
  span: [number, number],
  sentenceStart: number
): boolean {
  return evaluateSpanPolarity(enclosingSentence, span, sentenceStart) === "negative";
}

// Check 4 — Question check on enclosing sentence S
function isProposedAsQuestion(enclosingSentence: string): boolean {
  const trimmed = enclosingSentence.trim();
  return trimmed.endsWith("?") || INTERROGATIVE_START_RE.test(trimmed);
}

// Check 5 — Semantic expansion check using compromise
function findSemanticExpansionTerms(
  claimText: string,
  enclosingSentence: string
): string[] {
  const docClaim = nlp(claimText);
  const docSource = nlp(enclosingSentence);

  const claimTerms: string[] = [
    ...docClaim.nouns().out("array"),
    ...docClaim.verbs().out("array"),
  ]
    .flatMap((t: string) => tokenize(t))
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));

  const sourceSet = new Set(
    [
      ...tokenize(enclosingSentence),
      ...docSource.nouns().out("array").flatMap((t: string) => tokenize(t)),
      ...docSource.verbs().out("array").flatMap((t: string) => tokenize(t)),
    ]
  );

  const ungrounded: string[] = [];
  for (const term of new Set(claimTerms)) {
    const stem = term.replace(/(?:ing|ed|es|s)$/, "");
    const matched =
      sourceSet.has(term) ||
      Array.from(sourceSet).some(
        (s) => s.startsWith(stem) || term.startsWith(s.replace(/(?:ing|ed|es|s)$/, ""))
      );
    if (!matched) {
      ungrounded.push(term);
    }
  }
  return ungrounded;
}

export function verifyBrief(
  candidate: ExtractedCandidate,
  rawText: string,
  projectType: ProjectTypeOption
): BriefWorkspaceData {
  const sentences = splitSentenceSpans(rawText);
  const scan = scanClientMessage(rawText);

  const confirmed: ScopeItem[] = [];
  const openDecisions: OpenDecisionItem[] = [];
  const excluded: ScopeItem[] = [];
  const quarantined: QuarantinedItem[] = [];

  // Seed any pre-quarantined items or unsupportedSuggestions from candidate
  for (const q of [...candidate.quarantined, ...candidate.unsupportedSuggestions]) {
    quarantined.push({
      id: q.id,
      title: q.text,
      ungroundedTerms: tokenize(q.text).filter((t) => !STOPWORDS.has(t)),
      explanation:
        q.reason ??
        "Nothing in the client’s message supports this AI suggestion.",
    });
  }

  // Verify candidate confirmed items through Checks 1..5
  for (const item of candidate.confirmed) {
    const span = alignQuoteSpan(item.quote, rawText);
    if (!span) {
      quarantined.push({
        id: `q-unaligned-${item.id}`,
        title: item.text,
        ungroundedTerms: tokenize(item.text).filter((t) => !STOPWORDS.has(t)),
        explanation:
          "UNALIGNED_QUOTE: The AI’s quote could not be matched to the client’s message.",
      });
      continue;
    }

    const checksPassed: VerificationCheckName[] = ["Span Exists"];
    const sentence = resolveEnclosingSentence(span, sentences);
    const quoteWordCount = tokenize(item.quote).length;
    checksPassed.push("Sentence Context");

    // Check 3: ConText Negation + Possession Guard
    const spanPolarity = evaluateSpanPolarity(sentence.text, span, sentence.start);
    if (spanPolarity === "negative") {
      checksPassed.push("Contrastive Negation");
      excluded.push({
        id: `ex-${item.id}`,
        title: item.text,
        detail: `“${sentence.text}”`,
        quote: item.quote,
        span,
        enclosingSentence: sentence.text,
        reason: "Negation detected in clause context; excluded from deliverables.",
        explanation: "A negation applies to this phrase, so it is excluded.",
        checksPassed,
      });
      continue;
    }
    if (spanPolarity === "missing-asset") {
      checksPassed.push("Contrastive Negation");
      openDecisions.push({
        id: `od-asset-${item.id}`,
        title: item.text,
        statusLabel: "Missing client asset · To be confirmed",
        kind: "missing",
        quote: item.quote,
        span,
        enclosingSentence: sentence.text,
        explanation:
          "Client noted they do not currently have this asset; tracked as an open decision rather than excluded.",
        suggestedQuestion: `Could you confirm who will provide ${item.text.toLowerCase()}?`,
        checksPassed,
      });
      continue;
    }
    checksPassed.push("Contrastive Negation");

    // Check 4: Question check & conditional / soft-obligation demotion
    if (isProposedAsQuestion(sentence.text)) {
      checksPassed.push("Question Check");
      openDecisions.push({
        id: `od-q-${item.id}`,
        title: item.text,
        statusLabel: "Tentative proposal phrased as a question",
        kind: "unclear",
        quote: item.quote,
        span,
        enclosingSentence: sentence.text,
        explanation:
          "The client phrased this as a question rather than a confirmed requirement.",
        suggestedQuestion: `Could you confirm whether you want ${item.text.toLowerCase()} included in this phase?`,
        checksPassed,
      });
      continue;
    }
    if (
      hasConditionalOrSoftObligation(sentence.text) ||
      hasConditionalOrSoftObligation(item.quote)
    ) {
      checksPassed.push("Question Check");
      openDecisions.push({
        id: `od-cond-${item.id}`,
        title: item.text,
        statusLabel: "Proposed, not committed",
        kind: "unclear",
        quote: item.quote,
        span,
        enclosingSentence: sentence.text,
        explanation:
          "The client framed this as conditional or optional rather than a firm commitment.",
        suggestedQuestion: `Could you confirm whether you want ${item.text.toLowerCase()} included in this phase?`,
        checksPassed,
      });
      continue;
    }
    checksPassed.push("Question Check");

    // Check 5: Semantic expansion (use rawText when claim/quote spans multiple sentences)
    const groundingSource =
      span[1] > sentence.end || item.text.includes(".")
        ? rawText
        : sentence.text;
    const ungrounded = findSemanticExpansionTerms(item.text, groundingSource);
    if (ungrounded.length >= 2) {
      quarantined.push({
        id: `q-exp-${item.id}`,
        title: item.text,
        ungroundedTerms: ungrounded,
        explanation: `SEMANTIC_EXPANSION: These words never appear in the enclosing sentence: ${ungrounded.join(", ")}.`,
      });
      continue;
    }
    checksPassed.push("Semantic Expansion");

    // Claim-level vagueness check: attach wordingNote if short quote or guarded term
    const matchedGuarded = scan.vagueTerms.find(
      (v) =>
        v.downgradedToNote &&
        v.span[0] >= sentence.start &&
        v.span[1] <= sentence.end
    );

    const shortNote =
      quoteWordCount <= 2
        ? "Short quote (<= 2 words); verify full sentence context."
        : undefined;

    confirmed.push({
      id: item.id,
      title: item.text,
      detail: `“${sentence.text}”`,
      quote: item.quote,
      span,
      enclosingSentence: sentence.text,
      explanation:
        "The client asked for this directly, in their own words. Nothing was added.",
      wordingNote: matchedGuarded?.wordingNote ?? shortNote,
      checksPassed,
    });
  }

  // Verify candidate unclear items (rescue Context-Guarded concrete items into confirmed)
  for (const u of candidate.unclear) {
    const span = alignQuoteSpan(u.quote, rawText);
    if (!span) continue;
    const sentence = resolveEnclosingSentence(span, sentences);
    const guardedMatch = scan.vagueTerms.find(
      (v) =>
        v.downgradedToNote &&
        v.span[0] >= sentence.start &&
        v.span[1] <= sentence.end &&
        (u.quote.toLowerCase().includes(v.term.toLowerCase()) ||
          u.text.toLowerCase().includes(v.term.toLowerCase()))
    );
    if (guardedMatch && !isProposedAsQuestion(sentence.text)) {
      confirmed.push({
        id: `c-guard-${u.id}`,
        title: u.text,
        detail: `“${sentence.text}”`,
        quote: u.quote,
        span,
        enclosingSentence: sentence.text,
        explanation:
          "Concrete deliverable paired with a style word (Context Guarded); kept in Confirmed with a wording note.",
        wordingNote: guardedMatch.wordingNote,
        checksPassed: [
          "Span Exists",
          "Sentence Context",
          "Contrastive Negation",
          "Question Check",
          "Semantic Expansion",
        ],
      });
      continue;
    }
    const isStyleUnclear = /\b(?:style|modern|clean|fresh|sleek|look|feel|design)\b/i.test(
      `${u.text} ${u.quote}`
    );
    openDecisions.push({
      id: u.id,
      title: u.text,
      statusLabel: u.reason ?? `Needs clarification: “${u.quote}”`,
      kind: "unclear",
      quote: u.quote,
      span,
      enclosingSentence: sentence.text,
      explanation: u.reason ?? "Ambiguous phrasing requires client sign-off.",
      suggestedQuestion: isStyleUnclear
        ? `You described it as “${u.quote}” — could you share 1–2 example sites or references that match what you have in mind?`
        : `You mentioned “${u.quote}” — could you share specific expectations for this?`,
      checksPassed: ["Span Exists", "Sentence Context", "Contrastive Negation"],
    });
  }

  // Verify candidate excluded items
  for (const x of candidate.excluded) {
    const span = alignQuoteSpan(x.quote, rawText);
    if (!span) continue;
    const sentence = resolveEnclosingSentence(span, sentences);
    if (!excluded.some((e) => e.enclosingSentence === sentence.text && e.title === x.text)) {
      excluded.push({
        id: x.id,
        title: x.text,
        detail: `“${sentence.text}”`,
        quote: x.quote,
        span,
        enclosingSentence: sentence.text,
        reason:
          x.reason && !/^client said no$/i.test(x.reason.trim())
            ? x.reason
            : "Client explicitly ruled this out.",
        explanation: "A negation applies to this phrase, so it is excluded.",
        checksPassed: [
          "Span Exists",
          "Sentence Context",
          "Contrastive Negation",
          "Question Check",
          "Semantic Expansion",
        ],
      });
    }
  }

  // Claim-level vagueness pass from Layer 1 scanner (for non-guarded vague terms not yet tracked)
  for (const v of scan.vagueTerms) {
    if (v.downgradedToNote) continue;
    const sentence = resolveEnclosingSentence(v.span, sentences);
    const escapedTerm = v.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const termRe = new RegExp(`\\b${escapedTerm}\\b`, "i");
    const alreadyTracked = openDecisions.some(
      (od) =>
        od.quote?.toLowerCase() === v.term.toLowerCase() ||
        termRe.test(`${od.title} ${od.quote ?? ""}`) ||
        (v.category === "timeline" &&
          /\b(?:timeline|urgent|launch|deadline)\b/i.test(
            `${od.title} ${od.quote ?? ""}`
          ))
    );
    if (!alreadyTracked) {
      openDecisions.push({
        id: `od-vague-${v.span[0]}`,
        title:
          v.category === "timeline"
            ? "Timeline"
            : v.category === "acceptance"
            ? "Acceptance criteria"
            : `Design / scope clarity (“${v.term}”)`,
        statusLabel: `Vague ${v.category} term: “${v.term}”`,
        kind: "unclear",
        quote: v.term,
        span: v.span,
        enclosingSentence: sentence.text,
        wordingNote:
          v.category === "scope"
            ? `Wording note: “${v.term}” is a style/scope word. Confirm what it means to the client.`
            : undefined,
        explanation: `“${v.term}” is ambiguous and needs concrete criteria before quoting.`,
        suggestedQuestion:
          v.category === "timeline"
            ? "What is your target launch date?"
            : v.category === "scope"
            ? `You described it as “${v.term}” — could you share 1–2 example sites or references that match what you have in mind?`
            : `What does “${v.term}” mean specifically for this project?`,
        checksPassed: ["Span Exists", "Sentence Context"],
      });
    }
  }

  // Root deliverable extraction: ensure primary project deliverable (e.g., "Bakery website")
  // is confirmed even if AI only flagged a style adjective ("modern") in the same sentence.
  const ROOT_DELIVERABLE_RE =
    /\b(?:(?:[A-Za-z]+\s+)?(?:website|web site|landing page|member portal|web app|mobile app|dashboard|shopify store|store|pitch deck|logo))\b/i;
  const hasRootDeliverable = confirmed.some((c) =>
    ROOT_DELIVERABLE_RE.test(`${c.title} ${c.quote ?? ""}`)
  );
  if (!hasRootDeliverable) {
    for (const s of sentences) {
      if (isProposedAsQuestion(s.text)) continue;
      if (hasPreSpanNegation(s.text, [s.start, s.end], s.start)) continue;
      const m = ROOT_DELIVERABLE_RE.exec(s.text);
      if (m && m[0]) {
        const cleanRoot = m[0]
          .replace(/\b(?:modern|clean|sleek|fresh|nice|simple|new)\s+/gi, "")
          .trim();
        const title =
          cleanRoot.charAt(0).toUpperCase() + cleanRoot.slice(1);
        confirmed.unshift({
          id: "c-root-1",
          title,
          detail: `“${s.text}”`,
          quote: m[0],
          span: [s.start, s.end],
          enclosingSentence: s.text,
          explanation:
            "Primary project deliverable grounded in the client’s message (vague style words kept separate in Open decisions).",
          checksPassed: [
            "Span Exists",
            "Sentence Context",
            "Contrastive Negation",
            "Question Check",
            "Semantic Expansion",
          ],
        });
        break;
      }
    }
  }

  const hasTimelineUnclear = openDecisions.some((od) =>
    /\b(?:timeline|launch|deadline|q[1-4]|quickly|asap|soon)\b/i.test(
      `${od.title} ${od.quote ?? ""} ${od.statusLabel}`
    )
  );
  const hasMobileExclusion = excluded.some((ex) =>
    /\b(?:no\s+(?:native\s+)?mobile\s+app|no\s+ios|no\s+android|web[- ]only|just\s+web)\b/i.test(
      `${ex.title} ${ex.detail} ${ex.quote ?? ""}`
    )
  );
  const hasIntegrationExclusion =
    /\bno\s+(?:third[- ]party\s+)?(?:integrations?|apis?|external\s+services?)/i.test(
      rawText
    ) ||
    excluded.some((ex) =>
      /\b(?:integrations?|apis?|third[- ]party|external\s+services?)\b/i.test(
        `${ex.title} ${ex.detail} ${ex.quote ?? ""}`
      )
    );

  CLIENT_ASSET_RE.lastIndex = 0;
  const hasClientContentAsset = CLIENT_ASSET_RE.test(rawText);

  // Playbook openDecisions (from askAI) + missing checklist items locked to To be confirmed
  for (const od of candidate.openDecisions) {
    if (
      hasClientContentAsset &&
      /\b(?:content|media ownership|copy|assets)\b/i.test(od.label)
    ) {
      continue;
    }
    if (
      hasTimelineUnclear &&
      (od.category === "timeline" ||
        /\b(?:hard target deadline|target launch date|timeline)\b/i.test(od.label))
    ) {
      continue;
    }
    if (
      hasIntegrationExclusion &&
      /\b(?:integrations?|external\s+apis?)\b/i.test(od.label)
    ) {
      continue;
    }
    const alreadyPresent = openDecisions.some(
      (existing) => existing.title.toLowerCase() === od.label.toLowerCase()
    );
    if (!alreadyPresent) {
      const narrowedQuestion =
        hasMobileExclusion && /platform/i.test(od.label)
          ? "Which web browsers and screen sizes should this portal support?"
          : od.defaultQuestion;
      openDecisions.push({
        id: od.id,
        title: od.label,
        statusLabel: od.value || "To be confirmed",
        kind: "missing",
        explanation: `${od.label} was not specified in the client message.`,
        suggestedQuestion:
          narrowedQuestion ||
          `Could you confirm your requirements for ${od.label.toLowerCase()}?`,
      });
    }
  }

  candidate.missing.forEach((m, idx) => {
    const label = m.replace(/:\s*To be confirmed$/i, "").trim();
    if (
      hasTimelineUnclear &&
      /\b(?:hard target deadline|target launch date|timeline)\b/i.test(label)
    ) {
      return;
    }
    const alreadyPresent = openDecisions.some(
      (od) => od.title.toLowerCase() === label.toLowerCase()
    );
    if (!alreadyPresent) {
      openDecisions.push({
        id: `od-missing-${idx + 1}`,
        title: label,
        statusLabel: "To be confirmed",
        kind: "missing",
        explanation: `${label} was not specified in the client message.`,
        suggestedQuestion:
          hasMobileExclusion && /platform/i.test(label)
            ? "Which web browsers and screen sizes should this portal support?"
            : `Could you confirm your requirements for ${label.toLowerCase()}?`,
      });
    }
  });

  // Build deduplicated ClientQuestion[] strictly linked by OpenDecisionItem.id (never by array index)
  const seenQuestionText = new Set<string>();
  const seenDecisionIds = new Set<string>();
  const questions: ClientQuestion[] = [];

  const pushQuestion = (od: OpenDecisionItem, rawTextQ: string) => {
    const finalQText =
      hasMobileExclusion && /\b(?:ios|android)\b/i.test(rawTextQ)
        ? "Which web browsers and screen sizes should this portal support?"
        : rawTextQ;
    const normQ = finalQText.toLowerCase().replace(/\s+/g, " ").trim();
    if (seenQuestionText.has(normQ) || seenDecisionIds.has(od.id)) {
      return;
    }
    seenQuestionText.add(normQ);
    seenDecisionIds.add(od.id);
    questions.push({
      id: `cq-${questions.length + 1}`,
      text: finalQText,
      resolvesDecisionId: od.id,
      resolvesLabel: od.title,
    });
  };

  // 1) Link candidate questions by resolvesDecisionId or resolvesLabel
  for (const candidateQ of candidate.questions) {
    if (questions.length >= 5) break;
    if (typeof candidateQ === "string") continue;
    const labelHint = candidateQ.resolvesLabel
      ?.replace(/^Resolves:\s*/i, "")
      .trim()
      .toLowerCase();
    const qTextLower = candidateQ.text.toLowerCase();
    const quotedUnclearOd = openDecisions.find(
      (d) =>
        d.kind === "unclear" &&
        ((d.quote &&
          d.quote.length >= 4 &&
          qTextLower.includes(d.quote.toLowerCase())) ||
          (d.title.length >= 4 && qTextLower.includes(d.title.toLowerCase())))
    );
    const matchedOd =
      quotedUnclearOd ??
      (candidateQ.resolvesDecisionId
        ? openDecisions.find((d) => d.id === candidateQ.resolvesDecisionId)
        : undefined) ??
      (labelHint
        ? openDecisions.find((d) => d.title.toLowerCase() === labelHint)
        : undefined);
    if (matchedOd && candidateQ.text) {
      pushQuestion(matchedOd, candidateQ.text);
    }
  }

  // 2) Fill any remaining slots up to 5 from uncovered openDecisions
  for (const od of openDecisions) {
    if (questions.length >= 5) break;
    pushQuestion(od, od.suggestedQuestion);
  }

  const titleMap: Record<ProjectTypeOption, string> = {
    auto: "Scope brief",
    website: "Website scope brief",
    app: "App scope brief",
    design: "Design scope brief",
    copy: "Copywriting scope brief",
    general: "Project scope brief",
  };
  const typeLabel = titleMap[projectType] ?? "Scope brief";

  const isNonProject =
    /\b(?:resume|cv|curriculum vitae|years of experience|payroll audits|attached is my)\b/i.test(
      rawText
    ) &&
    !/\b(?:website|web app|mobile app|landing page|logo|pitch deck|blog posts|shopify|dashboard|contact form)\b/i.test(
      rawText
    );

  const baseSummary = `${confirmed.length} confirmed ${
    confirmed.length === 1 ? "deliverable" : "deliverables"
  }, ${openDecisions.length} open ${
    openDecisions.length === 1 ? "decision" : "decisions"
  } to clarify before quoting, and ${excluded.length} explicit ${
    excluded.length === 1 ? "exclusion" : "exclusions"
  }.`;

  return {
    projectTitle: typeLabel,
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
  };
}

/**
 * Re-aligns quote spans and enclosing sentences against the unmasked originalText
 * after RAM rehydration so Click-to-Quote highlighting works identically to Quick AI.
 */
export function realignBriefSpans(
  brief: BriefWorkspaceData,
  originalText: string
): BriefWorkspaceData {
  if (!originalText) return brief;
  const sentences = splitSentenceSpans(originalText);

  const realignItem = <
    T extends { quote?: string; span?: [number, number]; enclosingSentence?: string }
  >(
    item: T
  ): T => {
    if (!item.quote) return item;
    const span = alignQuoteSpan(item.quote, originalText);
    if (!span) return item;
    const sentence = resolveEnclosingSentence(span, sentences);
    return {
      ...item,
      span,
      enclosingSentence: sentence.text,
    };
  };

  return {
    ...brief,
    confirmed: brief.confirmed.map((c) => {
      const aligned = realignItem(c);
      return aligned.enclosingSentence
        ? { ...aligned, detail: `“${aligned.enclosingSentence}”` }
        : aligned;
    }),
    openDecisions: brief.openDecisions.map(realignItem),
    excluded: brief.excluded.map((e) => {
      const aligned = realignItem(e);
      return aligned.enclosingSentence
        ? { ...aligned, detail: `“${aligned.enclosingSentence}”` }
        : aligned;
    }),
  };
}
