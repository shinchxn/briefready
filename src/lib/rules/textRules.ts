/**
 * BriefReady — Deterministic Rule Engine
 * Constants, Regexes, and Matcher Helpers
 *
 * Browser-safe (Node 20 / Next.js 16). Pure TypeScript — no ML/LLM calls.
 * ReDoS-safe: all alternations are distinct literals or bounded quantifiers (< 50 ms on 10k chars).
 */

export const NEGATION_FORWARD_TRIGGERS = [
  "no",
  "not",
  "never",
  "without",
  "neither",
  "nor",
  "cannot",
  "can't",
  "don't",
  "doesn't",
  "didn't",
  "won't",
  "isn't",
  "aren't",
  "wasn't",
  "weren't",
  "shouldn't",
  "wouldn't",
  "couldn't",
  "ain't",
  "none",
  "skip",
  "exclude",
  "avoid",
  "omit",
  "drop",
  "leave out",
  "leave off",
  "pass on",
  "leave aside",
  "don't need",
  "don't want",
  "don't include",
  "don't add",
  "don't do",
  "don't use",
  "doesn't need",
  "doesn't require",
  "didn't want",
  "no need for",
  "no need to",
  "no need",
] as const;

export const NEGATION_BACKWARD_TRIGGERS = [
  "is not needed",
  "are not needed",
  "isn't needed",
  "aren't needed",
  "is not required",
  "are not required",
  "isn't required",
  "aren't required",
  "is not necessary",
  "are not necessary",
  "is optional",
  "are optional",
  "is excluded",
  "are excluded",
  "can be skipped",
  "can be omitted",
  "can be left out",
  "can be removed",
  "can be dropped",
  "can be ignored",
  "is out of scope",
  "are out of scope",
  "is off the table",
  "is not in scope",
  "are not in scope",
  "not needed",
  "not required",
  "not necessary",
  "out of scope",
  "off the table",
  "optional here",
  "not in scope",
] as const;

export const PSEUDO_NEGATION_TRIGGERS = [
  "no rush",
  "no problem",
  "no worries",
  "no big deal",
  "no sweat",
  "no hurry",
  "no pressure",
  "no fuss",
  "not only",
  "not just",
  "not merely",
  "nothing but",
  "nothing other than",
  "not to mention",
  "not to worry",
  "nothing fancy",
  "nothing crazy",
  "nothing major",
  "no matter",
  "no matter what",
  "no matter how",
  "no one",
  "nobody",
  "no thanks needed",
] as const;

export const NEGATION_TERMINATION_TRIGGERS = [
  "but",
  "however",
  "although",
  "though",
  "even though",
  "yet",
  "still",
  "nevertheless",
  "nonetheless",
  "whereas",
  "while",
  "on the other hand",
  "that said",
  "having said that",
  "instead",
  "rather",
  "rather than",
  "as opposed to",
  "except",
  "except for",
  "apart from",
  "aside from",
  "other than",
  "save for",
] as const;

export const POSSESSION_GUARD_RE =
  /\b(?:I|we|they|client|customer|company)\s+(?:have|'ve\s+got|has|had|lack|do\s+not\s+have|don'?t\s+have)\s+(?:no|any)\b/gi;

export const ASSERTIVE_EQUALS_RE =
  /\b(?:budget|cost|price|payment|timeline|deadline|delivery|duration|scope|word\s+count|page\s+count|revision\s+count|rate|fee)\s+(?:is|are|=|will\s+be|set\s+(?:to|at)|agreed\s+(?:at|on)|fixed\s+at|stands\s+at)\b/gi;

// ============================================================================
// 2. TRIMMED INCOSE SCOPE-CREEP & SAFE CONTEXT GUARD
// ============================================================================

export const OPEN_ENDED_CLAUSES = [
  "etc.",
  "etc",
  "and so on",
  "and so forth",
  "and more",
  "and stuff",
  "and things",
  "or similar",
  "things like",
  "including but not limited to",
] as const;

