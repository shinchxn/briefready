import nlp from "compromise";
import type { MaskReplacement } from "./types";
import { MONEY_RE } from "./rules/textRules";

// ============================================================================
// Teammates' UI / Pipeline Privacy Helpers (maskClientText & rehydrateText)
// ============================================================================

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?){2,4}\d{3,5}\b/g;
const URL_RE = /\bhttps?:\/\/[^\s/$.?#].[^\s]*\b/gi;
const CODENAME_RE = /\bProject\s+[A-Z][A-Za-z0-9_-]*\b/g;
const BUDGET_RE = new RegExp(MONEY_RE.source, "gi");
const HONORIFIC_NAME_RE =
  /\b(?:Dr|Mr|Mrs|Ms|Prof)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\b/g;
const PROPER_NOUN_RE =
  /\b(?:Northside Community Org|Apex Advisory|Hearthstone Bakery|Hearth & Crumb Bakery|Maya Lin)\b/g;

export interface MaskResult {
  maskedText: string;
  replacements: MaskReplacement[];
}

export function maskClientText(
  originalText: string,
  options: {
    maskBudgets: boolean;
    customPhrases: string[];
    removedIds: Set<string>;
  }
): MaskResult {
  let working = originalText;
  const replacements: MaskReplacement[] = [];

  const applyPattern = (
    regex: RegExp,
    prefix: string,
    source: MaskReplacement["source"],
    validator?: (match: string) => boolean
  ) => {
    let count = 0;
    working = working.replace(regex, (match) => {
      if (validator && !validator(match)) {
        return match;
      }
      count += 1;
      const placeholder = `${prefix}_${count}`;
      const id = `${prefix}-${count}-${match}`;
      if (options.removedIds.has(id)) {
        return match;
      }
      replacements.push({
        id,
        placeholder,
        original: match,
        source,
      });
      return placeholder;
    });
  };

  options.customPhrases.forEach((phrase, idx) => {
    const trimmed = phrase.trim();
    if (!trimmed) return;
    const id = `custom-${idx}-${trimmed}`;
    if (options.removedIds.has(id)) return;
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "gi");
    if (regex.test(working)) {
      const placeholder = `Custom_Term_${idx + 1}`;
      working = working.replace(regex, placeholder);
      replacements.push({
        id,
        placeholder,
        original: trimmed,
        source: "Your phrase",
      });
    }
  });

  applyPattern(EMAIL_RE, "Email", "Auto-detected");
  applyPattern(
    PHONE_RE,
    "Phone",
    "Auto-detected",
    (m) => m.replace(/\D/g, "").length >= 8
  );
  applyPattern(URL_RE, "URL", "Auto-detected");
  applyPattern(CODENAME_RE, "Project_Code", "Auto-detected");
  applyPattern(HONORIFIC_NAME_RE, "Person", "Auto-detected");
  applyPattern(PROPER_NOUN_RE, "Client", "Auto-detected");

  if (options.maskBudgets) {
    applyPattern(BUDGET_RE, "Budget", "Budget");
  }

  return { maskedText: working, replacements };
}

const RESIDUAL_PLACEHOLDER_RE =
  /\[?(?:Email|Phone|URL|Project_Code|Person|Client|Budget|Custom_Term)[_\s]\d+\]?/gi;

export function hasResidualPlaceholder(text: string): boolean {
  RESIDUAL_PLACEHOLDER_RE.lastIndex = 0;
  return RESIDUAL_PLACEHOLDER_RE.test(text);
}

