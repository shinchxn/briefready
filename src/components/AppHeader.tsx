"use client";

import { CloudOff, Shield, Zap } from "lucide-react";
import type { PrivacyMode } from "@/lib/types";
import { Button } from "./ui/Primitives";

interface AppHeaderProps {
  projectTitle: string;
  privacyMode: PrivacyMode;
  saveDraft: boolean;
  onToggleSaveDraft: () => void;
  onHome: () => void;
  onNewBrief: () => void;
  onOpenExport: () => void;
  onReviewScope: () => void;
  canExport: boolean;
  showReviewScope?: boolean;
  reviewDisabled?: boolean;
}

const MODE_BADGE: Record<
  PrivacyMode,
  { label: string; Icon: typeof Shield }
> = {
  quick_ai: { label: "Quick AI", Icon: Zap },
  masked_ai: { label: "Privacy Mask", Icon: Shield },
  offline: { label: "Local Offline", Icon: CloudOff },
};

export function AppHeader({
  projectTitle,
  privacyMode,
  saveDraft,
  onToggleSaveDraft,
  onHome,
  onNewBrief,
  onOpenExport,
  onReviewScope,
  canExport,
  showReviewScope = true,
  reviewDisabled = false,
}: AppHeaderProps) {
  const { label, Icon } = MODE_BADGE[privacyMode];

  return (
    <header className="sticky top-0 z-20 w-full border-b border-[#e7e5de] bg-white">
      <div className="mx-auto flex min-h-[64px] max-w-[1440px] flex-wrap items-center gap-[12px] px-4 py-2 sm:px-[32px]">
        <button
          type="button"
          onClick={onHome}
          aria-label="BriefReady home"
          className="inline-flex min-h-[44px] items-center rounded-[8px] px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal cursor-pointer"
        >
          <img
            src="/brand/briefready-primary-logo.png"
            alt="BriefReady"
            width={116}
            height={40}
            className="h-[28px] w-auto object-contain"
          />
        </button>

        <span
          aria-hidden="true"
          className="hidden h-[24px] w-px bg-[#cfcdc3] sm:inline-block"
        />

        <span className="text-[14px] font-normal leading-[22px] text-[#686b63] truncate max-w-[180px] sm:max-w-[240px]">
          {projectTitle || "Untitled brief"}
        </span>

        <span className="inline-flex items-center gap-[6px] rounded-[6px] bg-[#e5f0ec] px-[8px] py-[4px] text-[12px] font-medium leading-[16px] text-[#34796e] whitespace-nowrap">
          <Icon className="h-[12px] w-[12px]" />
          {label}
        </span>

        <div className="hidden flex-1 md:block" />

        <div className="flex w-full flex-wrap items-center justify-end gap-[8px] sm:gap-[12px] md:w-auto">
          <label
            title="Off for privacy — toggle on to keep across reloads"
            className="inline-flex cursor-pointer items-center gap-[8px] select-none"
          >
            <button
              type="button"
              role="switch"
              aria-checked={saveDraft}
              onClick={onToggleSaveDraft}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal cursor-pointer"
            >
              <span
                className={`relative inline-flex h-[18px] w-[32px] items-center rounded-full transition-colors ${
                  saveDraft ? "bg-teal" : "bg-divider-strong"
                }`}
              >
                <span
                  className={`inline-block h-[14px] w-[14px] transform rounded-full bg-white transition-transform ${
                    saveDraft ? "translate-x-[16px]" : "translate-x-[2px]"
                  }`}
                />
              </span>
            </button>
            <span className="flex flex-col">
              <span className="text-[12px] leading-[16px] text-[#686b63] whitespace-nowrap">
                Save draft in browser
              </span>
              {!saveDraft && (
                <span className="hidden text-[11px] leading-[14px] text-[#686b63]/80 xl:inline">
                  Off for privacy — toggle on to keep across reloads
                </span>
              )}
            </span>
          </label>

          <Button variant="ghost" onClick={onNewBrief}>
            New brief
          </Button>

          {canExport && (
            <Button variant="secondary" onClick={onOpenExport}>
              Export
            </Button>
          )}

          {showReviewScope && (
            <Button
              variant="primary"
              disabled={reviewDisabled}
              onClick={onReviewScope}
            >
              Review scope
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
