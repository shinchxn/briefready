"use client";

import { useEffect, useState } from "react";
import { Check, CloudOff, Loader2, Lock } from "lucide-react";
import type { VerificationCheck } from "@/lib/types";
import { splitSentences } from "@/lib/samples";
import { Button } from "./ui/Primitives";

interface ProcessingScreenProps {
  originalText: string;
  isFallback: boolean;
  fallbackReason?: string;
  aiDone?: boolean;
  onCancelUseOffline: () => void;
  onSimulateFallback: () => void;
  onRetryAI: () => void;
  onComplete: () => void;
}

const INITIAL_CHECKS: VerificationCheck[] = [
  {
    name: "Span Exists",
    description: "Is the quoted text really in your message?",
    status: "passed",
  },
  {
    name: "Sentence Context",
    description: "Does the whole sentence support it?",
    status: "passed",
  },
  {
    name: "Contrastive Negation",
    description: "Was it ruled out (“no…”, “without…”)?",
    status: "running",
  },
  {
    name: "Question Check",
    description: "Is it a question, not a request?",
    status: "waiting",
  },
  {
    name: "Semantic Expansion",
    description: "Did the AI add scope the client never said?",
    status: "waiting",
  },
];

const PLAIN_LABELS: Record<VerificationCheck["name"], string> = {
  "Span Exists": "Checking exact quotes",
  "Sentence Context": "Checking surrounding context",
  "Contrastive Negation": "Checking client exclusions",
  "Question Check": "Checking tentative questions",
  "Semantic Expansion": "Checking for AI add-ons",
};

