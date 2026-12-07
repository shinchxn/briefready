import type { ProjectType } from "../laneTypes";
import type { LlmCandidateExtraction } from "./prompts";

export interface LlmExtractionInput {
  text: string;
  projectType: ProjectType;
  slotHints?: { id: string; label: string }[];
}

export interface LlmExtractionResult {
  model: string;
  candidates: LlmCandidateExtraction;
}

export interface LlmHealth {
  ok: boolean;
  model: string;
  latencyMs: number;
  error?: string;
}

export interface LlmExtractorPort {
  readonly providerName: string;
  extract(input: LlmExtractionInput): Promise<LlmExtractionResult>;
  healthProbe(): Promise<LlmHealth>;
}

export class ProviderUnavailableError extends Error {
  readonly code = "PROVIDER_UNAVAILABLE" as const;
  readonly fallbackAvailable = true as const;
  constructor(message = "LLM provider unavailable") {
    super(message);
    this.name = "ProviderUnavailableError";
  }
}
