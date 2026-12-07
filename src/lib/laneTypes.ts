export type ProjectType = "website" | "app" | "design" | "copy" | "general";

export type QuestionCategory =
  | "scope"
  | "timeline"
  | "budget"
  | "dependency"
  | "acceptance"
  | "aesthetics";

export interface OpenDecision {
  id: string;
  label: string;
  category: QuestionCategory;
  blocksQuote: boolean;
  defaultQuestion: string;
  value: string;
  isResolved: boolean;
}

export interface DraftedQuestion {
  id: string;
  text: string;
  resolvesDecisionId: string | null;
  resolvesLabel: string;
  category: QuestionCategory;
  riskScore: number;
  order: number;
}