export function stripResidualPlaceholders(text: string): string {
  return text
    .replace(RESIDUAL_PLACEHOLDER_RE, "[redacted]")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function rehydrateText(
  text: string,
  replacements: MaskReplacement[]
): string {
  let out = text;
  // Longest placeholder first so e.g. Person_10 replaces before Person_1
  const ordered = [...replacements].sort(
    (a, b) => b.placeholder.length - a.placeholder.length
  );
  for (const rep of ordered) {
    if (!rep.placeholder) continue;
    const escaped = rep.placeholder.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const driftPattern = escaped.replace(/_/g, "[_\\s]");
    const driftRe = new RegExp(`\\[?${driftPattern}\\]?`, "gi");
    out = out.replace(driftRe, rep.original);
  }
  return out;
}

// ============================================================================
// Offset-Tracked Stage 2 Context Masker & Rehydrator (maskText & unmaskResult)
// ============================================================================

export type PrivacyMode = "quick_ai" | "masked_ai" | "offline";
export type ProjectType = "website" | "app" | "design" | "copy" | "general";

export type MaskCategory =
  | "Organization"
  | "Person"
  | "Project"
  | "Email"
  | "Phone"
  | "URL"
  | "Budget"
  | "Location"
  | "Custom";

export interface MaskedReplacement {
  placeholder: string;
  category: MaskCategory;
  original: string;
  startOffset: number;
  endOffset: number;
}

export interface OffsetMaskResult {
  maskedText: string;
  replacements: MaskedReplacement[];
  activeTokens: string[];
}

const GREEK_TOKENS = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta"];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeForPrivacy(rawText: string): string {
  return rawText.replace(/[\u200B-\u200D\uFEFF]/g, "").normalize("NFKC");
}

