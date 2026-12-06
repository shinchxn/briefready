import nlp from "compromise";
import type { BriefItem, BriefResult } from "./types";

const GREEK_TOKENS = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta"];

// Escapes special regex characters (like ".", "+", "?") in any raw string
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Skips values that are already one of our placeholder tokens
function isPlaceholderToken(value: string): boolean {
  return /^(Organization|Stakeholder|Project|Email|Phone|Url|Confidential)_[A-Za-z0-9]+$/.test(
    value
  );
}

/**
 * Replaces sensitive names, contacts, project codenames, and user-chosen terms
 * with consistent placeholders (e.g. Organization_A, Stakeholder_1) before AI calls.
 */
export function maskText(
  rawText: string,
  extraWordsToHide: string[] = []
): { maskedText: string; map: Record<string, string> } {
  let workingText = rawText.normalize("NFKC");
  const map: Record<string, string> = {};
  const reverseMap = new Map<string, string>(); // original -> token (prevents duplicate tokens)

  const counters = {
    org: 0,
    person: 0,
    project: 0,
    email: 0,
    phone: 0,
    url: 0,
    confidential: 0,
  };

  function nextToken(kind: keyof typeof counters): string {
    const idx = counters[kind]++;
    switch (kind) {
      case "org":
        return `Organization_${String.fromCharCode(65 + idx)}`; // A, B, C...
      case "project":
        return `Project_${GREEK_TOKENS[idx] ?? idx + 1}`; // Alpha, Beta...
      case "person":
        return `Stakeholder_${idx + 1}`;
      case "email":
        return `Email_${idx + 1}`;
      case "phone":
        return `Phone_${idx + 1}`;
      case "url":
        return `Url_${idx + 1}`;
      case "confidential":
        return `Confidential_${idx + 1}`;
    }
  }

  function replaceAllMatches(
    originalRaw: string,
    kind: keyof typeof counters,
    useWordBoundary = false
  ): void {
    const cleaned = originalRaw.replace(/^[\s"'`]+|[\s"'`,;:!?]+$/g, "").trim();
    if (cleaned.length < 2 || isPlaceholderToken(cleaned)) return;

    const escaped = escapeRegex(cleaned);
    const checkPattern = useWordBoundary
      ? new RegExp(`(?<!\\w)${escaped}(?!\\w)`)
      : new RegExp(escaped);

    // Only allocate a token if the phrase actually exists in the text
    if (!checkPattern.test(workingText)) return;

    // Reuse the same token if this exact phrase was already masked
    let token = reverseMap.get(cleaned);
    if (!token) {
      token = nextToken(kind);
      map[token] = cleaned;
      reverseMap.set(cleaned, token);
    }

    const replacePattern = useWordBoundary
      ? new RegExp(`(?<!\\w)${escaped}(?!\\w)`, "g")
      : new RegExp(escaped, "g");

    // Passing a function `() => token` avoids JS special "$" replacement bugs
    workingText = workingText.replace(replacePattern, () => token!);
  }

  // 1. Mask user-specified extraWordsToHide first (longest phrases first)
  const sortedExtras = [...extraWordsToHide]
    .map((w) => w.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  for (const phrase of sortedExtras) {
    replaceAllMatches(phrase, "confidential", true);
  }

  // 2. Mask Emails, URLs, and Phone numbers BEFORE names/orgs
  const emails =
    workingText.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g) ?? [];
  for (const email of emails) replaceAllMatches(email, "email");

  const urls = workingText.match(/\bhttps?:\/\/[^\s,<>()]+/gi) ?? [];
  for (const url of urls) replaceAllMatches(url, "url");

  const phones = workingText.match(/(\+?\d[\d\s().-]{7,}\d)/g) ?? [];
  for (const phone of phones) replaceAllMatches(phone, "phone");

  // 3. Mask "Project <Capitalized Name>" codenames (e.g. "Project Helios")
  const projectMatches =
    workingText.match(/\bProject\s+[A-Z][A-Za-z0-9]*(?:\s+[A-Z][A-Za-z0-9]*){0,2}\b/g) ??
    [];
  for (const proj of projectMatches) replaceAllMatches(proj, "project", true);

  // 4. Mask honorific names (e.g. "Dr. Kumar", "Ms. Priya") + compromise NER people
  const titledPeople =
    workingText.match(/\b(?:Dr|Mr|Mrs|Ms|Prof)\.\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/g) ??
    [];
  for (const person of titledPeople) replaceAllMatches(person, "person", true);

  const doc = nlp(workingText);
  const nlpPeople = doc.people().out("array") as string[];
  for (const person of nlpPeople.sort((a, b) => b.length - a.length)) {
    replaceAllMatches(person, "person", true);
  }

  // 5. Mask organizations via compromise NER + common multi-word org suffixes
  const nlpOrgs = nlp(workingText).organizations().out("array") as string[];
  for (const org of nlpOrgs.sort((a, b) => b.length - a.length)) {
    replaceAllMatches(org, "org", true);
  }

  const orgSuffixMatches =
    workingText.match(
      /\b(?:[A-Z][A-Za-z0-9&.-]+\s+){1,3}(?:Inc|LLC|Ltd|Corp|Corporation|Oncology|Health|Clinic|Hospital|Labs|Technologies|Systems|Solutions|Studio|Agency|Group|University|Foundation)\b/g
    ) ?? [];
  for (const org of orgSuffixMatches) replaceAllMatches(org, "org", true);

  return { maskedText: workingText, map };
}

function restoreString(input: string, sortedTokens: [string, string][]): string {
  let output = input;
  for (const [token, original] of sortedTokens) {
    const pattern = new RegExp(`(?<!\\w)${escapeRegex(token)}(?!\\w)`, "g");
    output = output.replace(pattern, () => original);
  }
  return output;
}

function restoreItems(
  items: BriefItem[],
  sortedTokens: [string, string][]
): BriefItem[] {
  return items.map((item) => ({
    ...item,
    text: restoreString(item.text, sortedTokens),
    quote: restoreString(item.quote, sortedTokens),
    ...(item.reason !== undefined
      ? { reason: restoreString(item.reason, sortedTokens) }
      : {}),
  }));
}

/**
 * Restores masked tokens inside BriefResult back to their original values in memory.
 */
export function unmaskResult(
  result: BriefResult,
  map: Record<string, string>
): BriefResult {
  // Sort longest token first so e.g. Email_10 is restored before Email_1
  const sortedTokens = Object.entries(map).sort(([a], [b]) => b.length - a.length);

  return {
    ...result,
    confirmed: restoreItems(result.confirmed, sortedTokens),
    unclear: restoreItems(result.unclear, sortedTokens),
    excluded: restoreItems(result.excluded, sortedTokens),
    quarantined: restoreItems(result.quarantined, sortedTokens),
    missing: result.missing.map((m) => restoreString(m, sortedTokens)),
    questions: result.questions.map((q) => restoreString(q, sortedTokens)),
  };
}