export const ESCAPE_OPTIONALITY_CLAUSES = [
  "if possible",
  "if needed",
  "if feasible",
  "nice to have",
  "nice-to-have",
  "would be nice",
  "ideally",
  "preferably",
  "stretch goal",
  "bonus",
  "if time permits",
  "phase 2",
  "v2",
  "later if needed",
] as const;

export const UNRESOLVED_CHOICE_PATTERNS = [
  "and/or",
  "not sure if",
  "whichever",
] as const;

export const UNRESOLVED_CHOICE_RE =
  /\b([A-Za-z][A-Za-z-]{1,20})\s+or\s+([A-Za-z][A-Za-z-]{1,20})\b(?![,])/g;

export const UNBOUNDED_ABSOLUTES = [
  "all devices",
  "all platforms",
  "all browsers",
  "all screen sizes",
  "unlimited revisions",
  "unlimited",
  "no limit",
  "everything",
  "all features",
  "all pages",
  "end-to-end",
  "all-inclusive",
  "turnkey",
  "enterprise-grade",
  "world-class",
  "pixel-perfect",
] as const;

// NEVER include modern, fresh, sleek, polished, quick, fast here.
export const CONTEXT_GUARD_VAGUE_ADJECTIVES = [
  "simple",
  "basic",
  "small",
  "minimal",
  "minimalist",
  "clean",
  "lightweight",
  "plain",
  "standard",
  "short",
  "brief",
] as const;

export const CONTEXT_GUARD_CONCRETE_NOUNS = [
  "page",
  "pages",
  "site",
  "sites",
  "website",
  "websites",
  "homepage",
  "homepages",
  "screen",
  "screens",
  "tab",
  "tabs",
  "form",
  "forms",
  "field",
  "fields",
  "button",
  "buttons",
  "section",
  "sections",
  "menu",
  "menus",
  "navigation",
  "footer",
  "header",
  "sidebar",
  "modal",
  "popup",
  "card",
  "cards",
  "table",
  "tables",
  "chart",
  "charts",
  "dashboard",
  "dashboards",
  "widget",
  "widgets",
  "mockup",
  "mockups",
  "wireframe",
  "wireframes",
  "prototype",
  "prototypes",
  "logo",
  "logos",
  "banner",
  "banners",
  "hero",
  "hero image",
  "article",
  "articles",
  "post",
  "posts",
  "blog",
  "blogs",
  "product",
  "products",
  "item",
  "items",
  "landing page",
  "contact form",
  "checkout page",
  "product page",
  "endpoint",
  "endpoints",
  "api",
  "apis",
  "integration",
  "integrations",
  "email template",
  "email templates",
  "pdf",
  "pdfs",
  "document",
  "documents",
] as const;

export const CONTEXT_GUARD_BLOCKING_CONTEXTS = [
  "quick turnaround",
  "fast turnaround",
  "fast delivery",
  "quick delivery",
  "asap",
  "as soon as possible",
  "soon",
  "shortly",
  "right away",
  "immediately",
  "urgent",
  "rush",
  "full",
  "complete",
  "comprehensive",
  "end-to-end",
  "entire",
  "whole",
  "all-inclusive",
  "everything",
  "pixel-perfect",
  "pixel perfect",
  "world-class",
  "top-tier",
  "best-in-class",
  "enterprise-grade",
  "production-ready",
  "flawless",
  "perfect",
] as const;

// ============================================================================
// 3. ReDoS-SAFE SENTENCE & CLAUSE SPLITTER (Tokenize-Protect-Restore)
// ============================================================================

