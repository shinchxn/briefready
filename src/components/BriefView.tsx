"use client";

import { useRef, useState } from "react";
import type { PrivacyMode } from "./PasteBox";

export interface BriefItem {
  id: string;
  title: string;
  detail: string;
  evidence?: string;
}

export interface BriefData {
  projectTitle: string;
  confirmed: BriefItem[];
  openDecisions: BriefItem[];
  excluded: BriefItem[];
  noEvidence: BriefItem[];
  clientQuestions: string;
}

interface BriefViewProps {
  brief: BriefData;
  originalMessage: string;
  privacyMode: PrivacyMode;
  onBack: () => void;
}

function renderHighlightedText(text: string, highlight: string | null) {
  if (!highlight) {
    return text;
  }

  const trimmed = highlight.trim();
  if (!trimmed) {
    return text;
  }

  const lowerText = text.toLowerCase();
  const lowerNeedle = trimmed.toLowerCase();
  const matchIndex = lowerText.indexOf(lowerNeedle);

  if (matchIndex === -1) {
    return text;
  }

  const before = text.slice(0, matchIndex);
  const match = text.slice(matchIndex, matchIndex + trimmed.length);
  const after = text.slice(matchIndex + trimmed.length);

  return (
    <>
      {before}
      <mark className="rounded-xs bg-[#F3E3A8] px-0.5 text-[#252923]">
        {match}
      </mark>
      {after}
    </>
  );
}

