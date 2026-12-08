"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Eye, Shield, X } from "lucide-react";
import type { MaskReplacement, PrivacyMode } from "@/lib/types";
import { maskClientText } from "@/lib/privacy";
import { Button, StatusChip } from "./ui/Primitives";

interface PrivacyReviewModalProps {
  open: boolean;
  originalText: string;
  privacyMode: PrivacyMode;
  onClose: () => void;
  onUseOffline: () => void;
  onConfirmSend: (maskedText: string, replacements: MaskReplacement[]) => void;
}

export function PrivacyReviewModal({
  open,
  originalText,
  privacyMode,
  onClose,
  onUseOffline,
  onConfirmSend,
}: PrivacyReviewModalProps) {
  const [customPhrases, setCustomPhrases] = useState<string[]>([]);
  const [phraseInput, setPhraseInput] = useState("");
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());
  const [maskBudgets, setMaskBudgets] = useState(true);
  const [showOriginal, setShowOriginal] = useState(false);

  // RAM-only map of placeholder -> original value (never persisted to storage)
  const ramTokenMapRef = useRef<Map<string, string>>(new Map());
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const maskResult = useMemo(() => {
    if (privacyMode === "quick_ai") {
      return {
        maskedText: originalText,
        replacements: [] as MaskReplacement[],
      };
    }
    return maskClientText(originalText, {
      maskBudgets,
      customPhrases,
      removedIds,
    });
  }, [originalText, privacyMode, maskBudgets, customPhrases, removedIds]);

  useEffect(() => {
    const map = new Map<string, string>();
    for (const r of maskResult.replacements) {
      map.set(r.placeholder, r.original);
    }
    ramTokenMapRef.current = map;
  }, [maskResult]);

  useEffect(() => {
    if (open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      closeBtnRef.current?.focus();
    } else if (previousFocusRef.current) {
      const target = previousFocusRef.current;
      previousFocusRef.current = null;
      requestAnimationFrame(() => {
        if (target.isConnected) target.focus();
      });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddPhrase = () => {
    const trimmed = phraseInput.trim();
    if (!trimmed) return;
    if (!customPhrases.includes(trimmed)) {
      setCustomPhrases((prev) => [...prev, trimmed]);
    }
    setPhraseInput("");
  };

  const handleRemoveReplacement = (id: string) => {
    setRemovedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const renderHighlightedPayload = () => {
    const tokens = maskResult.replacements.map((r) => r.placeholder);
    if (tokens.length === 0) return maskResult.maskedText;
    const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const splitRe = new RegExp(`(${escaped.join("|")})`, "g");
    const parts = maskResult.maskedText.split(splitRe);
    return parts.map((part, idx) =>
      tokens.includes(part) ? (
        <span key={idx} className="font-medium text-[#34796e]">
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-dialog-title"
      className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-[rgba(37,41,35,0.45)] p-4 pt-12 sm:pt-[120px]"
    >
      <div className="animate-silk-modal flex w-full max-w-[720px] flex-col gap-[14px] rounded-[12px] border border-divider bg-surface p-[24px] shadow-[0_8px_24px_rgba(37,41,35,0.14)]">
        {/* Dialog header */}
        <div className="flex items-center gap-[8px]">
          <Shield className="h-[20px] w-[20px] text-teal" />
          <h2
            id="privacy-dialog-title"
            className="text-[16px] font-semibold leading-[24px] text-ink"
          >
            Review before sending
          </h2>
          <div className="flex-1" />
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close privacy review"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-ink-muted hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-teal cursor-pointer"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Endpoint notice */}
        <div className="rounded-[8px] bg-[#f7ebd1] px-[12px] py-[10px]">
          <p className="text-[12px] leading-[18px] text-[#7a5416]">
            This text will be sent over HTTPS to an external AI provider.
            BriefReady does not store it. Prefer zero network traffic? Use
            Offline.
          </p>
        </div>

        {/* Outbound payload */}
        <div className="flex flex-col gap-[6px]">
          <div className="flex items-center gap-[6px]">
            <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
              Exact text sent to the AI provider
            </span>
            <div className="flex-1" />
            <StatusChip
              tone="confirmed"
              label={`${maskResult.replacements.length} ${
                maskResult.replacements.length === 1
                  ? "item masked"
                  : "items masked"
              }`}
            />
          </div>
          <div className="rounded-[10px] bg-[#f0eee7] p-[14px]">
            <p className="font-mono text-[13px] leading-[22px] text-[#252923] break-words">
              {renderHighlightedPayload()}
            </p>
          </div>
        </div>

        {/* View original collapsible (only when items are masked) */}
        {maskResult.replacements.length > 0 && (
          <div className="rounded-[10px] border border-[#e7e5de]">
            <button
              type="button"
              aria-expanded={showOriginal}
              onClick={() => setShowOriginal((v) => !v)}
              className="flex w-full items-center gap-[8px] px-[12px] py-[10px] text-left focus-visible:outline-2 focus-visible:outline-[#34796e]"
            >
              <Eye className="h-[16px] w-[16px] text-[#686b63]" />
              <span className="flex-1 text-[14px] leading-[22px] text-[#252923]">
                {showOriginal
                  ? "Hide original text"
                  : "View original text (hidden by default)"}
              </span>
              {showOriginal ? (
                <ChevronUp className="h-[16px] w-[16px] text-[#686b63]" />
              ) : (
                <ChevronDown className="h-[16px] w-[16px] text-[#686b63]" />
              )}
            </button>
            {showOriginal && (
              <div className="border-t border-[#e7e5de] bg-[#f7f6f2] px-[12px] py-[10px]">
                <p className="font-mono text-[13px] leading-[22px] text-[#252923] break-words">
                  {originalText}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Replacements */}
        {privacyMode !== "quick_ai" && (
          <>
            <div className="flex flex-col gap-[6px]">
              <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
                Replacements
              </span>
              {maskResult.replacements.length === 0 ? (
                <p className="text-[12px] leading-[18px] text-[#686b63]">
                  No sensitive phrases currently masked.
                </p>
              ) : (
                <div className="flex flex-col gap-[6px]">
                  {maskResult.replacements.map((rep) => (
                    <div
                      key={rep.id}
                      className="flex flex-wrap items-center gap-[10px] rounded-[10px] border border-[#e7e5de] bg-white px-[12px] py-[8px]"
                    >
                      <span className="font-mono text-[13px] leading-[22px] text-[#34796e]">
                        {rep.placeholder}
                      </span>
                      <StatusChip tone="neutral" label={rep.source} />
                      <span className="text-[12px] leading-[18px] text-[#686b63]">
                        Original:{" "}
                        {showOriginal
                          ? ramTokenMapRef.current.get(rep.placeholder) ??
                            rep.original
                          : "••••••"}
                      </span>
                      <div className="flex-1" />
                      <Button
                        variant="ghost"
                        onClick={() => handleRemoveReplacement(rep.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Manual redaction */}
            <div className="flex flex-wrap items-end gap-[8px]">
              <div className="flex min-w-[200px] flex-1 flex-col gap-[6px]">
                <label
                  htmlFor="mask-phrase-input"
                  className="text-[12px] font-medium leading-[16px] text-[#686b63]"
                >
                  Mask another phrase
                </label>
                <input
                  id="mask-phrase-input"
                  type="text"
                  value={phraseInput}
                  onChange={(e) => setPhraseInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddPhrase();
                    }
                  }}
                  placeholder="e.g. a client or product name"
                  className="h-[40px] w-full rounded-[10px] border border-[#cfcdc3] bg-white px-[12px] text-[14px] text-[#252923] placeholder:text-[#686b63]/60 focus:border-[#34796e] focus:outline-none"
                />
              </div>
              <Button variant="secondary" onClick={handleAddPhrase}>
                Add
              </Button>
            </div>

            {/* Budget toggle */}
            <label className="flex cursor-pointer items-center gap-[12px] select-none">
              <button
                type="button"
                role="switch"
                aria-checked={maskBudgets}
                onClick={() => setMaskBudgets((v) => !v)}
                className={`relative inline-flex h-[24px] w-[40px] shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[#34796e] ${
                  maskBudgets ? "bg-[#34796e]" : "bg-[#cfcdc3]"
                }`}
              >
                <span
                  className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white transition-transform ${
                    maskBudgets ? "translate-x-[19px]" : "translate-x-[3px]"
                  }`}
                />
              </button>
              <span className="text-[14px] leading-[22px] text-[#252923]">
                Also mask budgets and amounts (Budget_1)
              </span>
            </label>
          </>
        )}

        {/* Dialog actions */}
        <div className="flex flex-wrap items-center justify-end gap-[8px] pt-1">
          <Button variant="secondary" onClick={onUseOffline}>
            Use Offline
          </Button>
          <Button
            variant="primary"
            onClick={() =>
              onConfirmSend(maskResult.maskedText, maskResult.replacements)
            }
          >
            {privacyMode === "quick_ai"
              ? "Send text to AI"
              : maskResult.replacements.length === 0
              ? "Send text to AI (no sensitive items found)"
              : "Send masked text to AI"}
          </Button>
        </div>
      </div>
    </div>
  );
}
