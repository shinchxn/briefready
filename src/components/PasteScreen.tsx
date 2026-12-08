"use client";

import { useMemo, useState } from "react";
import { Check, HelpCircle, Lock } from "lucide-react";
import type {
  InstantScanResult,
  PrivacyMode,
  ProjectTypeOption,
  SampleKey,
} from "@/lib/types";
import { SAMPLES } from "@/lib/samples";
import { scanClientMessage } from "@/lib/scanner/vagueTerms";
import { Button, SegmentGroup, StatusChip } from "./ui/Primitives";

interface PasteScreenProps {
  message: string;
  onMessageChange: (value: string) => void;
  onClearMessage: () => void;
  activeSample: SampleKey | null;
  onSelectSample: (sample: SampleKey) => void;
  projectType: ProjectTypeOption;
  onProjectTypeChange: (type: ProjectTypeOption) => void;
  privacyMode: PrivacyMode;
  onPrivacyModeChange: (mode: PrivacyMode) => void;
  instantScan: InstantScanResult;
  onUseOffline: () => void;
  onReviewScope: () => void;
}

const PROJECT_TYPE_OPTIONS: { value: ProjectTypeOption; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "website", label: "Website" },
  { value: "app", label: "Web / Mobile app" },
  { value: "design", label: "Design / Branding" },
  { value: "copy", label: "Content / Copy" },
  { value: "general", label: "General" },
];

const SAMPLE_LIST: SampleKey[] = ["bakery", "org", "brand"];

