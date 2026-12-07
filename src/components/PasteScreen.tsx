"use client";

import { Lock } from "lucide-react";
import type {
  InstantScanResult,
  PrivacyMode,
  ProjectTypeOption,
  SampleKey,
} from "@/lib/types";
import { SAMPLES } from "@/lib/samples";
import { Button, SegmentGroup, StatusChip } from "./ui/Primitives";

interface PasteScreenProps {
  message: string;
  onMessageChange: (value: string) => void;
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
  const charCount = message.length;
  const isValidLength = message.trim().length >= 10 && charCount <= 10000;

  return (
    <section
      aria-labelledby="paste-heading"
      className="mx-auto w-full max-w-[880px] px-4 py-8 sm:px-0"
    >
      <div className="flex flex-col gap-[20px]">
        {/* Heading */}
        <div className="flex flex-col gap-[4px]">
          <h1
            id="paste-heading"
            className="text-[20px] font-semibold leading-[28px] text-[#252923]"
          >
            Paste a client message.
          </h1>
          <p className="text-[14px] leading-[22px] text-[#686b63]">
            10–10,000 characters. Nothing leaves your browser until you review
            it.
          </p>
        </div>

        {/* Samples */}
        <div className="flex flex-wrap items-center gap-[8px]">
          <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
            Try a sample
          </span>
          {SAMPLE_LIST.map((key) => {
            const preset = SAMPLES[key];
            const isSelected = activeSample === key;
            return (
              <Button
                key={key}
                variant="secondary"
                onClick={() => onSelectSample(key)}
                className={
                  isSelected
                    ? "!border-[#34796e] !bg-[#e5f0ec] !text-[#1f5a4b]"
                    : ""
                }
              >
                {preset.label}
              </Button>
            );
          })}
        </div>

        {/* Composer */}
        <div className="overflow-hidden rounded-[12px] border border-[#e7e5de] bg-white">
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
            className="min-h-[150px] w-full resize-y bg-white p-[20px] text-[16px] leading-[24px] text-[#252923] placeholder:text-[#686b63]/60 focus:outline-none"
          />

          <div className="h-px w-full bg-[#e7e5de]" />

          <div className="flex flex-wrap items-center gap-[10px] py-[8px] pl-[8px] pr-[16px]">
            <Button
              variant="ghost"
              onClick={() => onMessageChange("")}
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
                instantScan.vagueTerms.length === 1 ? "vague term" : "vague terms"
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
                instantScan.negations.length === 1 ? "negation" : "negations"
              }`}
            />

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
              <div className="flex items-center gap-[8px]">
                <RadioDot selected={privacyMode === "quick_ai"} />
                <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                  Quick AI
                </span>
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
              </div>
              <p className="text-[12px] leading-[18px] text-[#686b63]">
                Hides names, emails, phones and amounts first. You review
                exactly what is sent.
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
              <div className="flex items-center gap-[8px]">
                <RadioDot selected={privacyMode === "offline"} />
                <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                  100% Local Offline
                </span>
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
            variant="secondary"
            disabled={!isValidLength}
            onClick={onUseOffline}
          >
            Use Offline
          </Button>
          <Button
            variant="primary"
            disabled={!isValidLength}
            onClick={onReviewScope}
          >
            Review scope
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
