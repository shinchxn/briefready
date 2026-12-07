import type { DraftedQuestion, OpenDecision, ProjectType } from "./laneTypes";

export type { DraftedQuestion, OpenDecision, ProjectType };

export type PrivacyMode = "quick_ai" | "masked_ai" | "offline";

export interface BriefItem {
  id: string;
  text: string;
  quote: string;
  provenance?: string;
  reason?: string;
}

export interface BriefResult {
  mode: PrivacyMode;
  projectType: ProjectType;
  confirmed: BriefItem[];
  addedByYou?: BriefItem[];
  unclear: BriefItem[];
  excluded: BriefItem[];
  openDecisions?: OpenDecision[];
  unsupportedSuggestions?: BriefItem[];
  missing?: string[];
  quarantined?: BriefItem[];
  questions: DraftedQuestion[] | string[];
}

export type ProjectTypeOption =
  | "auto"
  | "website"
  | "app"
  | "design"
  | "copy"
  | "general";

export type SampleKey = "bakery" | "org" | "brand";

export type ScreenStage =
  | "paste"
  | "privacy_review"
  | "processing"
  | "processing_fallback"
  | "workspace";

export type WorkspaceTab = "brief" | "questions" | "exclusions" | "not_in_scope";

export type VerificationCheckName =
  | "Span Exists"
  | "Sentence Context"
  | "Contrastive Negation"
  | "Question Check"
  | "Semantic Expansion";

export type CheckStatus = "waiting" | "running" | "passed";

export interface VerificationCheck {
  name: VerificationCheckName;
  description: string;
  status: CheckStatus;
}

export interface ScopeItem {
  id: string;
  title: string;
  detail: string;
  quote?: string;
  span?: [number, number];
  enclosingSentence?: string;
  explanation?: string;
  wordingNote?: string;
  reason?: string;
  checksPassed?: VerificationCheckName[];
}

export interface OpenDecisionItem {
  id: string;
  title: string;
  statusLabel: string;
  kind: "unclear" | "missing";
  quote?: string;
  span?: [number, number];
  enclosingSentence?: string;
  wordingNote?: string;
  explanation?: string;
  suggestedQuestion: string;
  checksPassed?: VerificationCheckName[];
}

export interface QuarantinedItem {
  id: string;
  title: string;
  ungroundedTerms: string[];
  explanation: string;
  dismissed?: boolean;
}

export interface ManualScopeItem {
  id: string;
  text: string;
}

export interface ClientQuestion {
  id: string;
  text: string;
  resolvesDecisionId?: string;
  resolvesLabel?: string;
}

export interface MaskReplacement {
  id: string;
  placeholder: string;
  original: string;
  source: "Your phrase" | "Auto-detected" | "Budget";
}

export interface BriefWorkspaceData {
  projectTitle: string;
  summary: string;
  confirmed: ScopeItem[];
  openDecisions: OpenDecisionItem[];
  excluded: ScopeItem[];
  quarantined: QuarantinedItem[];
  questions: ClientQuestion[];
  maxQuestions: number;
  emailSubject: string;
  isLocalFallback?: boolean;
  accuracyNotice?: string;
  fallbackReason?: string;
}

export interface InstantScanResult {
  vagueTerms: string[];
  dates: string[];
  negations: string[];
}

export type ExportScope = "full" | "deliverables";
export type ExportFormat = "markdown" | "plain" | "email";
