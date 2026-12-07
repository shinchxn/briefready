import nlp from "compromise";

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

export interface MaskResult {
  maskedText: string;
  replacements: MaskedReplacement[];
  activeTokens: string[];
}

const GREEK_TOKENS = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta"];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeForPrivacy(rawText: string): string {
  // Strip invisible zero-width characters, then apply Unicode NFKC normalization
  return rawText.replace(/[\u200B-\u200D\uFEFF]/g, "").normalize("NFKC");
}

/**
 * Masks sensitive entities with type-preserving tokens and exact non-overlapping UTF-16 offsets.
 */
export function maskText(
  rawText: string,
  extraPhrases: string[] = [],
  options: { maskBudget?: boolean } = {}
): MaskResult {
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
        const leadingTrim = original.length - original.replace(/^[\s"'`]+/, "").length;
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

  // 1. Custom phrases from user (longest first)
  const sortedExtras = [...extraPhrases]
    .map((p) => normalizeForPrivacy(p).trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  for (const phrase of sortedExtras) {
    addPhraseMatches(phrase, "Custom", true);
  }

  // 2. Emails, URLs, Phone numbers (linear-time patterns)
  addRegexMatches(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "Email");
  addRegexMatches(/\bhttps?:\/\/[^\s,<>()]+/gi, "URL");
  addRegexMatches(/\+?\d[\d\s().-]{6,18}\d/g, "Phone");

  // 3. Budgets (when maskBudget !== false)
  if (maskBudget) {
    addRegexMatches(
      /(?:[$€£₹]|USD|INR|EUR|GBP)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:k|K|m|M|b|B|L|Cr|Lakh|Lakhs))?\b/g,
      "Budget"
    );
  }

  // 4. Project / Codename phrases
  addRegexMatches(
    /\b(?:Project|Codename)\s+[A-Z][A-Za-z0-9]*(?:\s+[A-Z][A-Za-z0-9]*){0,2}\b/g,
    "Project"
  );

  // 5. People (honorifics + compromise NER)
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

  // 6. Organizations (compromise NER + common business suffixes)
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

  // Sort ascending by UTF-16 startOffset
  accepted.sort((a, b) => a.startOffset - b.startOffset);

  // Assign deterministic, reused placeholders per (category + original)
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

  // Single left-to-right build guarantees exact maskedText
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

/**
 * Rehydrates placeholders back to original strings across any result structure in RAM.
 */
export function unmaskResult<T>(
  result: T,
  replacements: MaskedReplacement[]
): T {
  if (replacements.length === 0) return result;

  const uniquePairs = new Map<string, string>();
  for (const r of replacements) {
    uniquePairs.set(r.placeholder, r.original);
  }

  // Sort longest placeholder first (Email_10 before Email_1)
  const sortedPairs = Array.from(uniquePairs.entries()).sort(
    ([a], [b]) => b.length - a.length
  );

  return restoreAny(result, sortedPairs);
}