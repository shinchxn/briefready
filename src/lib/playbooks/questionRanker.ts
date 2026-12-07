import type { BriefItem } from "../types";
import type { DraftedQuestion, OpenDecision } from "../laneTypes";

type Category = DraftedQuestion["category"];

const BASE_SCORE: Record<Category, number> = {
  scope: 3.0,
  timeline: 2.0,
  budget: 2.0,
  dependency: 1.5,
  acceptance: 1.5,
  aesthetics: 1.0,
};
const QUOTE_BLOCKER_BONUS = 0.5;
const QUOTE_BLOCKING: Category[] = ["scope", "timeline", "budget"];

export interface RankInput {
  unclear: BriefItem[];
  openDecisions: OpenDecision[];
  maxQuestions?: number;
}

export function clampMaxQuestions(n: number | undefined): number {
  if (n === undefined || Number.isNaN(n)) return 5;
  return Math.min(7, Math.max(3, Math.floor(n)));
}

const BUDGET_RE = /\b(budget|cheap|affordable|expensive|cost|tight)\b/i;
const TIME_RE = /\b(quick(ly)?|asap|soon|urgent(ly)?|deadline|rush|timeline|launch|days?|weeks?|date)\b/i;
const AESTHETIC_RE = /\b(modern|clean|minimal(ist)?|simple|professional|sleek|pop|fun|colou?rful|vibe|look|feel|style|stylish|pretty|elegant|fresh|beautiful|nice|intuitive|polished|friendly|compelling|punchy)\b/i;

function classifyUnclear(item: BriefItem): Category {
  const s = `${item.quote} ${item.text}`;
  if (BUDGET_RE.test(s)) return "budget";
  if (TIME_RE.test(s)) return "timeline";
  if (AESTHETIC_RE.test(s)) return "aesthetics";
  return "scope";
}

function overlaps(decision: OpenDecision, item: BriefItem): boolean {
  const hay = `${decision.label} ${decision.id}`.toLowerCase();
  return `${item.quote} ${item.text}`
    .toLowerCase()
    .split(/\W+/)
    .some((w) => w.length >= 4 && hay.includes(w));
}

function linkDecision(cat: Category, item: BriefItem, decisions: OpenDecision[]): OpenDecision | null {
  if (cat === "aesthetics") {
    return decisions.find((d) => /visual|audience|tone|style/i.test(d.label)) ?? null;
  }
  const same = decisions.filter((d) => d.category === cat);
  if (!same.length) return null;
  const byWord = same.find((d) => overlaps(d, item));
  if (byWord) return byWord;
  if (cat === "scope") {
    return same.find((d) => /feature|deliverable|workflow|entities|platform/i.test(d.label)) ?? same[0];
  }
  return same[0];
}

function unclearQuestion(cat: Category, quote: string): string {
  switch (cat) {
    case "timeline":
      return `You mentioned "${quote}" — do you have a specific target date in mind?`;
    case "budget":
      return `You mentioned "${quote}" — what budget range should I work within?`;
    case "aesthetics":
      return `You described it as "${quote}" — could you share an example or reference that matches what you have in mind?`;
    default:
      return quote.trim().endsWith("?") || /\b(maybe|not sure|perhaps)\b/i.test(quote)
        ? `You raised "${quote}" — should this be included in the scope, and if so, what exactly should it do?`
        : `You mentioned "${quote}" — could you spell out exactly what you'd like included?`;
  }
}

interface Candidate {
  text: string;
  decisionId: string | null;
  label: string;
  category: Category;
  score: number;
}

export function rank({ unclear, openDecisions, maxQuestions }: RankInput): DraftedQuestion[] {
  const cap = clampMaxQuestions(maxQuestions);
  const candidates: Candidate[] = [];
  const coveredDecisions = new Set<string>();

  // 1) Unclear items first (they cite the client's exact words; win ties).
  for (const item of unclear) {
    const category = classifyUnclear(item);
    const decision = linkDecision(category, item, openDecisions);
    if (decision && coveredDecisions.has(decision.id)) continue; // dedupe same slot
    if (decision) coveredDecisions.add(decision.id);

    const blocker = QUOTE_BLOCKING.includes(category) || !!decision?.blocksQuote;
    candidates.push({
      text: unclearQuestion(category, item.quote),
      decisionId: decision?.id ?? null,
      label: `Resolves: ${decision?.label ?? item.text}`,
      category,
      score: BASE_SCORE[category] + (blocker ? QUOTE_BLOCKER_BONUS : 0),
    });
  }

  // 2) Remaining open decisions.
  for (const d of openDecisions) {
    if (coveredDecisions.has(d.id)) continue;
    candidates.push({
      text: d.defaultQuestion,
      decisionId: d.id,
      label: `Resolves: ${d.label}`,
      category: d.category,
      score: BASE_SCORE[d.category] + (d.blocksQuote ? QUOTE_BLOCKER_BONUS : 0),
    });
  }

  // Stable sort + deduplicate by normalized text and decisionId before capping.
  const seenText = new Set<string>();
  const seenDecisions = new Set<string>();
  const deduped: Candidate[] = [];

  for (const c of candidates.sort((a, b) => b.score - a.score)) {
    const normText = c.text.toLowerCase().replace(/\s+/g, " ").trim();
    if (seenText.has(normText)) continue;
    if (c.decisionId && seenDecisions.has(c.decisionId)) continue;
    seenText.add(normText);
    if (c.decisionId) seenDecisions.add(c.decisionId);
    deduped.push(c);
  }

  return deduped
    .slice(0, cap)
    .map((c, i) => ({
      id: `q${i + 1}`,
      text: c.text,
      resolvesDecisionId: c.decisionId,
      resolvesLabel: c.label,
      category: c.category,
      riskScore: c.score,
      order: i,
    }));
}
