export interface ModelCapabilities {
  supportsStrictFlag: boolean;
  disableThinkingParam?: "reasoning_effort" | "enable_thinking" | "none";
  maxTokens: number;
  temperature: number;
}

export const DEFAULT_CAPABILITIES: ModelCapabilities = {
  supportsStrictFlag: false,
  disableThinkingParam: "none",
  maxTokens: 1800,
  temperature: 0.1,
};

// Conservative defaults so NIM never returns HTTP 400 "Unsupported parameter(s)".
// Flip a flag only after `npm run probe:nim` proves the model accepts it.
export const MODEL_CAPABILITIES: Record<string, ModelCapabilities> = {
  "nvidia/nemotron-3.5-bolt-e4b": { ...DEFAULT_CAPABILITIES },
  "nvidia/nemotron-3.5-lightning-30b-a3b": { ...DEFAULT_CAPABILITIES },
  "meta/llama-3.3-70b-instruct": { ...DEFAULT_CAPABILITIES },
};

export function getCapabilities(modelId: string): ModelCapabilities {
  return MODEL_CAPABILITIES[modelId] ?? DEFAULT_CAPABILITIES;
}