export default function BriefView({
  brief,
  originalMessage,
  privacyMode,
  onBack,
}: BriefViewProps) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(
    () => new Set()
  );
  const [questionsText, setQuestionsText] = useState(brief.clientQuestions);
  const [copied, setCopied] = useState(false);
  const [activeEvidence, setActiveEvidence] = useState<string | null>(null);

  const questionsRef = useRef<HTMLTextAreaElement | null>(null);

  const visibleNoEvidence = brief.noEvidence.filter(
    (item) => !dismissedIds.has(item.id)
  );

  const handleDismiss = (id: string) => {
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleJumpToQuestions = () => {
    questionsRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    questionsRef.current?.focus();
  };

  const handleCopyQuestions = async () => {
    try {
      await navigator.clipboard.writeText(questionsText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is unavailable
      questionsRef.current?.select();
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl">
      {/* Top context bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-medium text-[#34796E] hover:text-[#28675E] focus:outline-none focus-visible:underline"
          >
            &larr; Edit pasted message
          </button>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#252923]">
            {brief.projectTitle}
          </h1>
        </div>
        <span className="rounded-full border border-[#E7E5DE] bg-[#F0EEE7] px-3 py-1 text-xs font-medium text-[#686B63]">
          Mode: {privacyMode}
        </span>
      </div>

      {/* Next-step banner */}
      <div
        role="region"
        aria-label="Next step"
        className="mb-6 flex flex-col gap-3 rounded-xl border border-[#34796E]/25 bg-[#E5F0EC] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="text-sm font-medium text-[#1F5A4B]">
          Before you quote, confirm the launch date, page count, and budget.
        </p>
        <button
          type="button"
          onClick={handleJumpToQuestions}
          className="shrink-0 rounded-lg bg-[#34796E] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#28675E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34796E] focus-visible:ring-offset-2"
        >
          Review client questions
        </button>
      </div>

      {/* 2-column split layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left work area */}
        <div className="space-y-6 lg:col-span-7">
          <div className="divide-y divide-[#E7E5DE] rounded-xl border border-[#E7E5DE] bg-[#FFFFFF]">
            {/* 1. Client-confirmed */}
            <section aria-labelledby="confirmed-heading" className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2
                  id="confirmed-heading"
                  className="text-sm font-semibold text-[#252923]"
                >
                  Client-confirmed
                </h2>
                <span className="rounded-full bg-[#DCECE5] px-2.5 py-0.5 text-xs font-medium text-[#1F5A4B]">
                  {brief.confirmed.length} confirmed
                </span>
              </div>
              <ul className="divide-y divide-[#E7E5DE]">
                {brief.confirmed.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#252923]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-sm text-[#686B63]">
                          {item.detail}
                        </p>
                      </div>
                      {item.evidence && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveEvidence((prev) =>
                              prev === item.evidence ? null : item.evidence!
                            )
                          }
                          className="shrink-0 rounded px-2 py-1 text-xs font-medium text-[#34796E] hover:bg-[#E5F0EC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34796E]"
                        >
                          {activeEvidence === item.evidence
                            ? "Clear"
                            : "Source"}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* 2. Open decisions */}
            <section aria-labelledby="open-heading" className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2
                  id="open-heading"
                  className="text-sm font-semibold text-[#252923]"
                >
                  Open decisions
                </h2>
                <span className="rounded-full bg-[#F7EBD1] px-2.5 py-0.5 text-xs font-medium text-[#7A5416]">
                  To be confirmed
                </span>
              </div>
              <ul className="divide-y divide-[#E7E5DE]">
                {brief.openDecisions.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#252923]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-sm text-[#686B63]">
                          {item.detail}
                        </p>
                      </div>
                      {item.evidence && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveEvidence((prev) =>
                              prev === item.evidence ? null : item.evidence!
                            )
                          }
                          className="shrink-0 rounded px-2 py-1 text-xs font-medium text-[#7A5416] hover:bg-[#F7EBD1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34796E]"
                        >
                          {activeEvidence === item.evidence
                            ? "Clear"
                            : "Source"}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* 3. Explicitly excluded */}
            <section aria-labelledby="excluded-heading" className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2
                  id="excluded-heading"
                  className="text-sm font-semibold text-[#252923]"
                >
                  Explicitly excluded
                </h2>
                <span className="rounded-full bg-[#F4E1DF] px-2.5 py-0.5 text-xs font-medium text-[#8A3A33]">
                  Out of scope
                </span>
              </div>
              <ul className="divide-y divide-[#E7E5DE]">
                {brief.excluded.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#252923]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-sm text-[#686B63]">
                          {item.detail}
                        </p>
                      </div>
                      {item.evidence && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveEvidence((prev) =>
                              prev === item.evidence ? null : item.evidence!
                            )
                          }
                          className="shrink-0 rounded px-2 py-1 text-xs font-medium text-[#8A3A33] hover:bg-[#F4E1DF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34796E]"
                        >
                          {activeEvidence === item.evidence
                            ? "Clear"
                            : "Source"}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* 4. Not in scope · no source evidence */}
            {visibleNoEvidence.length > 0 && (
              <section aria-labelledby="no-evidence-heading" className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2
                    id="no-evidence-heading"
                    className="text-sm font-semibold text-[#686B63]"
                  >
                    Not in scope &middot; no source evidence
                  </h2>
                </div>
                <ul className="divide-y divide-[#E7E5DE]">
                  {visibleNoEvidence.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#252923]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-sm text-[#686B63]">
                          {item.detail}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDismiss(item.id)}
                        className="shrink-0 rounded-md border border-[#E7E5DE] bg-[#F0EEE7] px-2.5 py-1 text-xs font-medium text-[#686B63] transition-colors hover:border-[#686B63] hover:text-[#252923] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34796E]"
                      >
                        Dismiss
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Client Questions section */}
          <section
            aria-labelledby="questions-heading"
            className="rounded-xl border border-[#E7E5DE] bg-[#FFFFFF] p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2
                id="questions-heading"
                className="text-sm font-semibold text-[#252923]"
              >
                Client questions
              </h2>
              <span className="text-xs text-[#686B63]">
                Nothing is sent automatically.
              </span>
            </div>
            <label htmlFor="client-questions-editor" className="sr-only">
              Editable client questions message
            </label>
            <textarea
              ref={questionsRef}
              id="client-questions-editor"
              value={questionsText}
              onChange={(e) => setQuestionsText(e.target.value)}
              rows={7}
              className="w-full resize-y rounded-lg border border-[#686B63] bg-[#FFFFFF] p-3 text-sm leading-relaxed text-[#252923] focus:border-[#34796E] focus:outline-none focus:ring-2 focus:ring-[#34796E]/25"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-[#686B63]">
                Edit the message above before copying it to your client thread.
              </p>
              <button
                type="button"
                onClick={handleCopyQuestions}
                className="shrink-0 rounded-lg bg-[#34796E] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#28675E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34796E] focus-visible:ring-offset-2"
              >
                {copied ? "Copied!" : "Copy client message"}
              </button>
            </div>
          </section>
        </div>

        {/* Right rail: Original Client Message in JetBrains Mono */}
        <aside
          aria-labelledby="original-message-heading"
          className="lg:col-span-5"
        >
          <div className="sticky top-6 rounded-xl border border-[#E7E5DE] bg-[#FFFFFF] p-5">
            <div className="mb-3 flex items-center justify-between border-b border-[#E7E5DE] pb-3">
              <h2
                id="original-message-heading"
                className="text-sm font-semibold text-[#252923]"
              >
                Original Client Message
              </h2>
              {activeEvidence && (
                <button
                  type="button"
                  onClick={() => setActiveEvidence(null)}
                  className="text-xs font-medium text-[#686B63] hover:text-[#252923]"
                >
                  Clear highlight
                </button>
              )}
            </div>
            <div className="max-h-[70vh] overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#252923]">
              {renderHighlightedText(originalMessage, activeEvidence)}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