const ABBREV_TOKENS = [
  "Mr",
  "Mrs",
  "Ms",
  "Dr",
  "Prof",
  "Sr",
  "Jr",
  "St",
  "Mt",
  "Inc",
  "Ltd",
  "Corp",
  "Co",
  "LLC",
  "LLP",
  "PLC",
  "etc",
  "e.g",
  "i.e",
  "vs",
  "viz",
  "approx",
  "cf",
  "al",
  "ca",
  "vol",
  "pp",
  "no",
  "fig",
  "ch",
  "sec",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

interface Protection {
  original: string;
  placeholder: string;
}

const PROTECT_PATTERNS: Array<{ name: string; re: RegExp; tag: string }> = [
  { name: "url", re: /\bhttps?:\/\/[^\s<>"']+/gi, tag: "URL" },
  {
    name: "email",
    re: /\b[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,253}\.[A-Za-z]{2,24}\b/g,
    tag: "EMAIL",
  },
  {
    name: "money",
    re: /(?:[$₹€£]\s?\d{1,3}(?:,\d{2,3}){0,10}(?:\.\d+)?\s?(?:lakh|lac|crore|cr|million|billion|k|K|l|L|M|B)?|Rs\.?\s?\d{1,3}(?:,\d{2,3}){0,10}(?:\.\d+)?\s?(?:lakh|lac|crore|cr|k|K|l|L)?|(?:INR|USD|EUR|GBP)\s?\d{1,3}(?:,\d{2,3}){0,10}(?:\.\d+)?\s?(?:lakh|lac|crore|cr|k|K|l|L)?|\d{1,3}(?:,\d{2,3}){0,10}(?:\.\d+)?\s?(?:lakh|lac|crore|cr|million|billion|k|K|l|L|M|B)\s?(?:USD|INR|EUR|GBP|Rs\.?|rupees)?)/gi,
    tag: "MONEY",
  },
  { name: "decimal", re: /\b\d+\.\d+\b/g, tag: "DEC" },
  { name: "ordinal", re: /\b\d+(?:st|nd|rd|th)\b/gi, tag: "ORD" },
  {
    name: "abbr",
    re: new RegExp(
      "\\b(?:" +
        ABBREV_TOKENS.map((t) =>
          t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        ).join("|") +
        ")\\.",
      "gi"
    ),
    tag: "ABBR",
  },
  {
    name: "time",
    re: /\b\d{1,2}[:.]\d{2}\s?(?:am|pm|AM|PM)?\b/g,
    tag: "TIME",
  },
];

function restore(s: string, protections: Protection[]): string {
  return s.replace(/\u0001([A-Z]+)_(\d+)\u0001/g, (full, tag, idx) => {
    const i = parseInt(idx, 10);
    const p = protections[i];
    return p && p.placeholder === `\u0001${tag}_${i}\u0001` ? p.original : full;
  });
}

export function splitSentences(text: string): string[] {
  if (!text) return [];
  const protections: Protection[] = [];
  let work = text;
  for (const { re, tag } of PROTECT_PATTERNS) {
    re.lastIndex = 0;
    work = work.replace(re, (m) => {
      const i = protections.length;
      const placeholder = `\u0001${tag}_${i}\u0001`;
      protections.push({ original: m, placeholder });
      return placeholder;
    });
  }

  const raw = work
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const restored = raw.map((sentence) => restore(sentence, protections));
  return restored.length > 0 ? restored : [text.trim()].filter(Boolean);
}

/**
 * Punctuation-safe clause splitter: protects URLs/emails/money/decimals/etc.,
 * splits ONLY on `,` / `;` / `:` (does NOT split on `but`/`or`/`and` so
 * "no animations or transitions" keeps both negated and "no SEO but sitemap.xml"
 * lets ConText terminate at "but").
 */
export function splitClauses(sentence: string): string[] {
  if (!sentence) return [];
  const protections: Protection[] = [];
  let work = sentence;
  // Protect parenthesized blocks (e.g. contact metadata) so commas inside (...) do not split clauses
  work = work.replace(/\([^()]{1,200}\)/g, (m) => {
    const i = protections.length;
    const placeholder = `\u0001PAREN_${i}\u0001`;
    protections.push({ original: m, placeholder });
    return placeholder;
  });

  for (const { re, tag } of PROTECT_PATTERNS) {
    re.lastIndex = 0;
    work = work.replace(re, (m) => {
      const i = protections.length;
      const placeholder = `\u0001${tag}_${i}\u0001`;
      protections.push({ original: m, placeholder });
      return placeholder;
    });
  }

  return work
    .split(/[,;:]+\s*/)
    .map((c) => restore(c, protections).trim())
    .filter((c) => c.length > 0);
}

// ============================================================================
// 4. EXTRACTORS — DELIVERABLES, MONEY, ASSETS, JUNK
// ============================================================================

export const DELIVERABLE_COUNT_RE =
  /\b(\d+)\s*(?:[-–x×])?\s*(pages?|page|sites?|screens?|tabs?|sections?|articles?|posts?|blogs?|products?|items?|images?|photos?|mockups?|wireframes?|prototypes?|revisions?|iterations?|concepts?|variations?|designs?|tin\s+label\s+designs?|emails?|slides?|forms?|fields?|menus?|buttons?|CTAs?|endpoints?|APIs?|integrations?|features?|modules?|heroes?|banners?|logos?)\b/gi;

export const MONEY_RE =
  /(?:([$₹€£])\s?(\d{1,3}(?:,\d{2,3}){0,10}(?:\.\d+)?)\s?(lakh|lac|crore|cr|million|billion|k|K|l|L|M|B)?|(Rs\.?)\s?(\d{1,3}(?:,\d{2,3}){0,10}(?:\.\d+)?)\s?(lakh|lac|crore|cr|k|K|l|L)?|(INR|USD|EUR|GBP)\s?(\d{1,3}(?:,\d{2,3}){0,10}(?:\.\d+)?)\s?(lakh|lac|crore|cr|k|K|l|L)?|(\d{1,3}(?:,\d{2,3}){0,10}(?:\.\d+)?)\s?(lakh|lac|crore|cr|million|billion|k|K|l|L|M|B)?\s?(USD|INR|EUR|GBP|Rs\.?|rupees?|dollars?|euros?|pounds?))/gi;

export interface MoneyMatch {
  amountMinor: number;
  currency: "USD" | "INR" | "EUR" | "GBP";
  raw: string;
}

export function normalizeMoney(match: RegExpExecArray): MoneyMatch | null {
  const raw = match[0];
  const sym = match[1] || "";
  const rs = match[4] || "";
  const curpre = match[7] || "";
  const cursuf = match[12] || "";
  const amt = match[2] || match[5] || match[8] || match[10] || "";
  const mult = match[3] || match[6] || match[9] || match[11] || "";

  if (!amt) return null;
  const num = parseFloat(amt.replace(/,/g, ""));
  if (!Number.isFinite(num)) return null;

  let multiplier = 1;
  const m = mult.toLowerCase();
  if (m === "k") multiplier = 1_000;
  else if (m === "l" || m === "lac" || m === "lakh") multiplier = 100_000;
  else if (m === "cr" || m === "crore") multiplier = 10_000_000;
  else if (m === "m" || m === "million") multiplier = 1_000_000;
  else if (m === "b" || m === "billion") multiplier = 1_000_000_000;

  let currency: MoneyMatch["currency"] = "USD";
  const curSignal = `${sym} ${rs} ${curpre} ${cursuf}`.toLowerCase();
  if (sym === "₹" || /rs|inr|rupee/.test(curSignal)) currency = "INR";
  else if (sym === "€" || /eur|euro/.test(curSignal)) currency = "EUR";
  else if (sym === "£" || /gbp|pound/.test(curSignal)) currency = "GBP";
  else if (sym === "$" || /usd|dollar/.test(curSignal)) currency = "USD";

  const amountMinor = Math.round(num * multiplier * 100);
  return { amountMinor, currency, raw };
}

export const CLIENT_ASSET_RE =
  /\b(?:I|we|my|our|client|customer)['’]?ll\s+(?:send|provide|share|give|upload|email|forward|attach|pass\s+on|hand\s+over)|(?:I|we|client)\s+(?:have|'ve\s+got|has)\s+(?:the\s+|a\s+|an\s+|some\s+)?(?:logo|content|copy|text|images?|photos?|branding|brand\s+guide|brand\s+colors?|colors?|fonts?|assets?|domain|hosting|credentials|API\s+keys?|access|materials?|brief|reference\s+sites?|inspiration)|(?:attached|attaching|see\s+attachment|in\s+the\s+attachment|attached\s+herewith|pls\s+find\s+attached|please\s+find\s+attached)\b/gi;

export const MISSING_ASSET_RE =
  /\b(?:need(?:s|ed)?|want(?:s)?|require(?:s|d)?|looking\s+for|requirement\s+for|tbd|TBD|to\s+be\s+(?:provided|determined|confirmed|decided|finalized|supplied)|pending|awaited)\s+(?:a\s+|an\s+|the\s+|some\s+)?(?:logo|content|copy|text|images?|photos?|branding|brand\s+colors?|colors?|fonts?|domain|hosting|credentials|materials?|brief|assets?|reference\s+sites?)\b/gi;

export const JUNK_RESUME_RE =
  /\b(?:curriculum\s+vitae|\bCV\b|résumé|resume|work\s+experience|employment\s+history|educational\s+qualifications|professional\s+experience|references\s+(?:available|upon\s+request)|career\s+objective|summary\s+of\s+qualifications|skills\s+(?:summary|&\s+abilities)|languages\s+known|marital\s+status|date\s+of\s+birth|nationality|years\s+of\s+experience|payroll\s+audits)\b/gi;

export const JUNK_SPAM_RE =
  /\b(?:click\s+here|limited\s+time\s+offer|congratulations|you(?:'ve|\s+have)?\s+(?:won|been\s+selected|been\s+chosen)|dear\s+(?:sir|madam|sir\/madam|recipient|valued\s+customer)|investment\s+opportunity|double\s+your\s+(?:money|investment)|bitcoin\s+giveaway|crypto\s+(?:airdrop|giveaway)|millions?\s+of\s+(?:dollars|rupees|pounds|euros)|inheritance\s+funds?|lottery\s+winnings?|claim\s+your\s+prize|verify\s+your\s+account|account\s+suspended|urgent\s+action\s+required)\b/gi;

export const JUNK_MEETING_RE =
  /\b(?:calendar\s+invite|zoom\s+(?:meeting|call|link)|google\s+meet|ms\s+teams|microsoft\s+teams|teams\s+meeting|schedule\s+a\s+call|book\s+a\s+(?:slot|call|meeting)|send\s+your\s+availability|what.?s\s+your\s+availability|time\s+slot|standup|stand-up|daily\s+sync|weekly\s+sync|scrum|sprint\s+planning|retrospective|office\s+hours)\b/gi;

export const PROJECT_SIGNAL_RE =
  /\b(?:website|web\s*site|webapp|web\s+app|mobile\s+app|application|landing\s+page|home\s+page|ecommerce|e-commerce|store|shop|portal|dashboard|cms|logo|branding|brand\s+identity|wireframe|mockup|prototype|figma|design|redesign|re-design|migration|migrate|seo|content\s+writing|copywriting|blog|contact\s+form|checkout|payment\s+gateway|budget|quote|estimate|proposal|scope\s+of\s+work|deliverables?|timeline|deadline|turnaround|kickoff|revisions?|pages?|screens?|wireframes?)\b/gi;

export function classifyJunk(
  text: string
): "resume" | "spam" | "meeting" | "project" {
  PROJECT_SIGNAL_RE.lastIndex = 0;
  const hasProject = PROJECT_SIGNAL_RE.test(text);
  if (hasProject) return "project";
  JUNK_SPAM_RE.lastIndex = 0;
  if (JUNK_SPAM_RE.test(text)) return "spam";
  JUNK_RESUME_RE.lastIndex = 0;
  if (JUNK_RESUME_RE.test(text)) return "resume";
  JUNK_MEETING_RE.lastIndex = 0;
  if (JUNK_MEETING_RE.test(text)) return "meeting";
  return "project";
}

// ============================================================================
// 5. NEGATION MATCHER (ConText runtime per clause)
// ============================================================================

export type Polarity = "positive" | "negative" | "missing-asset";
export interface TokenPolarity {
  text: string;
  polarity: Polarity;
  source?:
    | "pseudo"
    | "forward"
    | "backward"
    | "termination"
    | "assertive"
    | "possession-guard"
    | "default";
}

export function buildTriggerRegex(phrases: readonly string[]): RegExp {
  const sorted = [...phrases].sort((a, b) => b.length - a.length);
  const escaped = sorted.map((p) =>
    p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")
  );
  return new RegExp(`\\b(?:${escaped.join("|")})\\b`, "gi");
}

export const RE_PSEUDO = buildTriggerRegex(PSEUDO_NEGATION_TRIGGERS);
export const RE_FORWARD = buildTriggerRegex(NEGATION_FORWARD_TRIGGERS);
export const RE_BACKWARD = buildTriggerRegex(NEGATION_BACKWARD_TRIGGERS);
export const RE_TERMINATE = buildTriggerRegex(NEGATION_TERMINATION_TRIGGERS);

function altOf(phrases: readonly string[]): string {
  return [...phrases]
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"))
    .join("|");
}

const RE_COMBINED = new RegExp(
  "\\b(" +
    altOf(PSEUDO_NEGATION_TRIGGERS) +
    ")\\b" +
    "|\\b(" +
    altOf(NEGATION_BACKWARD_TRIGGERS) +
    ")\\b" +
    "|\\b(" +
    altOf(NEGATION_FORWARD_TRIGGERS) +
    ")\\b" +
    "|\\b(" +
    altOf(NEGATION_TERMINATION_TRIGGERS) +
    ")\\b",
  "gi"
);

const RE_SPAN_TOKENS = /\s+|[\w$₹€£'-]+|[^\s\w]+/g;

function pushSpan(
  arr: TokenPolarity[],
  text: string,
  polarity: Polarity,
  source: TokenPolarity["source"]
): void {
  if (!text) return;
  RE_SPAN_TOKENS.lastIndex = 0;
  const toks = text.match(RE_SPAN_TOKENS) ?? [text];
  for (const t of toks) arr.push({ text: t, polarity, source });
}

function flipPrecedingNP(arr: TokenPolarity[], maxCount: number): void {
  let flipped = 0;
  for (let i = arr.length - 1; i >= 0 && flipped < maxCount; i--) {
    const t = arr[i];
    if (/^\s+$/.test(t.text) || /^[^\s\w]+$/.test(t.text)) continue;
    if (t.polarity === "positive") {
      t.polarity = "negative";
      t.source = "backward";
      flipped++;
    }
  }
}

export function applyNegationScope(clause: string): TokenPolarity[] {
  if (!clause) return [];
  const result: TokenPolarity[] = [];
  let cursor = 0;
  let inNegation = false;

  RE_COMBINED.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = RE_COMBINED.exec(clause)) !== null) {
    if (m.index > cursor) {
      const gap = clause.slice(cursor, m.index);
      ASSERTIVE_EQUALS_RE.lastIndex = 0;
      if (inNegation && ASSERTIVE_EQUALS_RE.test(gap)) {
        inNegation = false;
      }
      pushSpan(result, gap, inNegation ? "negative" : "positive", "default");
    }

    if (m[1]) {
      result.push({ text: m[1], polarity: "positive", source: "pseudo" });
    } else if (m[2]) {
      flipPrecedingNP(result, 3);
      result.push({ text: m[2], polarity: "positive", source: "backward" });
      inNegation = false;
    } else if (m[3]) {
      inNegation = true;
      result.push({ text: m[3], polarity: "positive", source: "forward" });
    } else if (m[4]) {
      inNegation = false;
      result.push({ text: m[4], polarity: "positive", source: "termination" });
    }

    cursor = RE_COMBINED.lastIndex;
  }

  if (cursor < clause.length) {
    const tail = clause.slice(cursor);
    ASSERTIVE_EQUALS_RE.lastIndex = 0;
    if (inNegation && ASSERTIVE_EQUALS_RE.test(tail)) inNegation = false;
    pushSpan(result, tail, inNegation ? "negative" : "positive", "default");
  }

  return result;
}

export function reclassifyPossessionGuard(
  clause: string,
  tokens: TokenPolarity[]
): TokenPolarity[] {
  POSSESSION_GUARD_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = POSSESSION_GUARD_RE.exec(clause)) !== null) {
    const guardEnd = m.index + m[0].length;
    let charPos = 0;
    for (let i = 0; i < tokens.length; i++) {
      const tokEnd = charPos + tokens[i].text.length;
      if (charPos >= guardEnd && tokens[i].polarity === "negative") {
        tokens[i].polarity = "missing-asset";
        tokens[i].source = "possession-guard";
      } else if (tokEnd > guardEnd && tokens[i].polarity === "negative") {
        tokens[i].polarity = "missing-asset";
        tokens[i].source = "possession-guard";
      }
      charPos = tokEnd;
      if (charPos > guardEnd && /^[.,;:!?]$/.test(tokens[i]?.text ?? "")) break;
    }
  }
  return tokens;
}

// ============================================================================
// 6. UTILITIES
// ============================================================================

const RE_VAGUE = buildTriggerRegex([
  ...OPEN_ENDED_CLAUSES,
  ...ESCAPE_OPTIONALITY_CLAUSES,
  ...UNRESOLVED_CHOICE_PATTERNS,
  ...UNBOUNDED_ABSOLUTES,
]);

export function hasVaguePhrase(clause: string): boolean {
  RE_VAGUE.lastIndex = 0;
  UNRESOLVED_CHOICE_RE.lastIndex = 0;
  return RE_VAGUE.test(clause) || UNRESOLVED_CHOICE_RE.test(clause);
}

const RE_CONTEXT_GUARD = new RegExp(
  "\\b(?:" +
    CONTEXT_GUARD_VAGUE_ADJECTIVES.map((a) =>
      a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")
    ).join("|") +
    ")\\s+(?:[\\w-]+\\s+){0,2}(?:" +
    CONTEXT_GUARD_CONCRETE_NOUNS.map((n) =>
      n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")
    ).join("|") +
    ")\\b",
  "gi"
);

const RE_BLOCKING_CONTEXT = new RegExp(
  "\\b(?:" +
    CONTEXT_GUARD_BLOCKING_CONTEXTS.map((a) =>
      a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")
    ).join("|") +
    ")\\b",
  "gi"
);

export function contextGuardAllowsConfirmation(clause: string): {
  allowed: boolean;
  hasVague: boolean;
  hasConcrete: boolean;
  hasBlocking: boolean;
} {
  RE_CONTEXT_GUARD.lastIndex = 0;
  const hasVague = RE_CONTEXT_GUARD.test(clause);
  RE_BLOCKING_CONTEXT.lastIndex = 0;
  const hasBlocking = RE_BLOCKING_CONTEXT.test(clause);
  return {
    allowed: hasVague && !hasBlocking,
    hasVague,
    hasConcrete: hasVague,
    hasBlocking,
  };
}
