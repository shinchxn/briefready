import type { BriefWorkspaceData, ClientQuestion } from "./types";

/**
 * Returns the single authoritative active-questions slice shared by
 * BriefTab badges, ClientQuestionsTab, tab counters, and ExportDrawer.
 */
export function getActiveQuestions(
  brief: Pick<BriefWorkspaceData, "questions" | "maxQuestions">
): ClientQuestion[] {
  const cap = Math.max(1, brief.maxQuestions);
  return brief.questions.slice(0, cap);
}
