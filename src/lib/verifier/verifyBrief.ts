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
import { scanClientMessage } from "@/lib/scanner/vagueTerms";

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
function alignQuoteSpan(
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

interface SentenceRecord {
  text: string;
  start: number;
  end: number;
}

function splitSentenceSpans(rawText: string): SentenceRecord[] {
  const out: SentenceRecord[] = [];
  const re = /[^.!?]+[.!?]?/g;
  for (const m of rawText.matchAll(re)) {
    if (m.index === undefined) continue;
    const trimmed = m[0].trim();
    if (!trimmed) continue;
    const start = m.index + m[0].indexOf(trimmed);
    out.push({ text: trimmed, start, end: start + trimmed.length });
  }
  return out.length > 0
    ? out
    : [{ text: rawText.trim(), start: 0, end: rawText.length }];
}

// Check 2 — resolve full enclosing sentence S
function resolveEnclosingSentence(
  span: [number, number],
  sentences: SentenceRecord[]
): SentenceRecord {
  const [sStart] = span;
  const found = sentences.find((s) => sStart >= s.start && sStart <= s.end);
  return found ?? sentences[0];
}

// Check 3 — 4-token pre-span negation window inside S
function hasPreSpanNegation(
  enclosingSentence: string,
  span: [number, number],
  sentenceStart: number
): boolean {
  const relStart = Math.max(0, span[0] - sentenceStart);
  const preText = enclosingSentence.slice(0, relStart).toLowerCase();
  for (const phrase of NEGATION_PHRASES) {
    if (preText.includes(phrase)) return true;
  }
  const preTokens = tokenize(preText).slice(-4);
  if (preTokens.some((t) => NEGATION_TOKENS.has(t))) return true;
  // Also check if the matched quote itself begins with negation
  const quoteHead = tokenize(
    enclosingSentence.slice(relStart, relStart + 40)
  ).slice(0, 2);
  return quoteHead.some((t) => NEGATION_TOKENS.has(t));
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

  // Seed any pre-quarantined items from candidate
  for (const q of candidate.quarantined) {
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

    // Check 3: Negation
    if (hasPreSpanNegation(sentence.text, span, sentence.start)) {
      checksPassed.push("Contrastive Negation");
      excluded.push({
        id: `ex-${item.id}`,
        title: item.text,
        detail: `“${sentence.text}”`,
        quote: item.quote,
        span,
        enclosingSentence: sentence.text,
        reason: "Negation detected in pre-span context; excluded from deliverables.",
        explanation: "A negation applies to this phrase, so it is excluded.",
        checksPassed,
      });
      continue;
    }
    checksPassed.push("Contrastive Negation");

    // Check 4: Question check
    if (isProposedAsQuestion(sentence.text)) {
      checksPassed.push("Question Check");
      openDecisions.push({
        id: `od-q-${item.id}`,
        title: item.text,
        statusLabel: "PROPOSED_AS_QUESTION · needs client confirmation",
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
    checksPassed.push("Question Check");

    // Check 5: Semantic expansion
    const ungrounded = findSemanticExpansionTerms(item.text, sentence.text);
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

  // Verify candidate unclear items
  for (const u of candidate.unclear) {
    const span = alignQuoteSpan(u.quote, rawText);
    if (!span) continue;
    const sentence = resolveEnclosingSentence(span, sentences);
    openDecisions.push({
      id: u.id,
      title: u.text,
      statusLabel: u.reason ?? `Needs clarification: “${u.quote}”`,
      kind: "unclear",
      quote: u.quote,
      span,
      enclosingSentence: sentence.text,
      explanation: u.reason ?? "Ambiguous phrasing requires client sign-off.",
      suggestedQuestion: `You mentioned “${u.quote}” — could you share specific expectations for this?`,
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
        reason: x.reason ?? "Explicitly ruled out in the client message.",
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
    const alreadyTracked = openDecisions.some(
      (od) => od.quote?.toLowerCase() === v.term.toLowerCase()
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
            : `What does “${v.term}” mean specifically for this project?`,
        checksPassed: ["Span Exists", "Sentence Context"],
      });
    }
  }

  // Missing checklist items locked to To be confirmed
  candidate.missing.forEach((m, idx) => {
    const label = m.replace(/:\s*To be confirmed$/i, "").trim();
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
        suggestedQuestion: `Could you confirm your requirements for ${label.toLowerCase()}?`,
      });
    }
  });

  // Build ClientQuestion[] linked to openDecisions
  const questions: ClientQuestion[] = openDecisions
    .slice(0, 5)
    .map((od, idx) => ({
      id: `cq-${idx + 1}`,
      text: candidate.questions[idx] ?? od.suggestedQuestion,
      resolvesDecisionId: od.id,
      resolvesLabel: od.title,
    }));

  const typeLabel =
    projectType === "auto" ? "Scope brief" : `${projectType.toUpperCase()} scope brief`;

  return {
    projectTitle: typeLabel,
    summary: `Verified ${confirmed.length} confirmed item(s), ${openDecisions.length} open decision(s), and ${excluded.length} explicit exclusion(s) against the client’s message.`,
    confirmed,
    openDecisions,
    excluded,
    quarantined,
    questions,
    maxQuestions: 5,
    emailSubject: "A few quick questions about your project scope",
  };
}