export function PasteScreen({
  message,
  onMessageChange,
  onClearMessage,
  activeSample,
  onSelectSample,
  projectType,
  onProjectTypeChange,
  privacyMode,
  onPrivacyModeChange,
  instantScan,
  onUseOffline,
  onReviewScope,
}: PasteScreenProps) {
  const [showScanHelp, setShowScanHelp] = useState(false);
  const charCount = message.length;
  const isValidLength = message.trim().length >= 10 && charCount <= 10000;

  // Compute plain-React inline highlight segments for vague terms & explicit exclusions
  const highlightSegments = useMemo(() => {
    if (!message.trim()) return [];
    const scan = scanClientMessage(message);
    const active = scan.spans.filter(
      (s) => s.kind === "vague" || s.kind === "negation"
    );
    if (active.length === 0) return [];

    // Deduplicate overlapping spans (keep earliest/longest)
    const nonOverlapping: typeof active = [];
    for (const sp of active) {
      const last = nonOverlapping[nonOverlapping.length - 1];
      if (!last || sp.start >= last.end) {
        nonOverlapping.push(sp);
      }
    }

    const segments: {
      text: string;
      kind: "plain" | "vague" | "negation";
    }[] = [];
    let cursor = 0;
    for (const sp of nonOverlapping) {
      if (sp.start > cursor) {
        segments.push({ text: message.slice(cursor, sp.start), kind: "plain" });
      }
      segments.push({
        text: message.slice(sp.start, sp.end),
        kind: sp.kind === "negation" ? "negation" : "vague",
      });
      cursor = sp.end;
    }
    if (cursor < message.length) {
      segments.push({ text: message.slice(cursor), kind: "plain" });
    }
    return segments;
  }, [message]);

  return (
    <section
      aria-labelledby="paste-heading"
      className="mx-auto w-full max-w-[880px] px-4 py-8 sm:px-0"
    >
      <div className="flex flex-col gap-[20px]">
        {/* Outcome Headline */}
        <div className="flex flex-col gap-[4px]">
          <h1
            id="paste-heading"
            className="text-[20px] font-semibold leading-[28px] text-[#252923]"
          >
            Paste a messy client message — get a quote-ready scope brief and
            polite clarifying questions in seconds.
          </h1>
          <p className="text-[14px] leading-[22px] text-[#686b63]">
            10–10,000 characters. Nothing leaves your browser until you review
            it.
          </p>
        </div>

        {/* Composer */}
        <div className="overflow-visible rounded-[12px] border border-[#e7e5de] bg-white">
          {/* Separated helper bar for Samples */}
          <div className="flex flex-wrap items-center gap-[8px] rounded-t-[12px] border-b border-[#e7e5de] bg-[#f7f6f2]/70 px-[16px] py-[10px]">
            <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
              Try a sample:
            </span>
            {SAMPLE_LIST.map((key) => {
              const preset = SAMPLES[key];
              const isSelected = activeSample === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectSample(key)}
                  className={`inline-flex min-h-[44px] items-center rounded-[8px] border px-[12px] text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal cursor-pointer ${
                    isSelected
                      ? "border-teal bg-teal-soft text-[#1f5a4b]"
                      : "border-divider-strong bg-surface text-ink hover:bg-subtle"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <label htmlFor="client-message-input" className="sr-only">
            Client message
          </label>
          <textarea
            id="client-message-input"
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            maxLength={10000}
            rows={5}
            placeholder="Paste an email, Slack message, or WhatsApp note from your client..."
            className="min-h-[140px] w-full resize-y bg-white p-[20px] text-[16px] leading-[24px] text-[#252923] placeholder:text-[#686b63]/60 focus:outline-none"
          />

          {/* Plain React text-node inline highlight preview */}
          {highlightSegments.length > 0 && (
            <div className="border-t border-[#e7e5de] bg-[#f7f6f2]/50 px-[20px] py-[10px]">
              <p className="mb-[4px] text-[11px] font-medium uppercase tracking-wide text-[#686b63]">
                Detected triggers
              </p>
              <p className="text-[13px] leading-[21px] text-[#252923]">
                {highlightSegments.map((seg, i) =>
                  seg.kind === "vague" ? (
                    <mark
                      key={i}
                      className="rounded-[3px] bg-[#f7ebd1] px-[3px] py-[1px] text-[#7a5416] underline decoration-[#7a5416]/60"
                    >
                      {seg.text}
                    </mark>
                  ) : seg.kind === "negation" ? (
                    <mark
                      key={i}
                      className="rounded-[3px] bg-[#f4e1df] px-[3px] py-[1px] text-[#8a3a33] underline decoration-[#8a3a33]/60"
                    >
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={i}>{seg.text}</span>
                  )
                )}
              </p>
            </div>
          )}

          <div className="h-px w-full bg-[#e7e5de]" />

          <div className="relative flex flex-wrap items-center gap-[10px] py-[8px] pl-[8px] pr-[16px]">
            <Button
              variant="ghost"
              onClick={onClearMessage}
              disabled={charCount === 0}
            >
              Clear
            </Button>

            <span className="text-[12px] leading-[18px] text-[#686b63]">
              Instant scan
            </span>

            <StatusChip
              tone="unclear"
              label={`${instantScan.vagueTerms.length} ${
                instantScan.vagueTerms.length === 1
                  ? "vague term"
                  : "vague terms"
              }`}
            />
            <StatusChip
              tone="neutral"
              label={`${instantScan.dates.length} ${
                instantScan.dates.length === 1 ? "date" : "dates"
              }`}
            />
            <StatusChip
              tone="excluded"
              label={`${instantScan.negations.length} ${
                instantScan.negations.length === 1
                  ? "explicit exclusion"
                  : "explicit exclusions"
              }`}
            />

            <div className="relative">
              <button
                type="button"
                aria-label="Explain instant scan indicators"
                aria-expanded={showScanHelp}
                aria-describedby="instant-scan-tooltip"
                onClick={() => setShowScanHelp((v) => !v)}
                onMouseEnter={() => setShowScanHelp(true)}
                onMouseLeave={() => setShowScanHelp(false)}
                onFocus={() => setShowScanHelp(true)}
                onBlur={() => setShowScanHelp(false)}
                className="inline-flex min-h-[44px] min-w-[44px] -m-2 items-center justify-center rounded-full text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-teal cursor-pointer"
              >
                <span className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-full border border-divider-strong bg-canvas">
                  <HelpCircle className="h-[13px] w-[13px]" />
                </span>
              </button>

              {showScanHelp && (
                <div
                  id="instant-scan-tooltip"
                  role="tooltip"
                  className="absolute bottom-full left-0 z-30 mb-2 w-[290px] rounded-[10px] border border-[#e7e5de] bg-white p-[12px] text-[12px] leading-[18px] text-[#252923] shadow-[0_8px_24px_rgba(37,41,35,0.14)]"
                >
                  <p className="font-semibold text-[#252923]">
                    Why these matter before quoting:
                  </p>
                  <ul className="mt-1.5 flex flex-col gap-1 text-[#686b63]">
                    <li>
                      <strong className="text-[#7a5416]">Vague terms:</strong>{" "}
                      Subjective words like “modern” or “quickly” that cause
                      scope creep if unclarified.
                    </li>
                    <li>
                      <strong className="text-[#4f524b]">Dates:</strong>{" "}
                      Calendar deadlines detected automatically.
                    </li>
                    <li>
                      <strong className="text-[#8a3a33]">
                        Explicit exclusions:
                      </strong>{" "}
                      Items the client ruled out (“no…”, “skip…”), kept out of
                      deliverables.
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <div className="flex-1" />

            <span className="text-[12px] leading-[18px] text-[#686b63] tabular-nums">
              {charCount.toLocaleString()} / 10,000
            </span>
          </div>
        </div>

        {/* Project type */}
        <div className="flex flex-col gap-[8px]">
          <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
            Project type
          </span>
          <SegmentGroup
            ariaLabel="Project type"
            items={PROJECT_TYPE_OPTIONS}
            value={projectType}
            onChange={onProjectTypeChange}
          />
        </div>

        {/* Privacy mode */}
        <div className="flex flex-col gap-[8px]">
          <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
            Privacy mode
          </span>
          <div
            role="radiogroup"
            aria-label="Privacy mode"
            className="grid grid-cols-1 gap-[12px] md:grid-cols-3"
          >
            {/* Quick AI */}
            <button
              type="button"
              role="radio"
              aria-checked={privacyMode === "quick_ai"}
              onClick={() => onPrivacyModeChange("quick_ai")}
              className={`flex flex-col gap-[6px] rounded-[12px] px-[16px] py-[14px] text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34796e] ${
                privacyMode === "quick_ai"
                  ? "border-2 border-[#34796e] bg-[#e5f0ec]"
                  : "border border-[#e7e5de] bg-white hover:border-[#cfcdc3]"
              }`}
            >
              <div className="flex w-full items-center gap-[8px]">
                <RadioDot selected={privacyMode === "quick_ai"} />
                <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                  Quick AI
                </span>
                <span className="flex-1" />
                {privacyMode === "quick_ai" && <SelectedCheckBadge />}
              </div>
              <p className="text-[12px] leading-[18px] text-[#686b63]">
                Sends your text as written to an external AI provider. Most
                accurate, least private.
              </p>
            </button>

            {/* Privacy Mask */}
            <button
              type="button"
              role="radio"
              aria-checked={privacyMode === "masked_ai"}
              onClick={() => onPrivacyModeChange("masked_ai")}
              className={`flex flex-col gap-[6px] rounded-[12px] px-[16px] py-[14px] text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34796e] ${
                privacyMode === "masked_ai"
                  ? "border-2 border-[#34796e] bg-[#e5f0ec]"
                  : "border border-[#e7e5de] bg-white hover:border-[#cfcdc3]"
              }`}
            >
              <div className="flex w-full items-center gap-[8px]">
                <RadioDot selected={privacyMode === "masked_ai"} />
                <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                  Privacy Mask
                </span>
                <span className="flex-1" />
                <StatusChip tone="confirmed" label="Default" />
                {privacyMode === "masked_ai" && <SelectedCheckBadge />}
              </div>
              <p className="text-[12px] leading-[18px] text-[#686b63]">
                Hides names, emails, phones and amounts first. You review
                exactly what is sent.
              </p>
              <p className="font-mono text-[11px] leading-[16px] text-[#1f5a4b]">
                e.g. &quot;Apollo Corp&quot; → [Organization_A]
              </p>
            </button>

            {/* 100% Local Offline */}
            <button
              type="button"
              role="radio"
              aria-checked={privacyMode === "offline"}
              onClick={() => onPrivacyModeChange("offline")}
              className={`flex flex-col gap-[6px] rounded-[12px] px-[16px] py-[14px] text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34796e] ${
                privacyMode === "offline"
                  ? "border-2 border-[#34796e] bg-[#e5f0ec]"
                  : "border border-[#e7e5de] bg-white hover:border-[#cfcdc3]"
              }`}
            >
              <div className="flex w-full items-center gap-[8px]">
                <RadioDot selected={privacyMode === "offline"} />
                <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                  100% Local Offline
                </span>
                <span className="flex-1" />
                {privacyMode === "offline" && <SelectedCheckBadge />}
              </div>
              <p className="text-[12px] leading-[18px] text-[#686b63]">
                Rule-based scan in your browser. Reduced accuracy · 0 network
                requests.
              </p>
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-[12px]">
          <div className="flex items-center gap-[6px]">
            <Lock className="h-[14px] w-[14px] text-[#686b63]" />
            <span className="text-[12px] leading-[18px] text-[#686b63]">
              Your original message is never edited.
            </span>
          </div>

          <div className="flex-1" />

          <Button
            variant="ghost"
            disabled={!isValidLength}
            onClick={onUseOffline}
            className="text-[#686b63] hover:text-[#252923]"
          >
            Use Offline
          </Button>
          <Button
            variant="primary"
            disabled={!isValidLength}
            onClick={onReviewScope}
          >
            Check scope →
          </Button>
        </div>
      </div>
    </section>
  );
}

function RadioDot({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full border ${
        selected
          ? "border-[#34796e] bg-white"
          : "border-[#cfcdc3] bg-white"
      }`}
    >
      {selected && (
        <span className="h-[8px] w-[8px] rounded-full bg-[#34796e]" />
      )}
    </span>
  );
}

function SelectedCheckBadge() {
  return (
    <span
      aria-hidden="true"
      className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#34796e] text-white"
    >
      <Check className="h-[11px] w-[11px]" strokeWidth={2.75} />
    </span>
  );
}
