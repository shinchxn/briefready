import { z } from "zod";

export const PrivacyModeSchema = z.enum(["quick_ai", "masked_ai", "offline"]);

export const ProjectTypeOptionSchema = z.enum([
  "auto",
  "website",
  "app",
  "design",
  "copy",
  "general",
]);

export const VerificationCheckNameSchema = z.enum([
  "Span Exists",
  "Sentence Context",
  "Contrastive Negation",
  "Question Check",
  "Semantic Expansion",
]);

export const BriefReviewRequestSchema = z.object({
  text: z
    .string()
    .min(10, "Message must be at least 10 characters.")
    .max(10000, "Message must not exceed 10,000 characters."),
  projectType: ProjectTypeOptionSchema.default("auto"),
  mode: PrivacyModeSchema.default("masked_ai"),
});

export const CandidateItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  quote: z.string().default(""),
  provenance: z.string().optional(),
  reason: z.string().optional(),
});

export const CandidateOpenDecisionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  category: z.string().optional(),
  blocksQuote: z.boolean().optional(),
  defaultQuestion: z.string().default(""),
  value: z.string().default("To be confirmed"),
  isResolved: z.boolean().optional(),
});

export const DraftedQuestionCandidateSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  resolvesDecisionId: z.string().nullable().optional(),
  resolvesLabel: z.string().optional(),
  category: z.string().optional(),
  riskScore: z.number().optional(),
  order: z.number().optional(),
});

export const ExtractedCandidateSchema = z.object({
  mode: PrivacyModeSchema.optional(),
  projectType: z.string().optional(),
  confirmed: z.array(CandidateItemSchema).default([]),
  addedByYou: z.array(CandidateItemSchema).default([]),
  unclear: z.array(CandidateItemSchema).default([]),
  excluded: z.array(CandidateItemSchema).default([]),
  openDecisions: z.array(CandidateOpenDecisionSchema).default([]),
  unsupportedSuggestions: z.array(CandidateItemSchema).default([]),
  missing: z.array(z.string()).default([]),
  quarantined: z.array(CandidateItemSchema).default([]),
  questions: z
    .array(z.union([z.string(), DraftedQuestionCandidateSchema]))
    .default([]),
});

export const ScopeItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  detail: z.string(),
  quote: z.string().optional(),
  span: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]).optional(),
  enclosingSentence: z.string().optional(),
  explanation: z.string().optional(),
  wordingNote: z.string().optional(),
  reason: z.string().optional(),
  checksPassed: z.array(VerificationCheckNameSchema).optional(),
});

export const OpenDecisionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  statusLabel: z.string(),
  kind: z.enum(["unclear", "missing"]),
  quote: z.string().optional(),
  span: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]).optional(),
  enclosingSentence: z.string().optional(),
  wordingNote: z.string().optional(),
  explanation: z.string().optional(),
  suggestedQuestion: z.string(),
  checksPassed: z.array(VerificationCheckNameSchema).optional(),
});

export const QuarantinedItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  ungroundedTerms: z.array(z.string()),
  explanation: z.string(),
  dismissed: z.boolean().optional(),
});

export const ClientQuestionSchema = z.object({
  id: z.string(),
  text: z.string(),
  resolvesDecisionId: z.string().optional(),
  resolvesLabel: z.string().optional(),
});

export const BriefWorkspaceDataSchema = z.object({
  projectTitle: z.string(),
  summary: z.string(),
  confirmed: z.array(ScopeItemSchema),
  openDecisions: z.array(OpenDecisionItemSchema),
  excluded: z.array(ScopeItemSchema),
  quarantined: z.array(QuarantinedItemSchema),
  questions: z.array(ClientQuestionSchema),
  maxQuestions: z.number().int().min(1).max(10),
  emailSubject: z.string(),
  isLocalFallback: z.boolean().optional(),
  accuracyNotice: z.string().optional(),
  fallbackReason: z.string().optional(),
});

export type BriefReviewRequest = z.infer<typeof BriefReviewRequestSchema>;
export type ExtractedCandidate = z.infer<typeof ExtractedCandidateSchema>;