export function maskText(
  rawText: string,
  extraPhrases: string[] = [],
  options: { maskBudget?: boolean } = {}
): OffsetMaskResult {
  const source = normalizeForPrivacy(rawText);
  const maskBudget = options.maskBudget !== false;

  interface CandidateSpan {
    startOffset: number;
    endOffset: number;
    original: string;
    category: MaskCategory;
  }

  const accepted: CandidateSpan[] = [];

  function overlapsExisting(start: number, end: number): boolean {
    return accepted.some((s) => start < s.endOffset && end > s.startOffset);
  }

  function addRegexMatches(
    regex: RegExp,
    category: MaskCategory,
    trimPunctuation = false
  ): void {
    const flags = regex.flags.includes("g") ? regex.flags : `${regex.flags}g`;
    const globalRegex = new RegExp(regex.source, flags);

    for (const match of source.matchAll(globalRegex)) {
      if (match.index === undefined) continue;
      let original = match[0];
      let start = match.index;

      if (trimPunctuation) {
        const leadingTrim =
          original.length - original.replace(/^[\s"'`]+/, "").length;
        start += leadingTrim;
        original = original.replace(/^[\s"'`]+|[\s"'`,;:!?]+$/g, "");
      }

      const end = start + original.length;
      if (original.length < 2 || overlapsExisting(start, end)) continue;
      accepted.push({ startOffset: start, endOffset: end, original, category });
    }
  }

  function addPhraseMatches(
    phraseRaw: string,
    category: MaskCategory,
    useWordBoundary = true
  ): void {
    const cleaned = phraseRaw.replace(/^[\s"'`]+|[\s"'`,;:!?]+$/g, "").trim();
    if (cleaned.length < 2) return;

    const escaped = escapeRegex(cleaned);
    const pattern = useWordBoundary
      ? new RegExp(`(?<!\\w)${escaped}(?!\\w)`, "g")
      : new RegExp(escaped, "g");

    addRegexMatches(pattern, category, false);
  }

  const sortedExtras = [...extraPhrases]
    .map((p) => normalizeForPrivacy(p).trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  for (const phrase of sortedExtras) {
    addPhraseMatches(phrase, "Custom", true);
  }

  addRegexMatches(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "Email");
  addRegexMatches(/\bhttps?:\/\/[^\s,<>()]+/gi, "URL");
  addRegexMatches(/\+?\d[\d\s().-]{6,18}\d/g, "Phone");

  if (maskBudget) {
    addRegexMatches(
      /(?:[$€£₹]|USD|INR|EUR|GBP)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:k|K|m|M|b|B|L|Cr|Lakh|Lakhs))?\b/g,
      "Budget"
    );
  }

  addRegexMatches(
    /\b(?:Project|Codename)\s+[A-Z][A-Za-z0-9]*(?:\s+[A-Z][A-Za-z0-9]*){0,2}\b/g,
    "Project"
  );

  addRegexMatches(
    /\b(?:Dr|Mr|Mrs|Ms|Prof)\.\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/g,
    "Person"
  );
  const doc = nlp(source);
  const nlpPeople = (doc.people().out("array") as string[]).sort(
    (a, b) => b.length - a.length
  );
  for (const person of nlpPeople) {
    addPhraseMatches(person, "Person", true);
  }

  const nlpOrgs = (doc.organizations().out("array") as string[]).sort(
    (a, b) => b.length - a.length
  );
  for (const org of nlpOrgs) {
    addPhraseMatches(org, "Organization", true);
  }
  addRegexMatches(
    /\b(?:[A-Z][A-Za-z0-9&.-]+\s+){1,3}(?:Pvt\s+Ltd|Inc|LLC|Ltd|Corp|Corporation|GmbH|Oncology|Health|Clinic|Hospital|Labs|Technologies|Systems|Solutions|Studio|Agency|Group|University|Foundation)\b/g,
    "Organization"
  );

  accepted.sort((a, b) => a.startOffset - b.startOffset);

  const counters: Record<MaskCategory, number> = {
    Organization: 0,
    Person: 0,
    Project: 0,
    Email: 0,
    Phone: 0,
    URL: 0,
    Budget: 0,
    Location: 0,
    Custom: 0,
  };
  const assignedToken = new Map<string, string>();

  function getToken(category: MaskCategory, original: string): string {
    const key = `${category}::${original}`;
    const existing = assignedToken.get(key);
    if (existing) return existing;

    const idx = counters[category]++;
    let token: string;
    switch (category) {
      case "Organization":
        token = `Organization_${String.fromCharCode(65 + idx)}`;
        break;
      case "Project":
        token = `Project_${GREEK_TOKENS[idx] ?? idx + 1}`;
        break;
      case "Person":
        token = `Stakeholder_${idx + 1}`;
        break;
      case "Email":
        token = `Email_${idx + 1}`;
        break;
      case "Phone":
        token = `Phone_${idx + 1}`;
        break;
      case "URL":
        token = `Url_${idx + 1}`;
        break;
      case "Budget":
        token = `Budget_${idx + 1}`;
        break;
      case "Location":
        token = `Location_${idx + 1}`;
        break;
      case "Custom":
        token = `Confidential_Term_${idx + 1}`;
        break;
    }
    assignedToken.set(key, token);
    return token;
  }

  const replacements: MaskedReplacement[] = accepted.map((span) => ({
    placeholder: getToken(span.category, span.original),
    category: span.category,
    original: span.original,
    startOffset: span.startOffset,
    endOffset: span.endOffset,
  }));

  let cursor = 0;
  let maskedText = "";
  for (const r of replacements) {
    maskedText += source.slice(cursor, r.startOffset) + r.placeholder;
    cursor = r.endOffset;
  }
  maskedText += source.slice(cursor);

  const activeTokens = Array.from(new Set(replacements.map((r) => r.placeholder)));

  return { maskedText, replacements, activeTokens };
}

function restoreText(
  value: string,
  tokenPairs: Array<[string, string]>
): string {
  let out = value;
  for (const [placeholder, original] of tokenPairs) {
    const pattern = new RegExp(`(?<!\\w)${escapeRegex(placeholder)}(?!\\w)`, "g");
    out = out.replace(pattern, () => original);
  }
  return out;
}

function restoreAny<T>(value: T, tokenPairs: Array<[string, string]>): T {
  if (typeof value === "string") {
    return restoreText(value, tokenPairs) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => restoreAny(item, tokenPairs)) as T;
  }
  if (value && typeof value === "object") {
    const cloned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      cloned[k] = restoreAny(v, tokenPairs);
    }
    return cloned as T;
  }
  return value;
}

export function unmaskResult<T>(
  result: T,
  replacements: MaskedReplacement[]
): T {
  if (replacements.length === 0) return result;

  const uniquePairs = new Map<string, string>();
  for (const r of replacements) {
    uniquePairs.set(r.placeholder, r.original);
  }

  const sortedPairs = Array.from(uniquePairs.entries()).sort(
    ([a], [b]) => b.length - a.length
  );

  return restoreAny(result, sortedPairs);
}