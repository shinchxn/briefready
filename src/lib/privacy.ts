import type { MaskReplacement } from "./types";

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g;
const URL_RE = /\bhttps?:\/\/[^\s/$.?#].[^\s]*\b/gi;
const CODENAME_RE = /\bProject\s+[A-Z][A-Za-z0-9_-]*\b/g;
const BUDGET_RE = /(?:\$|USD\s?|EUR\s?|€|£)\s?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?k?/gi;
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
    source: MaskReplacement["source"]
  ) => {
    let count = 0;
    working = working.replace(regex, (match) => {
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

  // Custom user phrases first
  options.customPhrases.forEach((phrase, idx) => {
    const trimmed = phrase.trim();
    if (!trimmed) return;
    const id = `custom-${idx}-${trimmed}`;
    if (options.removedIds.has(id)) return;
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "gi");
    if (regex.test(working)) {
      const placeholder = idx === 0 ? "Project_Alpha" : `Custom_${idx + 1}`;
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
  applyPattern(PHONE_RE, "Phone", "Auto-detected");
  applyPattern(URL_RE, "URL", "Auto-detected");
  applyPattern(CODENAME_RE, "Project_Code", "Auto-detected");
  applyPattern(PROPER_NOUN_RE, "Client", "Auto-detected");

  if (options.maskBudgets) {
    applyPattern(BUDGET_RE, "Budget", "Budget");
  }

  return { maskedText: working, replacements };
}

export function rehydrateText(
  text: string,
  replacements: MaskReplacement[]
): string {
  let out = text;
  for (const rep of replacements) {
    if (!rep.placeholder) continue;
    out = out.split(rep.placeholder).join(rep.original);
  }
  return out;
}
