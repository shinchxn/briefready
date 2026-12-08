import { splitSentences as splitSentencesRules } from "@/lib/rules/textRules";

export interface SentenceRecord {
  text: string;
  start: number;
  end: number;
}

/**
 * Splits text into sentence spans using the ReDoS-safe, abbreviation-guarded
 * rule engine while preserving exact character offsets in rawText.
 */
export function splitSentenceSpans(rawText: string): SentenceRecord[] {
  const sentences = splitSentencesRules(rawText);
  if (sentences.length === 0) {
    const trimmed = rawText.trim();
    return trimmed ? [{ text: trimmed, start: 0, end: rawText.length }] : [];
  }

  const out: SentenceRecord[] = [];
  let cursor = 0;
  for (const s of sentences) {
    const idx = rawText.indexOf(s, cursor);
    const start = idx !== -1 ? idx : cursor;
    const end = start + s.length;
    out.push({ text: s, start, end });
    cursor = end;
  }
  return out;
}

export function splitSentences(text: string): string[] {
  return splitSentencesRules(text);
}
