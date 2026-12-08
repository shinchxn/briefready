"use client";

import { Check, Lock, Search } from "lucide-react";
import type { VerificationCheckName } from "@/lib/types";
import { splitSentences } from "@/lib/samples";
import { StatusChip, type ChipTone } from "./ui/Primitives";

export interface SelectedProvenance {
  title: string;
  chipLabel: string;
  chipTone: ChipTone;
  enclosingSentence?: string;
  explanation: string;
  checksPassed?: VerificationCheckName[];
  noEvidenceReason?: string;
}

interface OriginalMessageRailProps {
  originalText: string;
  selected: SelectedProvenance | null;
}

export function OriginalMessageRail({
  originalText,
  selected,
}: OriginalMessageRailProps) {
  const sentences = splitSentences(originalText);

  return (
    <aside
      aria-label="Original client message and provenance"
      className="flex w-full flex-col gap-[16px] border-t border-[#e7e5de] bg-[#f7f6f2] p-4 sm:p-[24px] lg:w-[480px] lg:shrink-0 lg:border-l lg:border-t-0"
    >
      {/* Original client message */}
      <div className="flex flex-col gap-[12px] rounded-[12px] border border-[#e7e5de] bg-white p-[20px]">
        <div className="flex items-center gap-[6px]">
          <Lock className="h-[14px] w-[14px] text-[#686b63]" />
          <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
            Original client message · cannot be edited
          </span>
        </div>

        <div className="flex flex-col gap-[6px]">
          {sentences.map((sentence, idx) => {
            const isHighlighted =
              Boolean(selected?.enclosingSentence) &&
              sentence.toLowerCase() ===
                selected?.enclosingSentence?.toLowerCase();
            return (
              <div
                key={idx}
                className={`rounded-[4px] px-[6px] py-[4px] transition-colors ${
                  isHighlighted ? "bg-source-highlight" : ""
                }`}
              >
                <p className="font-mono text-[13px] leading-[22px] text-[#252923]">
                  {sentence}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Provenance readout */}
      {selected && (
        <div className="flex flex-col gap-[12px] rounded-[12px] border border-[#e7e5de] bg-white p-[20px]">
          <div className="flex flex-wrap items-center gap-[10px]">
            {selected.chipLabel && (
              <StatusChip label={selected.chipLabel} tone={selected.chipTone} />
            )}
            <h3 className="text-[14px] font-medium leading-[22px] text-[#252923]">
              {selected.title}
            </h3>
          </div>

          {selected.noEvidenceReason ? (
            <div className="flex flex-col gap-[6px] rounded-[10px] bg-[#f7f6f2] p-[14px]">
              <div className="flex items-center gap-[8px]">
                <Search className="h-[16px] w-[16px] text-[#686b63]" />
                <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
                  No matching source text
                </span>
              </div>
              <p className="text-[12px] leading-[18px] text-[#686b63]">
                {selected.noEvidenceReason}
              </p>
            </div>
          ) : (
            <>
              {selected.enclosingSentence && (
                <>
                  <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
                    Enclosing sentence
                  </span>
                  <div className="border-l-2 border-[#34796e] bg-[#f7f6f2] py-[4px] pl-[12px] pr-[8px]">
                    <p className="font-mono text-[13px] leading-[22px] text-[#252923]">
                      “{selected.enclosingSentence}”
                    </p>
                  </div>
                </>
              )}

              <p className="text-[14px] leading-[22px] text-[#252923]">
                {selected.explanation}
              </p>

              {selected.checksPassed && selected.checksPassed.length > 0 && (
                <>
                  <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
                    Checks passed
                  </span>
                  <ul className="flex flex-col gap-[6px]">
                    {selected.checksPassed.map((checkName) => (
                      <li
                        key={checkName}
                        className="flex items-center gap-[8px] text-[12px] leading-[18px] text-[#252923]"
                      >
                        <Check className="h-[14px] w-[14px] text-[#34796e]" />
                        <span>{checkName}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </div>
      )}
    </aside>
  );
}
