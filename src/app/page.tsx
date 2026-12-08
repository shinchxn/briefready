"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CloudOff } from "lucide-react";
import type {
  BriefWorkspaceData,
  ManualScopeItem,
  MaskReplacement,
  OpenDecisionItem,
  PrivacyMode,
  ProjectTypeOption,
  SampleKey,
  ScreenStage,
  WorkspaceTab,
} from "@/lib/types";
import {
  runInstantScan,
  SAMPLES,
} from "@/lib/samples";
import { runBriefReady } from "@/lib/runBriefReady";
import { getActiveQuestions } from "@/lib/questions";
import { AppHeader } from "@/components/AppHeader";
import { PasteScreen } from "@/components/PasteScreen";
import { PrivacyReviewModal } from "@/components/PrivacyReviewModal";
import { ProcessingScreen } from "@/components/ProcessingScreen";
import { BriefTab } from "@/components/BriefTab";
import { ExclusionsTab } from "@/components/ExclusionsTab";
import { ClientQuestionsTab } from "@/components/ClientQuestionsTab";
import { NotInScopeTab } from "@/components/NotInScopeTab";
import {
  OriginalMessageRail,
  type SelectedProvenance,
} from "@/components/OriginalMessageRail";
import { AddedByYouBar } from "@/components/AddedByYouBar";
import { ExportDrawer } from "@/components/ExportDrawer";
import { Toast } from "@/components/ui/Primitives";

const DRAFT_STORAGE_KEY = "briefready_draft_v1";

function cloneBrief(data: BriefWorkspaceData): BriefWorkspaceData {
  return JSON.parse(JSON.stringify(data)) as BriefWorkspaceData;
}

const SAMPLE_PROJECT_TYPE: Record<SampleKey, ProjectTypeOption> = {
  bakery: "website",
  org: "app",
  brand: "design",
};

