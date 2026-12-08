"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Lock,
  Pencil,
} from "lucide-react";
import type {
  BriefWorkspaceData,
  OpenDecisionItem,
  ScopeItem,
} from "@/lib/types";
import { Button, StatusChip } from "./ui/Primitives";
import { getActiveQuestions } from "@/lib/questions";
import type { SelectedProvenance } from "./OriginalMessageRail";

interface BriefTabProps {
  brief: BriefWorkspaceData;
  selectedItemId: string | null;
  onSelectProvenance: (id: string, prov: SelectedProvenance) => void;
  onUpdateSummary: (summary: string) => void;
  onUpdateDecisionNote: (id: string, note: string) => void;
  onAddDecisionToQuestions: (decision: OpenDecisionItem) => void;
  onGoToQuestions: () => void;
}

export function BriefTab({
  brief,
  selectedItemId,
  onSelectProvenance,
  onUpdateSummary,
  onUpdateDecisionNote,
  onAddDecisionToQuestions,
  onGoToQuestions,
}: BriefTabProps) {
  const [editingSummary, setEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState(brief.summary);
  const [wordingExpanded, setWordingExpanded] = useState(false);
  const [showAllDecisions, setShowAllDecisions] = useState(false);
  const [editingDecisionId, setEditingDecisionId] = useState<string | null>(
    null
  );
  const [decisionNoteDraft, setDecisionNoteDraft] = useState("");

  const coveredDecisionIds = new Set(
    getActiveQuestions(brief).map((q) => q.resolvesDecisionId).filter(Boolean)
  );

  const visibleDecisions = showAllDecisions
    ? brief.openDecisions
    : brief.openDecisions.slice(0, 4);
  const hiddenCount = Math.max(0, brief.openDecisions.length - 4);

  const selectConfirmed = (item: ScopeItem) => {
    onSelectProvenance(item.id, {
      title: item.title,
      chipLabel: "Confirmed",
      chipTone: "confirmed",
      enclosingSentence: item.enclosingSentence ?? item.quote,
      explanation:
        item.explanation ??
        "The client asked for this directly, in their own words. Nothing was added.",
      checksPassed: item.checksPassed,
    });
  };

  const selectOpenDecision = (item: OpenDecisionItem) => {
    onSelectProvenance(item.id, {
      title: item.title,
      chipLabel: "Open decision",
      chipTone: "unclear",
      enclosingSentence: item.enclosingSentence ?? item.quote,
      explanation: item.explanation ?? item.statusLabel,
      checksPassed: item.checksPassed,
    });
  };

  return (
    <div className="flex flex-col gap-[12px] px-4 py-[16px] sm:px-[32px]">
      {/* Next step banner */}
      <div className="flex flex-wrap items-center justify-between gap-[12px] rounded-[12px] bg-[#e5f0ec] px-[16px] py-[14px]">
        <div className="flex flex-col gap-[2px]">
          <span className="text-[12px] font-medium leading-[16px] text-[#34796e]">
            Next step
          </span>
          <p className="text-[14px] leading-[22px] text-[#252923]">
            {brief.openDecisions.length} decisions still block a quote. Start
            with{" "}
            {brief.openDecisions
              .slice(0, 3)
              .map((d) => d.title)
              .join(", ")}
            .
          </p>
        </div>
        <Button variant="primary" onClick={onGoToQuestions}>
          Review client questions
        </Button>
      </div>

      {/* Draft summary */}
      <div className="rounded-[12px] border border-divider bg-surface p-[16px]">
        <div className="mb-[6px] flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setSummaryDraft(brief.summary);
              setEditingSummary((v) => !v);
            }}
            className="inline-flex min-h-[44px] items-center text-[12px] font-medium leading-[16px] text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-teal cursor-pointer"
          >
            Draft summary · click to edit
          </button>
          <button
            type="button"
            aria-label="Edit draft summary"
            onClick={() => {
              setSummaryDraft(brief.summary);
              setEditingSummary((v) => !v);
            }}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-ink-muted hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-teal cursor-pointer"
          >
            <Pencil className="h-[14px] w-[14px]" />
          </button>
        </div>
        {editingSummary ? (
          <div className="flex flex-col gap-2">
            <textarea
              value={summaryDraft}
              onChange={(e) => setSummaryDraft(e.target.value)}
              rows={3}
              className="w-full rounded-[8px] border border-[#cfcdc3] p-2.5 text-[14px] leading-[22px] text-[#252923] focus:border-[#34796e] focus:outline-none"
            />
            <div className="flex gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  onUpdateSummary(summaryDraft);
                  setEditingSummary(false);
                }}
              >
                Save summary
              </Button>
              <Button
                variant="ghost"
                onClick={() => setEditingSummary(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <p
            onClick={() => {
              setSummaryDraft(brief.summary);
              setEditingSummary(true);
            }}
            className="cursor-pointer text-[14px] leading-[22px] text-[#252923]"
          >
            {brief.summary}
          </p>
        )}
      </div>

      {/* Client-confirmed */}
      <div className="mt-2 flex items-center gap-[6px]">
        <h2 className="text-[12px] font-medium leading-[16px] text-[#686b63]">
          Client-confirmed
        </h2>
        <span className="text-[12px] leading-[16px] text-[#686b63]">
          {brief.confirmed.length}
        </span>
      </div>

      <div className="flex flex-col gap-[12px]">
        {brief.confirmed.map((item) => {
          const isSelected = selectedItemId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectConfirmed(item)}
              className={`flex w-full items-center gap-[12px] rounded-[12px] border px-[16px] py-[12px] text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#34796e] ${
                isSelected
                  ? "border-[#34796e] bg-[#e5f0ec]/40"
                  : "border-[#e7e5de] bg-white hover:border-[#cfcdc3]"
              }`}
            >
              <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-[#1f5a4b]" />
              <div className="flex flex-1 flex-col gap-[2px]">
                <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                  {item.title}
                </span>
                <span className="font-mono text-[12px] leading-[18px] text-[#686b63]">
                  {item.detail}
                </span>
              </div>
              <StatusChip tone="confirmed" label="Confirmed" />
            </button>
          );
        })}
      </div>

      {/* Open decisions */}
      <div className="mt-2 flex items-center gap-[6px]">
        <h2 className="text-[12px] font-medium leading-[16px] text-[#686b63]">
          Open decisions
        </h2>
        <span className="text-[12px] leading-[16px] text-[#686b63]">
          {brief.openDecisions.length}
        </span>
      </div>

      <div className="flex flex-col gap-[12px]">
        {visibleDecisions.map((dec) => {
          const isSelected = selectedItemId === dec.id;
          const isCovered = coveredDecisionIds.has(dec.id);
          const isEditing = editingDecisionId === dec.id;

          return (
            <div key={dec.id} className="flex flex-col gap-[8px]">
              <div
                role="button"
                tabIndex={0}
                onClick={() => selectOpenDecision(dec)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectOpenDecision(dec);
                  }
                }}
                className={`flex cursor-pointer flex-wrap items-center gap-[12px] rounded-[12px] border px-[16px] py-[12px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${
                  isSelected
                    ? "border-teal bg-teal-soft/40"
                    : "border-divider bg-surface hover:border-divider-strong"
                }`}
              >
                {dec.kind === "unclear" ? (
                  <HelpCircle className="h-[18px] w-[18px] shrink-0 text-[#7a5416]" />
                ) : (
                  <Lock className="h-[14px] w-[14px] shrink-0 text-[#686b63]" />
                )}

                <div className="flex min-w-[160px] flex-1 flex-col gap-[2px]">
                  <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                    {dec.title}
                  </span>
                  <span className="text-[12px] leading-[18px] text-[#686b63]">
                    {dec.statusLabel}
                  </span>
                </div>

                {isCovered ? (
                  <StatusChip tone="brand" label="In client questions" />
                ) : (
                  <Button
                    variant="secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddDecisionToQuestions(dec);
                    }}
                  >
                    Add to client questions
                  </Button>
                )}

                <button
                  type="button"
                  aria-label={`Edit ${dec.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDecisionNoteDraft(dec.statusLabel);
                    setEditingDecisionId(isEditing ? null : dec.id);
                  }}
                  className="rounded p-1 text-[#686b63] hover:bg-[#f0eee7] hover:text-[#252923]"
                >
                  <Pencil className="h-[14px] w-[14px]" />
                </button>
              </div>

              {isEditing && (
                <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[#e7e5de] bg-white p-3">
                  <input
                    type="text"
                    value={decisionNoteDraft}
                    onChange={(e) => setDecisionNoteDraft(e.target.value)}
                    className="h-[36px] flex-1 rounded-[8px] border border-[#cfcdc3] px-3 text-[13px] text-[#252923] focus:border-[#34796e] focus:outline-none"
                  />
                  <Button
                    variant="primary"
                    onClick={() => {
                      onUpdateDecisionNote(dec.id, decisionNoteDraft);
                      setEditingDecisionId(null);
                    }}
                  >
                    Save
                  </Button>
                </div>
              )}

              {dec.wordingNote && (
                <div className="pl-[16px]">
                  <button
                    type="button"
                    aria-expanded={wordingExpanded}
                    onClick={() => setWordingExpanded((v) => !v)}
                    className="inline-flex items-center gap-[6px] text-[12px] leading-[18px] text-[#686b63] hover:text-[#252923]"
                  >
                    {wordingExpanded ? (
                      <ChevronDown className="h-[14px] w-[14px]" />
                    ) : (
                      <ChevronRight className="h-[14px] w-[14px]" />
                    )}
                    <span>{dec.wordingNote}</span>
                  </button>
                  {wordingExpanded && (
                    <p className="mt-1 pl-[20px] text-[12px] leading-[18px] text-[#686b63]">
                      Ask the client for 1–2 reference sites or concrete style
                      expectations so “modern” doesn’t cause rework.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setShowAllDecisions((v) => !v)}
          className="inline-flex items-center gap-[6px] self-start py-1 text-[13px] font-medium leading-[22px] text-[#34796e] hover:text-[#28675e]"
        >
          <ChevronDown
            className={`h-[14px] w-[14px] transition-transform ${
              showAllDecisions ? "rotate-180" : ""
            }`}
          />
          <span>
            {showAllDecisions
              ? "Show fewer open decisions"
              : `Show ${hiddenCount} more open ${
                  hiddenCount === 1 ? "decision" : "decisions"
                }`}
          </span>
        </button>
      )}
    </div>
  );
}
