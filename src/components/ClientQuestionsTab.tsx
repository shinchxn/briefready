"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Lock,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  BriefWorkspaceData,
  ClientQuestion,
  OpenDecisionItem,
} from "@/lib/types";
import { Button, SegmentGroup, StatusChip } from "./ui/Primitives";
import { getActiveQuestions } from "@/lib/questions";

interface ClientQuestionsTabProps {
  brief: BriefWorkspaceData;
  onBackToBrief: () => void;
  onChangeMaxQuestions: (next: number) => void;
  onAddUncoveredDecision: (decision: OpenDecisionItem, questionText: string) => void;
  onUpdateQuestion: (id: string, text: string) => void;
  onMoveQuestion: (index: number, direction: -1 | 1) => void;
  onRemoveQuestion: (id: string) => void;
  onAddCustomQuestion: () => void;
  onCopyClientMessage: (text: string) => void;
}

export function ClientQuestionsTab({
  brief,
  onBackToBrief,
  onChangeMaxQuestions,
  onAddUncoveredDecision,
  onUpdateQuestion,
  onMoveQuestion,
  onRemoveQuestion,
  onAddCustomQuestion,
  onCopyClientMessage,
}: ClientQuestionsTabProps) {
  const [uncoveredExpanded, setUncoveredExpanded] = useState(false);
  const [uncoveredDrafts, setUncoveredDrafts] = useState<Record<string, string>>(
    {}
  );
  const [previewFormat, setPreviewFormat] = useState<"formatted" | "plain">(
    "formatted"
  );

  const activeQuestions = getActiveQuestions(brief);
  const coveredDecisionIds = new Set(
    activeQuestions.map((q) => q.resolvesDecisionId).filter(Boolean)
  );
  const uncoveredDecisions = brief.openDecisions.filter(
    (d) => !coveredDecisionIds.has(d.id)
  );
  const coveredCount = brief.openDecisions.length - uncoveredDecisions.length;
  const totalDecisions = Math.max(1, brief.openDecisions.length);
  const coveragePct = Math.round((coveredCount / totalDecisions) * 100);

  const atCap = activeQuestions.length >= brief.maxQuestions;

  const projectNoun =
    brief.projectTitle
      .replace(/\s*\(Local\)$/i, "")
      .replace(/\s*scope\s*brief$/i, "")
      .replace(/\s*brief$/i, "")
      .trim()
      .toLowerCase() || "website";

  const buildEmailBody = (questions: ClientQuestion[]) => {
    const lines = questions.map((q, idx) => `${idx + 1}. ${q.text}`);
    return [
      "Hi there,",
      "",
      `Thanks for sharing the details for your ${projectNoun} project. Before I send over a firm quote and timeline, could you confirm ${
        questions.length === 1 ? "this quick detail" : "these quick details"
      }?`,
      "",
      ...lines,
      "",
      "Once you confirm, I’ll put together a clear quote!",
    ].join("\n");
  };

  const emailBody = buildEmailBody(activeQuestions);
  const fullClipboardText =
    previewFormat === "formatted"
      ? `Subject: ${brief.emailSubject}\n\n${emailBody}`
      : `${brief.emailSubject}\n\n${emailBody}`;

  return (
    <div className="flex w-full flex-col lg:flex-row">
      {/* Left Work area */}
      <div className="flex flex-1 flex-col gap-[16px] px-4 py-[20px] sm:px-[32px]">
        {/* Back row */}
        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <button
            type="button"
            onClick={onBackToBrief}
            className="inline-flex items-center gap-[8px] text-[14px] font-medium leading-[22px] text-[#252923] hover:text-[#34796e] focus-visible:outline-2 focus-visible:outline-[#34796e]"
          >
            <ArrowLeft className="h-[16px] w-[16px]" />
            <span>Back to brief</span>
          </button>

          <div className="flex items-center gap-[6px]">
            <Lock className="h-[14px] w-[14px] text-[#686b63]" />
            <span className="text-[12px] leading-[18px] text-[#686b63]">
              Nothing is sent automatically.
            </span>
          </div>
        </div>

        {/* Decision coverage card */}
        <div className="flex flex-wrap items-center justify-between gap-[16px] rounded-[12px] border border-[#e7e5de] bg-white px-[17px] py-[15px]">
          <div className="flex min-w-[200px] flex-1 flex-col gap-[8px]">
            <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
              {coveredCount} of {brief.openDecisions.length} open decisions
              covered
            </span>
            <div className="h-[8px] w-full overflow-hidden rounded-full bg-[#f0eee7]">
              <div
                className="h-full rounded-full bg-[#34796e] transition-all"
                style={{ width: `${coveragePct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-[8px]">
            <span className="text-[12px] leading-[18px] text-[#686b63]">
              Max questions
            </span>
            <button
              type="button"
              aria-label="Decrease max questions"
              disabled={brief.maxQuestions <= 1}
              onClick={() =>
                onChangeMaxQuestions(Math.max(1, brief.maxQuestions - 1))
              }
              className="flex h-[28px] w-[28px] items-center justify-center rounded-[6px] border border-[#cfcdc3] bg-white text-[#252923] hover:bg-[#f0eee7] disabled:opacity-45"
            >
              <Minus className="h-[14px] w-[14px]" />
            </button>
            <span className="w-[18px] text-center text-[14px] font-medium leading-[22px] text-[#252923] tabular-nums">
              {brief.maxQuestions}
            </span>
            <button
              type="button"
              aria-label="Increase max questions"
              disabled={brief.maxQuestions >= 10}
              onClick={() =>
                onChangeMaxQuestions(Math.min(10, brief.maxQuestions + 1))
              }
              className="flex h-[28px] w-[28px] items-center justify-center rounded-[6px] border border-[#cfcdc3] bg-white text-[#252923] hover:bg-[#f0eee7] disabled:opacity-45"
            >
              <Plus className="h-[14px] w-[14px]" />
            </button>
          </div>
        </div>

        {/* Drafted questions (primary, above the fold) */}
        <div className="flex flex-col gap-[8px]">
          <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
            Drafted questions · {activeQuestions.length} of{" "}
            {brief.maxQuestions}
          </span>

          <div className="flex flex-col gap-[8px]">
            {activeQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="flex flex-col gap-[8px] rounded-[12px] border border-[#e7e5de] bg-white p-[14px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-[8px]">
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[12px] font-medium text-[#686b63] tabular-nums">
                      Q{idx + 1}
                    </span>
                    {q.resolvesLabel && (
                      <StatusChip
                        tone="brand"
                        label={`Resolves: ${q.resolvesLabel}`}
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-[4px]">
                    <button
                      type="button"
                      aria-label={`Move up question ${idx + 1}`}
                      disabled={idx === 0}
                      onClick={() => onMoveQuestion(idx, -1)}
                      className="inline-flex h-[28px] items-center gap-1 rounded-[6px] px-2 text-[12px] text-[#686b63] hover:bg-[#f0eee7] hover:text-[#252923] disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-[#34796e]"
                    >
                      <ArrowUp className="h-[13px] w-[13px]" />
                      <span className="sr-only sm:not-sr-only">Move up</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Move down question ${idx + 1}`}
                      disabled={idx === brief.questions.length - 1}
                      onClick={() => onMoveQuestion(idx, 1)}
                      className="inline-flex h-[28px] items-center gap-1 rounded-[6px] px-2 text-[12px] text-[#686b63] hover:bg-[#f0eee7] hover:text-[#252923] disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-[#34796e]"
                    >
                      <ArrowDown className="h-[13px] w-[13px]" />
                      <span className="sr-only sm:not-sr-only">Move down</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove question ${idx + 1}`}
                      onClick={() => onRemoveQuestion(q.id)}
                      className="inline-flex h-[28px] items-center rounded-[6px] px-2 text-[#686b63] hover:bg-[#f4e1df] hover:text-[#8a3a33] focus-visible:outline-2 focus-visible:outline-[#34796e]"
                    >
                      <Trash2 className="h-[13px] w-[13px]" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  aria-label={`Question ${idx + 1} text`}
                  value={q.text}
                  onChange={(e) => onUpdateQuestion(q.id, e.target.value)}
                  className="w-full rounded-[8px] border border-transparent bg-[#f7f6f2] px-[10px] py-[6px] text-[14px] leading-[22px] text-[#252923] focus:border-[#34796e] focus:bg-white focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="pt-1">
            <Button
              variant="secondary"
              disabled={atCap}
              onClick={onAddCustomQuestion}
            >
              + Add question
            </Button>
          </div>
        </div>

        {/* Uncovered decisions (collapsed accordion below Drafted questions) */}
        {uncoveredDecisions.length > 0 && (
          <div className="flex flex-col gap-[10px] pt-1">
            <button
              type="button"
              aria-expanded={uncoveredExpanded}
              onClick={() => setUncoveredExpanded((v) => !v)}
              className="inline-flex items-center gap-[6px] self-start text-[12px] font-medium leading-[16px] text-[#686b63] hover:text-[#252923]"
            >
              {uncoveredExpanded ? (
                <ChevronDown className="h-[14px] w-[14px]" />
              ) : (
                <ChevronRight className="h-[14px] w-[14px]" />
              )}
              <span>Not yet covered ({uncoveredDecisions.length})</span>
            </button>

            {uncoveredExpanded && (
              <div className="flex flex-col gap-[10px]">
                {uncoveredDecisions.map((dec) => {
                  const value =
                    uncoveredDrafts[dec.id] ?? dec.suggestedQuestion;
                  return (
                    <div
                      key={dec.id}
                      className="flex flex-wrap items-end gap-[10px]"
                    >
                      <div className="flex min-w-[220px] flex-1 flex-col gap-[6px]">
                        <label
                          htmlFor={`uncovered-${dec.id}`}
                          className="text-[12px] font-medium leading-[16px] text-[#686b63]"
                        >
                          {dec.title}
                        </label>
                        <input
                          id={`uncovered-${dec.id}`}
                          type="text"
                          value={value}
                          onChange={(e) =>
                            setUncoveredDrafts((prev) => ({
                              ...prev,
                              [dec.id]: e.target.value,
                            }))
                          }
                          className="h-[40px] w-full rounded-[10px] border border-[#cfcdc3] bg-white px-[12px] text-[14px] text-[#252923] focus:border-[#34796e] focus:outline-none"
                        />
                      </div>
                      <Button
                        variant="secondary"
                        disabled={atCap}
                        onClick={() => onAddUncoveredDecision(dec, value)}
                      >
                        Add to client questions
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right rail: Client message preview */}
      <aside
        aria-label="Client message preview"
        className="flex w-full flex-col gap-[16px] border-t border-[#e7e5de] bg-[#f7f6f2] p-4 sm:p-[24px] lg:w-[480px] lg:shrink-0 lg:border-l lg:border-t-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-[10px]">
          <h2 className="text-[14px] font-medium leading-[22px] text-[#252923]">
            Client message
          </h2>
          <SegmentGroup
            ariaLabel="Message format"
            value={previewFormat}
            onChange={setPreviewFormat}
            items={[
              { value: "formatted", label: "Formatted" },
              { value: "plain", label: "Plain text" },
            ]}
          />
        </div>

        <div className="flex flex-col gap-[10px] rounded-[12px] border border-[#e7e5de] bg-white p-[20px]">
          <p className="text-[14px] font-medium leading-[22px] text-[#252923]">
            Subject: {brief.emailSubject}
          </p>
          <div className="h-px w-full bg-[#e7e5de]" />
          <pre
            className={`whitespace-pre-wrap break-words text-[13px] leading-[22px] text-[#252923] ${
              previewFormat === "plain" ? "font-mono" : "font-sans"
            }`}
          >
            {emailBody}
          </pre>
        </div>

        <Button
          variant="primary"
          className="w-full"
          onClick={() => onCopyClientMessage(fullClipboardText)}
        >
          Copy client message
        </Button>

        <div className="flex items-center gap-[6px]">
          <Lock className="h-[14px] w-[14px] text-[#686b63]" />
          <span className="text-[12px] leading-[18px] text-[#686b63]">
            Nothing is sent automatically. You paste it where you choose.
          </span>
        </div>
      </aside>
    </div>
  );
}