export default function Home() {
  const [stage, setStage] = useState<ScreenStage>("paste");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("brief");
  const [activeSample, setActiveSample] = useState<SampleKey | null>("bakery");
  const [message, setMessage] = useState<string>(SAMPLES.bakery.message);
  const [projectType, setProjectType] = useState<ProjectTypeOption>("website");
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>("masked_ai");
  const [saveDraft, setSaveDraft] = useState<boolean>(false);

  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [processingDone, setProcessingDone] = useState(false);
  const [pendingBrief, setPendingBrief] = useState<BriefWorkspaceData | null>(
    null
  );
  const [fallbackReason, setFallbackReason] = useState<string | undefined>(
    undefined
  );

  const [brief, setBrief] = useState<BriefWorkspaceData>(() =>
    cloneBrief(SAMPLES.bakery.brief)
  );
  const [manualItems, setManualItems] = useState<ManualScopeItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>("c1");
  const [selectedProvenance, setSelectedProvenance] =
    useState<SelectedProvenance | null>(() => {
      const first = SAMPLES.bakery.brief.confirmed[0];
      return {
        title: first.title,
        chipLabel: "Confirmed",
        chipTone: "confirmed",
        enclosingSentence: first.enclosingSentence,
        explanation:
          first.explanation ??
          "The client asked for this directly, in their own words. Nothing was added.",
        checksPassed: first.checksPassed,
      };
    });

  const [toastAction, setToastAction] = useState<{
    label: string;
    onClick: () => void;
    durationMs?: number;
  } | null>(null);

  const showToast = useCallback(
    (
      msg: string,
      action?: { label: string; onClick: () => void; durationMs?: number }
    ) => {
      setToastMessage(msg);
      setToastAction(action ?? null);
    },
    []
  );

  useEffect(() => {
    if (!toastMessage) return;
    const ms = toastAction?.durationMs ?? 2600;
    const t = setTimeout(() => {
      setToastMessage(null);
      setToastAction(null);
    }, ms);
    return () => clearTimeout(t);
  }, [toastMessage, toastAction]);

  // Warn before closing tab if user has unsaved text and Save draft is OFF
  useEffect(() => {
    const hasUnsavedText = message.trim().length > 0 && !saveDraft;
    if (!hasUnsavedText) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [message, saveDraft]);

  useEffect(() => {
    if (!saveDraft) {
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      return;
    }
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ message, projectType, privacyMode })
      );
    } catch {
      // ignore storage errors
    }
  }, [saveDraft, message, projectType, privacyMode]);

  const instantScan = useMemo(() => runInstantScan(message), [message]);

  const loadWorkspaceBrief = useCallback(
    (nextBrief: BriefWorkspaceData) => {
      const cloned = cloneBrief(nextBrief);
      setBrief(cloned);
      const first = cloned.confirmed[0];
      if (first) {
        setSelectedItemId(first.id);
        setSelectedProvenance({
          title: first.title,
          chipLabel: "Confirmed",
          chipTone: "confirmed",
          enclosingSentence: first.enclosingSentence ?? first.quote,
          explanation:
            first.explanation ??
            "The client asked for this directly, in their own words. Nothing was added.",
          checksPassed: first.checksPassed,
        });
      } else {
        setSelectedItemId(null);
        setSelectedProvenance(null);
      }
      setActiveTab("brief");
      setStage("workspace");
    },
    []
  );

  const handleSelectSample = (sample: SampleKey) => {
    setActiveSample(sample);
    setMessage(SAMPLES[sample].message);
    setProjectType(SAMPLE_PROJECT_TYPE[sample]);
  };

  const handleMessageChange = (value: string) => {
    setMessage(value);
    if (activeSample && value !== SAMPLES[activeSample].message) {
      setActiveSample(null);
    }
  };

  const handleReviewScope = async () => {
    if (message.trim().length < 10) return;
    if (privacyMode === "offline") {
      const res = await runBriefReady({
        text: message,
        projectType,
        mode: "offline",
      });
      loadWorkspaceBrief(res.brief);
      return;
    }
    setPrivacyModalOpen(true);
  };

  const handleUseOffline = async () => {
    setPrivacyModalOpen(false);
    setPrivacyMode("offline");
    const res = await runBriefReady({
      text: message,
      projectType,
      mode: "offline",
    });
    loadWorkspaceBrief(res.brief);
  };

  const executeAIFlow = async (
    outboundText: string,
    modeToUse: PrivacyMode,
    replacements: MaskReplacement[] = []
  ) => {
    setPrivacyModalOpen(false);
    setProcessingDone(false);
    setFallbackReason(undefined);
    setPendingBrief(null);
    setStage("processing");

    const res = await runBriefReady({
      text: outboundText,
      originalText: message,
      replacements,
      projectType,
      mode: modeToUse,
    });

    setPendingBrief(res.brief);
    if (res.didFallback) {
      setPrivacyMode("offline");
      setFallbackReason(res.fallbackReason);
      setStage("processing_fallback");
    } else {
      setProcessingDone(true);
    }
  };

  const handleConfirmSendToAI = (
    outboundText: string,
    replacements: MaskReplacement[]
  ) => {
    void executeAIFlow(outboundText, privacyMode, replacements);
  };

  const handleProcessingComplete = useCallback(() => {
    if (pendingBrief) {
      loadWorkspaceBrief(pendingBrief);
      return;
    }
    void runBriefReady({
      text: message,
      projectType,
      mode: "offline",
    }).then((res) => loadWorkspaceBrief(res.brief));
  }, [pendingBrief, loadWorkspaceBrief, message, projectType]);

  const handleNewBrief = () => {
    setPrivacyModalOpen(false);
    setExportOpen(false);
    setStage("paste");
    setActiveSample(null);
    setMessage("");
    setManualItems([]);
  };

  const handleTabChange = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    setSelectedItemId(null);
    setSelectedProvenance(null);

    if (tab === "exclusions" && brief.excluded[0]) {
      const ex = brief.excluded[0];
      setSelectedItemId(ex.id);
      setSelectedProvenance({
        title: ex.title,
        chipLabel: "Excluded",
        chipTone: "excluded",
        enclosingSentence: ex.enclosingSentence ?? ex.quote,
        explanation:
          ex.explanation ?? "A negation applies to this phrase, so it is excluded.",
        checksPassed: ex.checksPassed,
      });
    } else if (tab === "not_in_scope") {
      const firstQ = brief.quarantined.find((q) => !q.dismissed);
      if (firstQ) {
        setSelectedItemId(firstQ.id);
        setSelectedProvenance({
          title: firstQ.title,
          chipLabel: "",
          chipTone: "neutral",
          explanation: firstQ.explanation,
          noEvidenceReason: firstQ.explanation,
        });
      }
    } else if (tab === "brief" && brief.confirmed[0]) {
      const c = brief.confirmed[0];
      setSelectedItemId(c.id);
      setSelectedProvenance({
        title: c.title,
        chipLabel: "Confirmed",
        chipTone: "confirmed",
        enclosingSentence: c.enclosingSentence ?? c.quote,
        explanation:
          c.explanation ??
          "The client asked for this directly, in their own words. Nothing was added.",
        checksPassed: c.checksPassed,
      });
    }
  };

  const handleAddDecisionToQuestions = (
    decision: OpenDecisionItem,
    customText?: string
  ) => {
    const activeQuestions = getActiveQuestions(brief);
    if (activeQuestions.length >= brief.maxQuestions) {
      showToast(`Question cap (${brief.maxQuestions}) reached`);
      return;
    }
    const alreadyExists = activeQuestions.some(
      (q) => q.resolvesDecisionId === decision.id
    );
    if (alreadyExists) return;

    setBrief((prev) => {
      const active = getActiveQuestions(prev);
      return {
        ...prev,
        questions: [
          ...active,
          {
            id: `cq-${Date.now()}-${decision.id}`,
            text: customText ?? decision.suggestedQuestion,
            resolvesDecisionId: decision.id,
            resolvesLabel: decision.title,
          },
        ],
      };
    });
    showToast(`Added question for ${decision.title}`);
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      showToast("Copy unavailable in this browser");
    }
  };

  const handleDownloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${filename}`);
  };

  const coveredCount = useMemo(() => {
    const ids = new Set(
      getActiveQuestions(brief).map((q) => q.resolvesDecisionId).filter(Boolean)
    );
    return brief.openDecisions.filter((d) => ids.has(d.id)).length;
  }, [brief]);

  const activeQuarantinedCount = brief.quarantined.filter(
    (q) => !q.dismissed
  ).length;

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f6f2] text-[#252923]">
      <AppHeader
        projectTitle={
          stage === "workspace" ? brief.projectTitle : "Untitled brief"
        }
        privacyMode={privacyMode}
        saveDraft={saveDraft}
        onToggleSaveDraft={() => setSaveDraft((v) => !v)}
        onHome={() => setStage("paste")}
        onNewBrief={handleNewBrief}
        onOpenExport={() => setExportOpen(true)}
        onReviewScope={handleReviewScope}
        canExport={stage === "workspace"}
        showReviewScope={false}
        reviewDisabled={message.trim().length < 10}
      />

      <main className="flex flex-1 flex-col">
        {stage === "paste" && (
          <PasteScreen
            message={message}
            onMessageChange={handleMessageChange}
            onClearMessage={() => {
              const previousText = message;
              const previousSample = activeSample;
              if (!previousText) return;
              setMessage("");
              setActiveSample(null);
              showToast("Cleared", {
                label: "Undo",
                durationMs: 6000,
                onClick: () => {
                  setMessage(previousText);
                  setActiveSample(previousSample);
                  setToastMessage(null);
                  setToastAction(null);
                },
              });
            }}
            activeSample={activeSample}
            onSelectSample={handleSelectSample}
            projectType={projectType}
            onProjectTypeChange={setProjectType}
            privacyMode={privacyMode}
            onPrivacyModeChange={setPrivacyMode}
            instantScan={instantScan}
            onUseOffline={handleUseOffline}
            onReviewScope={handleReviewScope}
          />
        )}

        {(stage === "processing" || stage === "processing_fallback") && (
          <ProcessingScreen
            originalText={message}
            isFallback={stage === "processing_fallback"}
            fallbackReason={fallbackReason}
            aiDone={processingDone}
            onCancelUseOffline={handleUseOffline}
            onSimulateFallback={() => {
              setPrivacyMode("offline");
              setFallbackReason("The AI service didn’t respond (503)");
              setStage("processing_fallback");
            }}
            onRetryAI={() => {
              setPrivacyMode("masked_ai");
              void executeAIFlow(message, "masked_ai");
            }}
            onComplete={handleProcessingComplete}
          />
        )}

        {stage === "workspace" && (
          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
            {(brief.isLocalFallback || privacyMode === "offline") && (
              <div className="flex h-[36px] w-full items-center gap-[8px] bg-[#f7ebd1] px-4 sm:px-[32px]">
                <CloudOff className="h-[14px] w-[14px] shrink-0 text-[#7a5416]" />
                <span className="truncate text-[12px] font-medium leading-[16px] text-[#7a5416]">
                  {brief.accuracyNotice ||
                    "Rule-Based Local Scan · Reduced Accuracy · 0 Network Requests"}
                </span>
              </div>
            )}

            {/* Persistent 4-tab workspace navigation */}
            <div className="border-b border-[#e7e5de] bg-white px-4 pt-3 sm:px-[32px]">
              <div
                role="tablist"
                aria-label="Brief sections"
                className="flex flex-wrap gap-1"
              >
                <TabButton
                  active={activeTab === "brief"}
                  onClick={() => handleTabChange("brief")}
                  label="Brief"
                />
                <TabButton
                  active={activeTab === "questions"}
                  onClick={() => handleTabChange("questions")}
                  label={`Questions (${coveredCount} of ${brief.openDecisions.length})`}
                />
                <TabButton
                  active={activeTab === "exclusions"}
                  onClick={() => handleTabChange("exclusions")}
                  label={`Exclusions (${brief.excluded.length})`}
                />
                <TabButton
                  active={activeTab === "not_in_scope"}
                  onClick={() => handleTabChange("not_in_scope")}
                  label={`Not in scope (${activeQuarantinedCount})`}
                />
              </div>
            </div>

            {activeTab === "questions" ? (
              <ClientQuestionsTab
                brief={brief}
                onBackToBrief={() => handleTabChange("brief")}
                onChangeMaxQuestions={(next) =>
                  setBrief((prev) => ({ ...prev, maxQuestions: next }))
                }
                onAddUncoveredDecision={(dec, text) =>
                  handleAddDecisionToQuestions(dec, text)
                }
                onUpdateQuestion={(id, text) =>
                  setBrief((prev) => ({
                    ...prev,
                    questions: prev.questions.map((q) =>
                      q.id === id ? { ...q, text } : q
                    ),
                  }))
                }
                onMoveQuestion={(index, direction) =>
                  setBrief((prev) => {
                    const target = index + direction;
                    if (target < 0 || target >= prev.questions.length) {
                      return prev;
                    }
                    const next = [...prev.questions];
                    const [moved] = next.splice(index, 1);
                    next.splice(target, 0, moved);
                    return { ...prev, questions: next };
                  })
                }
                onRemoveQuestion={(id) =>
                  setBrief((prev) => ({
                    ...prev,
                    questions: prev.questions.filter((q) => q.id !== id),
                  }))
                }
                onAddCustomQuestion={() =>
                  setBrief((prev) => {
                    const active = getActiveQuestions(prev);
                    if (active.length >= prev.maxQuestions) return prev;
                    return {
                      ...prev,
                      questions: [
                        ...active,
                        {
                          id: `cq-custom-${Date.now()}`,
                          text: "Is there anything else we should include in the first phase?",
                        },
                      ],
                    };
                  })
                }
                onCopyClientMessage={(text) =>
                  handleCopyText(text, "Copied client message")
                }
              />
            ) : (
              <div className="flex flex-1 flex-col lg:flex-row">
                {/* Left Work area */}
                <div className="flex flex-1 flex-col">
                  {/* Tab content */}
                  <div className="flex-1">
                    {activeTab === "brief" && (
                      <BriefTab
                        brief={brief}
                        selectedItemId={selectedItemId}
                        onSelectProvenance={(id, prov) => {
                          setSelectedItemId(id);
                          setSelectedProvenance(prov);
                        }}
                        onUpdateSummary={(summary) =>
                          setBrief((prev) => ({ ...prev, summary }))
                        }
                        onUpdateDecisionNote={(id, statusLabel) =>
                          setBrief((prev) => ({
                            ...prev,
                            openDecisions: prev.openDecisions.map((d) =>
                              d.id === id ? { ...d, statusLabel } : d
                            ),
                          }))
                        }
                        onAddDecisionToQuestions={(dec) =>
                          handleAddDecisionToQuestions(dec)
                        }
                        onGoToQuestions={() => handleTabChange("questions")}
                      />
                    )}

                    {activeTab === "exclusions" && (
                      <ExclusionsTab
                        brief={brief}
                        selectedItemId={selectedItemId}
                        onSelectProvenance={(id, prov) => {
                          setSelectedItemId(id);
                          setSelectedProvenance(prov);
                        }}
                      />
                    )}

                    {activeTab === "not_in_scope" && (
                      <NotInScopeTab
                        items={brief.quarantined}
                        selectedItemId={selectedItemId}
                        onSelectProvenance={(id, prov) => {
                          setSelectedItemId(id);
                          setSelectedProvenance(prov);
                        }}
                        onDismissItem={(id) =>
                          setBrief((prev) => ({
                            ...prev,
                            quarantined: prev.quarantined.map((q) =>
                              q.id === id ? { ...q, dismissed: true } : q
                            ),
                          }))
                        }
                      />
                    )}
                  </div>

                  {/* Added by you footer (Brief and Not in scope only) */}
                  {activeTab !== "exclusions" && (
                    <AddedByYouBar
                      items={manualItems}
                      defaultExpanded={activeTab === "not_in_scope"}
                      onAddItem={(text) =>
                        setManualItems((prev) => [
                          ...prev,
                          { id: `manual-${Date.now()}`, text },
                        ])
                      }
                      onRemoveItem={(id) =>
                        setManualItems((prev) => prev.filter((m) => m.id !== id))
                      }
                    />
                  )}
                </div>

                {/* Right rail */}
                <OriginalMessageRail
                  originalText={message}
                  selected={selectedProvenance}
                />
              </div>
            )}
          </div>
        )}
      </main>

      <PrivacyReviewModal
        open={privacyModalOpen}
        originalText={message}
        privacyMode={privacyMode}
        onClose={() => setPrivacyModalOpen(false)}
        onUseOffline={handleUseOffline}
        onConfirmSend={handleConfirmSendToAI}
      />

      <ExportDrawer
        open={exportOpen}
        brief={brief}
        manualItems={manualItems}
        onClose={() => setExportOpen(false)}
        onCopy={(text) => handleCopyText(text, "Copied export to clipboard")}
        onDownload={handleDownloadFile}
      />

      <Toast
        message={toastMessage}
        actionLabel={toastAction?.label}
        onAction={toastAction?.onClick}
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`border-b-2 px-[12px] py-[10px] text-[14px] font-medium leading-[22px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#34796e] ${
        active
          ? "border-[#34796e] text-[#252923]"
          : "border-transparent text-[#686b63] hover:text-[#252923]"
      }`}
    >
      {label}
    </button>
  );
}