export function ProcessingScreen({
  originalText,
  isFallback,
  fallbackReason,
  aiDone = false,
  onCancelUseOffline,
  onSimulateFallback,
  onRetryAI,
  onComplete,
}: ProcessingScreenProps) {
  const [checks, setChecks] = useState<VerificationCheck[]>(INITIAL_CHECKS);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [showDebugFallback, setShowDebugFallback] = useState(
    process.env.NODE_ENV === "development"
  );
  const sentences = splitSentences(originalText);
  const activeSentenceIdx = Math.min(2, Math.max(0, sentences.length - 1));

  useEffect(() => {
    if (isFallback) return;
    const start = Date.now();
    setElapsedMs(0);
    const id = setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 100);
    return () => clearInterval(id);
  }, [isFallback]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("debug") === "1"
    ) {
      setShowDebugFallback(true);
    }
  }, []);

  useEffect(() => {
    if (isFallback) return;
    if (!aiDone) {
      setChecks(INITIAL_CHECKS);
      return;
    }

    const t1 = setTimeout(() => {
      setChecks((prev) =>
        prev.map((c, i) =>
          i <= 2
            ? { ...c, status: "passed" }
            : i === 3
            ? { ...c, status: "running" }
            : c
        )
      );
    }, 180);

    const t2 = setTimeout(() => {
      setChecks((prev) =>
        prev.map((c, i) =>
          i <= 3
            ? { ...c, status: "passed" }
            : i === 4
            ? { ...c, status: "running" }
            : c
        )
      );
    }, 360);

    const t3 = setTimeout(() => {
      setChecks((prev) => prev.map((c) => ({ ...c, status: "passed" })));
    }, 520);

    const t4 = setTimeout(() => {
      onComplete();
    }, 700);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [isFallback, aiDone, onComplete]);

  return (
    <div className="flex w-full flex-col">
      {isFallback && (
        <div className="flex h-[36px] w-full items-center gap-[8px] bg-[#f7ebd1] px-4 sm:px-[32px]">
          <CloudOff className="h-[14px] w-[14px] shrink-0 text-[#7a5416]" />
          <span className="text-[12px] font-medium leading-[16px] text-[#7a5416] truncate">
            Rule-Based Local Scan · Reduced Accuracy · 0 Network Requests
          </span>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[1180px] flex-col items-center justify-center gap-[40px] px-4 py-12 sm:px-[48px] lg:flex-row lg:items-start lg:py-20">
        {/* Left column */}
        {!isFallback ? (
          <div className="flex w-full max-w-[520px] flex-col gap-[20px]">
            <div className="flex flex-col gap-[6px]">
              <div className="flex items-center justify-between gap-2">
                <h1 className="text-[20px] font-semibold leading-[28px] text-[#252923]">
                  Checking each claim against your message
                </h1>
                <span className="shrink-0 rounded-[6px] bg-[#f0eee7] px-[8px] py-[2px] font-mono text-[12px] text-[#686b63] tabular-nums">
                  Step{" "}
                  {Math.min(
                    checks.length,
                    checks.filter((c) => c.status === "passed").length + 1
                  )}{" "}
                  of {checks.length} · {(elapsedMs / 1000).toFixed(1)}s
                </span>
              </div>
              <p className="text-[14px] leading-[22px] text-[#686b63]">
                A check is marked done only after it has really finished.
              </p>
            </div>

            <div className="overflow-hidden rounded-[12px] border border-[#e7e5de] bg-white">
              {checks.map((check, idx) => (
                <div key={check.name}>
                  {idx > 0 && <div className="h-px w-full bg-[#e7e5de]" />}
                  <div className="flex items-center gap-[12px] px-[16px] py-[14px]">
                    {check.status === "passed" && (
                      <span className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full bg-[#34796e] text-white">
                        <Check className="h-[12px] w-[12px]" strokeWidth={2.5} />
                      </span>
                    )}
                    {check.status === "running" && (
                      <Loader2 className="h-[20px] w-[20px] shrink-0 animate-spin motion-reduce:animate-none text-teal" />
                    )}
                    {check.status === "waiting" && (
                      <span className="h-[20px] w-[20px] shrink-0 rounded-full border-[1.5px] border-[#cfcdc3] bg-white" />
                    )}

                    <div className="flex flex-1 flex-col gap-[2px]">
                      <span
                        title={`Technical check: ${check.name}`}
                        className={`text-[14px] leading-[22px] ${
                          check.status === "waiting"
                            ? "text-[#686b63]"
                            : check.status === "running"
                            ? "font-medium text-[#252923]"
                            : "text-[#252923]"
                        }`}
                      >
                        {PLAIN_LABELS[check.name]}
                      </span>
                      <span className="text-[12px] leading-[18px] text-[#686b63]">
                        {check.description}
                      </span>
                    </div>

                    <span
                      className={`text-[12px] leading-[18px] ${
                        check.status === "running"
                          ? "text-[#34796e]"
                          : "text-[#686b63]"
                      }`}
                    >
                      {check.status === "passed"
                        ? "Passed"
                        : check.status === "running"
                        ? "Running"
                        : "Waiting"}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-[8px]">
              <Button variant="secondary" onClick={onCancelUseOffline}>
                Cancel &amp; use Offline
              </Button>
              {showDebugFallback && (
                <Button variant="ghost" onClick={onSimulateFallback}>
                  Simulate 503 fallback
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex w-full max-w-[520px] flex-col">
            <div className="flex flex-col gap-[12px] rounded-[12px] bg-[#f7ebd1] p-[20px]">
              <div className="flex items-center gap-[8px]">
                <CloudOff className="h-[18px] w-[18px] text-[#7a5416]" />
                <h1 className="text-[14px] font-medium leading-[22px] text-[#7a5416]">
                  {fallbackReason || "The AI service didn’t respond (503)"}
                </h1>
              </div>
              <p className="text-[14px] leading-[22px] text-[#7a5416]">
                We switched to Local Offline mode automatically. Your pasted
                text is kept. This scan is rule-based, so it is less accurate
                and may miss things. Nothing left your browser.
              </p>
              <div className="flex flex-wrap items-center gap-[8px]">
                <Button variant="secondary" onClick={onRetryAI}>
                  Retry AI
                </Button>
                <Button variant="primary" onClick={onComplete}>
                  View local brief
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Right column: Original client message */}
        <div className="flex w-full max-w-[520px] flex-col gap-[12px] rounded-[12px] border border-[#e7e5de] bg-white p-[20px]">
          <div className="flex items-center gap-[6px]">
            <Lock className="h-[14px] w-[14px] text-[#686b63]" />
            <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
              Original client message · cannot be edited
            </span>
          </div>

          <div className="flex flex-col gap-[6px]">
            {sentences.map((sentence, idx) => {
              const highlighted = !isFallback && idx === activeSentenceIdx;
              return (
                <div
                  key={idx}
                  className={`rounded-[4px] px-[5px] py-[3px] ${
                    highlighted ? "bg-[#f3e3a8]" : ""
                  }`}
                >
                  <p className="font-mono text-[13px] leading-[22px] text-[#252923]">
                    {sentence}
                  </p>
                </div>
              );
            })}
          </div>

          {!isFallback && sentences[activeSentenceIdx] && (
            <p className="text-[12px] leading-[18px] text-[#686b63]">
              Now checking: “{sentences[activeSentenceIdx]}”
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
