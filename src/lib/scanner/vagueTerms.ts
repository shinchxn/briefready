import * as chrono from "chrono-node";
import {
  OPEN_ENDED_CLAUSES,
  ESCAPE_OPTIONALITY_CLAUSES,
  UNBOUNDED_ABSOLUTES,
} from "@/lib/rules/textRules";

export type VagueCategory = "scope" | "timeline" | "acceptance";

export const VAGUE_LEXICON: Record<VagueCategory, string[]> = {
  scope: [
    "modern",
    "clean",
    "simple",
    "user-friendly",
    "intuitive",
    "sleek",
    "slick",
    "scalable",
    "flexible",
    "nice",
    "good-looking",
    ...OPEN_ENDED_CLAUSES,
    ...ESCAPE_OPTIONALITY_CLAUSES,
    ...UNBOUNDED_ABSOLUTES,
  ],
  timeline: [
    "ASAP",
    "quickly",
    "soon",
    "urgent",
    "fast",
    "right away",
    "immediately",
  ],
  acceptance: [
    "complete",
    "professional",
    "polished",
    "high-quality",
    "production-ready",
    "seamless",
  ],
};

// Non-native English bias rule: exclude conversational hedges from vagueness flags.
export const EXCLUDED_HEDGES = new Set([
  "kind of",
  "maybe",
  "sort of",
  "perhaps",
]);

export interface HighlightSpan {
  start: number;
  end: number;
  text: string;
  kind: "vague" | "date" | "negation" | "question";
  category?: VagueCategory;
}

export interface VagueTermMatch {
  term: string;
  category: VagueCategory;
  span: [number, number];
  downgradedToNote: boolean;
  wordingNote?: string;
}

export interface ClientMessageScan {
  spans: HighlightSpan[];
  vagueTerms: VagueTermMatch[];
  vagueByCategory: Record<VagueCategory, string[]>;
  dates: { text: string; span: [number, number] }[];
  negations: { text: string; span: [number, number] }[];
  questions: { text: string; span: [number, number] }[];
  wordingNotes: string[];
}

// Context Guard: a scope vague word paired with a concrete qualifier in the next 45 chars
// or preceding 40 chars (e.g., "simple 1-page contact form", "a 1-page clean website") becomes a wordingNote.
const CONCRETE_QUALIFIER_RE =
  /^\s+(?:\d+[- ]?(?:page|step|screen|field|item|section|day|week|month)s?\b|(?:contact|login|signup|checkout|menu|pricing|about|home)\s+(?:form|page|flow|modal|section)\b)/i;

const BACKWARD_QUALIFIER_RE =
  /(?:\d+[- ]?(?:page|step|screen|field|item|section|day|week|month)s?|(?:contact|login|signup|checkout|menu|pricing|about|home))\s+$/i;

export const CONDITIONAL_LEXICON = [
  "would be nice",
  "if possible",
  "ideally",
  "we could also",
  "maybe add",
  "it'd be great if",
  "as a bonus",
] as const;

export const SOFT_OBLIGATION_RE = /\b(?:should|preferably)\b/i;
export const HARD_OBLIGATION_RE = /\b(?:must|needs?\s+to|required\s+to)\b/i;

export function hasConditionalOrSoftObligation(text: string): boolean {
  const lower = text.toLowerCase();
  if (CONDITIONAL_LEXICON.some((phrase) => lower.includes(phrase))) {
    return true;
  }
  return SOFT_OBLIGATION_RE.test(text) && !HARD_OBLIGATION_RE.test(text);
}

const NEGATION_LINE_RE =
  /\b(?:no|not|without|don't|dont|do not|never|skip|exclude|no need for)\b[^.!?]*/gi;

const INTERROGATIVE_START_RE =
  /^(?:can you|could we|could you|do you|would you|is it possible)\b/i;

export function scanClientMessage(text: string): ClientMessageScan {
  const spans: HighlightSpan[] = [];
  const vagueTerms: VagueTermMatch[] = [];
  const vagueByCategory: Record<VagueCategory, string[]> = {
    scope: [],
    timeline: [],
    acceptance: [],
  };
  const wordingNotes: string[] = [];

  // 1. Vague terms across 3 categories
  (Object.keys(VAGUE_LEXICON) as VagueCategory[]).forEach((category) => {
    for (const term of VAGUE_LEXICON[category]) {
      if (EXCLUDED_HEDGES.has(term.toLowerCase())) continue;
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b${escaped}\\b`, "gi");
      for (const match of text.matchAll(re)) {
        if (match.index === undefined) continue;
        const start = match.index;
        const end = start + match[0].length;
        const after = text.slice(end, end + 45);
        const before = text.slice(Math.max(0, start - 40), start);

        const isGuarded =
          category === "scope" &&
          (CONCRETE_QUALIFIER_RE.test(after) || BACKWARD_QUALIFIER_RE.test(before));

        if (isGuarded) {
          const note = `Wording note: “${match[0]}” is paired with a concrete qualifier; confirm visual expectations only if needed.`;
          wordingNotes.push(note);
          vagueTerms.push({
            term: match[0],
            category,
            span: [start, end],
            downgradedToNote: true,
            wordingNote: note,
          });
        } else {
          vagueByCategory[category].push(match[0]);
          vagueTerms.push({
            term: match[0],
            category,
            span: [start, end],
            downgradedToNote: false,
          });
          spans.push({
            start,
            end,
            text: match[0],
            kind: "vague",
            category,
          });
        }
      }
    }
  });

  // 2. Explicit dates via chrono-node
  const parsedDates = chrono.parse(text);
  const dates = parsedDates.map((d) => {
    const span: [number, number] = [d.index, d.index + d.text.length];
    spans.push({
      start: span[0],
      end: span[1],
      text: d.text,
      kind: "date",
    });
    return { text: d.text, span };
  });

  // 3. Explicit negations
  const negations: { text: string; span: [number, number] }[] = [];
  for (const match of text.matchAll(NEGATION_LINE_RE)) {
    if (match.index === undefined) continue;
    const trimmed = match[0].trim();
    const start = match.index;
    const end = start + trimmed.length;
    negations.push({ text: trimmed, span: [start, end] });
    spans.push({
      start,
      end,
      text: trimmed,
      kind: "negation",
    });
  }

  // 4. Tentative questions
  const questions: { text: string; span: [number, number] }[] = [];
  const sentenceRe = /[^.!?]+[.!?]?/g;
  for (const m of text.matchAll(sentenceRe)) {
    if (m.index === undefined) continue;
    const raw = m[0].trim();
    if (!raw) continue;
    if (raw.endsWith("?") || INTERROGATIVE_START_RE.test(raw)) {
      const start = m.index + m[0].indexOf(raw);
      const end = start + raw.length;
      questions.push({ text: raw, span: [start, end] });
      spans.push({
        start,
        end,
        text: raw,
        kind: "question",
      });
    }
  }

  spans.sort((a, b) => a.start - b.start);

  return {
    spans,
    vagueTerms,
    vagueByCategory,
    dates,
    negations,
    questions,
    wordingNotes,
  };
}
