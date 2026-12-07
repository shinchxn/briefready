"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { QuarantinedItem } from "@/lib/types";
import { Button, StatusChip } from "./ui/Primitives";
import type { SelectedProvenance } from "./OriginalMessageRail";

interface NotInScopeTabProps {
  items: QuarantinedItem[];
  selectedItemId: string | null;
  onSelectProvenance: (id: string, prov: SelectedProvenance) => void;
  onDismissItem: (id: string) => void;
}

export function NotInScopeTab({
  items,
  selectedItemId,
  onSelectProvenance,
  onDismissItem,
}: NotInScopeTabProps) {
  const [expandedWhyIds, setExpandedWhyIds] = useState<Set<string>>(() => {
    const first = items.find((i) => !i.dismissed);
    return first ? new Set([first.id]) : new Set();
  });

  const activeItems = items.filter((i) => !i.dismissed);

  const toggleWhy = (id: string) => {
    setExpandedWhyIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-[12px] px-4 py-[16px] sm:px-[32px]">
      <div className="flex flex-col gap-[4px]">
        <h2 className="text-[16px] font-semibold leading-[24px] text-[#252923]">
          Not in scope · no source evidence
        </h2>
        <p className="text-[14px] leading-[22px] text-[#686b63]">
          The AI suggested these, but nothing in the client’s message supports
          them. They can’t be approved — only dismissed.
        </p>
      </div>

      {activeItems.length === 0 ? (
        <div className="rounded-[12px] border border-[#e7e5de] bg-white p-[20px]">
          <p className="text-[14px] leading-[22px] text-[#686b63]">
            No ungrounded AI suggestions remain.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-[12px]">
          {activeItems.map((item) => {
            const isExpanded = expandedWhyIds.has(item.id);
            const isSelected = selectedItemId === item.id;

            return (
              <div
                key={item.id}
                onClick={() =>
                  onSelectProvenance(item.id, {
                    title: item.title,
                    chipLabel: "",
                    chipTone: "neutral",
                    explanation: item.explanation,
                    noEvidenceReason: item.explanation,
                  })
                }
                className={`flex cursor-pointer flex-col gap-[10px] rounded-[12px] border p-[17px] transition-colors ${
                  isSelected
                    ? "border-[#34796e] bg-[#e5f0ec]/25"
                    : "border-[#e7e5de] bg-white hover:border-[#cfcdc3]"
                }`}
              >
                <div className="flex flex-wrap items-center gap-[10px]">
                  <StatusChip tone="neutral" label="No source evidence" />
                  <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                    {item.title}
                  </span>
                  <div className="flex-1" />
                  <Button
                    variant="secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDismissItem(item.id);
                    }}
                  >
                    Dismiss
                  </Button>
                </div>

                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWhy(item.id);
                  }}
                  className="inline-flex items-center gap-[6px] self-start text-[13px] font-medium leading-[22px] text-[#686b63] hover:text-[#252923]"
                >
                  {isExpanded ? (
                    <ChevronDown className="h-[14px] w-[14px]" />
                  ) : (
                    <ChevronRight className="h-[14px] w-[14px]" />
                  )}
                  <span>Why it’s here</span>
                </button>

                {isExpanded && (
                  <div className="flex flex-col gap-[8px] rounded-[10px] bg-[#f7f6f2] p-[12px]">
                    <span className="text-[12px] leading-[18px] text-[#686b63]">
                      These words never appear in the client’s message:
                    </span>
                    <div className="flex flex-wrap gap-[6px]">
                      {item.ungroundedTerms.map((term) => (
                        <span
                          key={term}
                          className="rounded-[6px] border border-[#e7e5de] bg-white px-[9px] py-[4px] font-mono text-[13px] leading-[22px] text-[#252923]"
                        >
                          {term}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
