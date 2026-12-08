"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import DOMPurify from "isomorphic-dompurify";
import { FileText, X } from "lucide-react";
import type {
  BriefWorkspaceData,
  ExportFormat,
  ExportScope,
  ManualScopeItem,
} from "@/lib/types";
import { Button, SegmentGroup } from "./ui/Primitives";
import { getActiveQuestions } from "@/lib/questions";
import { stripResidualPlaceholders } from "@/lib/privacy";

interface ExportDrawerProps {
  open: boolean;
  brief: BriefWorkspaceData;
  manualItems: ManualScopeItem[];
  onClose: () => void;
  onCopy: (text: string) => void;
  onDownload: (filename: string, text: string) => void;
}

export function ExportDrawer({
  open,
  brief,
  manualItems,
  onClose,
  onCopy,
  onDownload,
}: ExportDrawerProps) {
  const [scope, setScope] = useState<ExportScope>("full");
  const [format, setFormat] = useState<ExportFormat>("markdown");
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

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

  const pendingCount = brief.openDecisions.length;
  const statusBanner = `DRAFT BRIEF — ${pendingCount} ${
    pendingCount === 1 ? "DECISION" : "DECISIONS"
  } PENDING`;

  const outputText = useMemo(() => {
    const sanitize = (raw: string) =>
      stripResidualPlaceholders(
        DOMPurify.sanitize(raw, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] })
      );

    const confirmedLines = brief.confirmed.map((c) =>
      format === "markdown" ? `- **${c.title}** — ${c.detail}` : `• ${c.title} (${c.detail})`
    );
    const manualLines = manualItems.map((m) =>
      format === "markdown" ? `- ${m.text} _(Added by you)_` : `• ${m.text} [Added by you]`
    );
    const decisionLines = brief.openDecisions.map((d) =>
      format === "markdown"
        ? `- **${d.title}**: ${d.statusLabel}`
        : `• ${d.title}: ${d.statusLabel}`
    );
    const exclusionLines = brief.excluded.map((e) =>
      format === "markdown" ? `- **${e.title}** — ${e.detail}` : `• ${e.title} (${e.detail})`
    );
    const activeQuestions = getActiveQuestions(brief);
    const questionLines = activeQuestions.map((q, idx) => `${idx + 1}. ${q.text}`);

    if (format === "email") {
      const subjectLine =
        scope === "deliverables"
          ? "Subject: Draft scope summary — confirmed deliverables so far"
          : `Subject: ${brief.emailSubject}`;
      const sections = [
        `Status: ${statusBanner}`,
        subjectLine,
        "",
        "Hi there,",
        "",
        "Here is a quick summary of what we confirmed so far:",
        ...brief.confirmed.map((c) => `- ${c.title}`),
      ];
      if (manualItems.length > 0) {
        sections.push("", "Added by you:", ...manualItems.map((m) => `- ${m.text}`));
      }
      if (scope === "full" && brief.excluded.length > 0) {
        sections.push("", "Explicitly excluded:", ...brief.excluded.map((e) => `- ${e.title}`));
      }
      if (scope === "full" && activeQuestions.length > 0) {
        sections.push("", "Open questions before quoting:", ...questionLines);
      }
      sections.push(
        "",
        scope === "deliverables"
          ? "Let me know if everything above looks accurate and I’ll share next steps."
          : "Once you confirm these details, I’ll put together a clear quote and timeline!"
      );
      return sanitize(sections.join("\n"));
    }

    if (format === "plain") {
      const sections = [
        `${brief.projectTitle} — ${statusBanner}`,
        "",
        "SUMMARY",
        brief.summary,
        "",
        "CLIENT-CONFIRMED DELIVERABLES",
        ...confirmedLines,
      ];
      if (manualLines.length > 0) {
        sections.push("", "ADDED BY YOU", ...manualLines);
      }
      if (scope === "full") {
        sections.push(
          "",
          `OPEN DECISIONS (${pendingCount})`,
          ...decisionLines,
          "",
          `EXPLICITLY EXCLUDED (${brief.excluded.length})`,
          ...exclusionLines
        );
      }
      return sanitize(sections.join("\n"));
    }

    // Markdown
    const md = [
      `# ${brief.projectTitle} — ${statusBanner}`,
      "",
      `## Summary`,
      brief.summary,
      "",
      `## Client-confirmed deliverables`,
      ...confirmedLines,
    ];
    if (manualLines.length > 0) {
      md.push("", `## Added by you`, ...manualLines);
    }
    if (scope === "full") {
      md.push(
        "",
        `## Open decisions (${pendingCount})`,
        ...decisionLines,
        "",
        `## Explicitly excluded (${brief.excluded.length})`,
        ...exclusionLines
      );
    }
    return sanitize(md.join("\n"));
  }, [brief, manualItems, scope, format, statusBanner, pendingCount]);

  if (!open) return null;

  const downloadExt = format === "markdown" ? "md" : "txt";
  const slug = brief.projectTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const filename = `${slug || "briefready-draft"}.${downloadExt}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-drawer-title"
      className="fixed inset-0 z-40 flex justify-end bg-[rgba(37,41,35,0.45)]"
    >
      <div className="animate-silk-drawer flex h-full w-full max-w-[520px] flex-col gap-[14px] bg-surface p-[24px] shadow-[0_8px_24px_rgba(37,41,35,0.18)]">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2
            id="export-drawer-title"
            className="text-[16px] font-semibold leading-[24px] text-[#252923]"
          >
            Export
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close export drawer"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-ink-muted hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-teal cursor-pointer"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Draft readiness */}
        <div className="flex items-start gap-[10px] rounded-[10px] bg-[#f7ebd1] px-[14px] py-[12px]">
          <FileText className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#7a5416]" />
          <div className="flex flex-col gap-[2px]">
            <span className="text-[14px] font-medium leading-[22px] text-[#7a5416]">
              {statusBanner}
            </span>
            <span className="text-[12px] leading-[18px] text-[#7a5416]">
              Every export carries this status so nobody mistakes it for final.
            </span>
          </div>
        </div>

        {/* Scope */}
        <div className="flex flex-col gap-[6px]">
          <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
            What to include
          </span>
          <SegmentGroup
            ariaLabel="What to include"
            fullWidth
            value={scope}
            onChange={setScope}
            items={[
              { value: "full", label: "Full brief" },
              { value: "deliverables", label: "Deliverables only" },
            ]}
          />
        </div>

        {/* Format */}
        <div className="flex flex-col gap-[6px]">
          <span className="text-[12px] font-medium leading-[16px] text-[#686b63]">
            Format
          </span>
          <SegmentGroup
            ariaLabel="Export format"
            fullWidth
            value={format}
            onChange={setFormat}
            items={[
              { value: "markdown", label: "Markdown" },
              { value: "plain", label: "Plain text" },
              { value: "email", label: "Client email" },
            ]}
          />
        </div>

        {/* Preview */}
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto rounded-[10px] border border-[#e7e5de] bg-[#f7f6f2] px-[20px] py-[17px]">
          <pre className="m-0 w-full whitespace-pre-wrap break-words font-mono text-[13px] leading-[22px] text-[#252923]">
            {outputText}
          </pre>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-[8px] pt-1">
          <Button
            variant="secondary"
            onClick={() => onDownload(filename, outputText)}
          >
            Download .{downloadExt}
          </Button>
          <Button variant="primary" onClick={() => onCopy(outputText)}>
            {pendingCount > 0 ? "Copy draft brief" : "Copy final brief"}
          </Button>
        </div>
      </div>
    </div>
  );
}
