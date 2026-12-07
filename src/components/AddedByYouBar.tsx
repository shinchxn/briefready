"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { ManualScopeItem } from "@/lib/types";
import { Button, StatusChip } from "./ui/Primitives";

interface AddedByYouBarProps {
  items: ManualScopeItem[];
  onAddItem: (text: string) => void;
  onRemoveItem: (id: string) => void;
  defaultExpanded?: boolean;
}

export function AddedByYouBar({
  items,
  onAddItem,
  onRemoveItem,
  defaultExpanded = false,
}: AddedByYouBarProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [draft, setDraft] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAddItem(trimmed);
    setDraft("");
    setExpanded(false);
  };

  return (
    <div className="border-t border-[#e7e5de] bg-[#f7f6f2] px-4 py-[13px] sm:px-[32px]">
      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <div className="flex flex-col">
          <span className="text-[14px] font-medium leading-[22px] text-[#252923]">
            Added by you · {items.length}{" "}
            {items.length === 1 ? "item" : "items"}
          </span>
          <span className="text-[12px] leading-[18px] text-[#686b63]">
            Items you write yourself. Kept apart from the client’s words.
          </span>
        </div>

        {!expanded && (
          <Button variant="secondary" onClick={() => setExpanded(true)}>
            Add manual scope item
          </Button>
        )}
      </div>

      {items.length > 0 && (
        <ul className="mt-3 flex flex-col gap-[8px]">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-[10px] rounded-[10px] border border-[#e7e5de] bg-white px-[14px] py-[10px]"
            >
              <div className="flex flex-wrap items-center gap-[8px]">
                <StatusChip tone="neutral" label="Added by you" />
                <span className="text-[14px] leading-[22px] text-[#252923]">
                  {item.text}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onRemoveItem(item.id)}
                aria-label={`Remove ${item.text}`}
                className="rounded-[6px] p-1.5 text-[#686b63] hover:bg-[#f0eee7] hover:text-[#8a3a33]"
              >
                <Trash2 className="h-[14px] w-[14px]" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {expanded && (
        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-[10px]">
          <div className="flex flex-col gap-[6px]">
            <label
              htmlFor="manual-scope-input"
              className="text-[12px] font-medium leading-[16px] text-[#686b63]"
            >
              Add manual scope item
            </label>
            <input
              id="manual-scope-input"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Include basic accessibility check before launch"
              className="h-[40px] w-full rounded-[10px] border border-[#cfcdc3] bg-white px-[12px] text-[14px] text-[#252923] placeholder:text-[#686b63]/60 focus:border-[#34796e] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-[8px]">
            <Button type="submit" variant="primary" disabled={!draft.trim()}>
              Add manual scope item
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setExpanded(false);
                setDraft("");
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
