"use client";

import { Ban } from "lucide-react";
import type { BriefWorkspaceData, ScopeItem } from "@/lib/types";
import { StatusChip } from "./ui/Primitives";
import type { SelectedProvenance } from "./OriginalMessageRail";

interface ExclusionsTabProps {
  brief: BriefWorkspaceData;
  selectedItemId: string | null;
  onSelectProvenance: (id: string, prov: SelectedProvenance) => void;
}

export function ExclusionsTab({
  brief,
  selectedItemId,
  onSelectProvenance,
}: ExclusionsTabProps) {
  const selectExclusion = (item: ScopeItem) => {
    onSelectProvenance(item.id, {
      title: item.title,
      chipLabel: "Excluded",
      chipTone: "excluded",
      enclosingSentence: item.enclosingSentence ?? item.quote,
      explanation:
        item.explanation ??
        "A negation applies to this phrase, so it is excluded.",
      checksPassed: item.checksPassed,
    });
  };

  return (
    <div className="flex flex-col gap-[12px] px-4 py-[16px] sm:px-[32px]">
      <p className="text-[14px] leading-[22px] text-[#686b63]">
        Explicitly excluded. These can never become deliverables or part of a
        price.
      </p>

      <div className="flex items-center gap-[6px]">
        <h2 className="text-[12px] font-medium leading-[16px] text-[#686b63]">
          Explicitly excluded
        </h2>
        <span className="text-[12px] leading-[16px] text-[#686b63]">
          {brief.excluded.length}
        </span>
      </div>

      {brief.excluded.length === 0 ? (
        <div className="rounded-[12px] border border-[#e7e5de] bg-white p-[20px]">
          <p className="text-[14px] leading-[22px] text-[#686b63]">
            No explicit exclusions were detected in the client’s message.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-[12px]">
          {brief.excluded.map((item) => {
            const isSelected = selectedItemId === item.id;
            return (
              <div key={item.id} className="flex flex-col gap-[12px]">
                <button
                  type="button"
                  onClick={() => selectExclusion(item)}
                  className={`flex w-full items-center gap-[12px] rounded-[12px] border px-[16px] py-[12px] text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#34796e] ${
                    isSelected
                      ? "border-[#34796e] bg-[#e5f0ec]/40"
                      : "border-[#e7e5de] bg-white hover:border-[#cfcdc3]"
                  }`}
                >
                  <Ban className="h-[18px] w-[18px] shrink-0 text-[#8a3a33]" />
                  <div className="flex flex-1 flex-col gap-[2px]">
                    <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                      {item.title}
                    </span>
                    <span className="font-mono text-[12px] leading-[18px] text-[#686b63]">
                      {item.detail}
                    </span>
                  </div>
                  <StatusChip tone="excluded" label="Excluded" />
                </button>

                {item.reason && (
                  <div className="rounded-[12px] border border-[#e7e5de] bg-white p-[17px]">
                    <span className="mb-[6px] block text-[12px] font-medium leading-[16px] text-[#686b63]">
                      Why it’s excluded
                    </span>
                    <p className="text-[14px] leading-[22px] text-[#252923]">
                      {item.reason}
                    </p>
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
