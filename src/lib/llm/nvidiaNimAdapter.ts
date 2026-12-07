import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getCapabilities } from "./modelCapabilities";
import {
  LlmCandidateExtractionSchema,
  buildSystemPrompt,
  buildUserMessage,
  candidateJsonSchema,
  type LlmCandidateExtraction,
} from "./prompts";
import {
  ProviderUnavailableError,
  type LlmExtractionInput,
  type LlmExtractionResult,
  type LlmExtractorPort,
  type LlmHealth,
} from "./provider";

const DEFAULT_TIMEOUT_MS = 6500;
const MIN_REPAIR_BUDGET_MS = 1500;

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

class NimHttpError extends Error {
  constructor(readonly status: number) {
    super(`NIM HTTP ${status}`);
  }
}
class NimTimeoutError extends Error {
  constructor() {
    super("NIM timeout");
  }
}
class NimBadOutputError extends Error {}

export interface NimAdapterConfig {
  baseUrl?: string;
  apiKey?: string;
  primaryModel?: string;
  fallbackModel?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** Strip <think> blocks and markdown fences, keep the outermost JSON object. */
export function cleanModelOutput(raw: string): string {
  let s = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start !== -1 && end > start) s = s.slice(start, end + 1);
  return s;
}

type Parsed = { ok: true; data: LlmCandidateExtraction } | { ok: false; error: string };

function parseCandidates(content: string): Parsed {
  let json: unknown;
  try {
    json = JSON.parse(cleanModelOutput(content));
  } catch {
    return { ok: false, error: "Reply was not parseable JSON." };
  }
  const res = LlmCandidateExtractionSchema.safeParse(json);
  if (!res.success) return { ok: false, error: z.prettifyError(res.error) };
  return { ok: true, data: res.data };
}

export class NvidiaNimAdapter implements LlmExtractorPort {
  readonly providerName = "nvidia-nim";
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly primaryModel: string;
  private readonly fallbackModel: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(cfg: NimAdapterConfig = {}) {
    this.baseUrl = (cfg.baseUrl ?? process.env.NVIDIA_NIM_BASE_URL ?? "https://integrate.api.nvidia.com/v1").replace(/\/$/, "");
    this.apiKey = cfg.apiKey ?? process.env.NVIDIA_NIM_API_KEY ?? "";
    this.primaryModel = cfg.primaryModel ?? process.env.NVIDIA_NIM_PRIMARY_MODEL ?? "nvidia/nemotron-3.5-bolt-e4b";
    this.fallbackModel = cfg.fallbackModel ?? process.env.NVIDIA_NIM_FALLBACK_MODEL ?? "meta/llama-3.3-70b-instruct";
    this.fetchImpl = cfg.fetchImpl ?? ((...args) => globalThis.fetch(...args));
    this.timeoutMs = cfg.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  async extract(input: LlmExtractionInput): Promise<LlmExtractionResult> {
    if (!this.apiKey) throw new ProviderUnavailableError("NVIDIA_NIM_API_KEY is not set");

    const models = [...new Set([this.primaryModel, this.fallbackModel])];
    let lastKind = "unknown";

    for (const model of models) {
      try {
        const hex = randomBytes(8).toString("hex");
        const candidates = await this.attempt(model, input, hex);
        return { model, candidates };
      } catch (e) {
        // Log only the error class/status, never client text or response bodies.
        lastKind = e instanceof NimHttpError ? `http_${e.status}` : e instanceof NimTimeoutError ? "timeout" : e instanceof NimBadOutputError ? "bad_output" : "network";
      }
    }
    throw new ProviderUnavailableError(`All NIM models failed (last: ${lastKind})`);
  }

  async healthProbe(): Promise<LlmHealth> {
    const model = this.primaryModel;
    const t = Date.now();
    try {
      await this.callOnce(
        model,
        [
          { role: "system", content: 'Reply with exactly this JSON: {"items":[]}' },
          { role: "user", content: "ping" },
        ],
        this.timeoutMs,
      );
      return { ok: true, model, latencyMs: Date.now() - t };
    } catch (e) {
      return { ok: false, model, latencyMs: Date.now() - t, error: e instanceof Error ? e.message : "unknown" };
    }
  }

  private async attempt(model: string, input: LlmExtractionInput, hex: string): Promise<LlmCandidateExtraction> {
    const start = Date.now();
    const messages: ChatMessage[] = [
      { role: "system", content: buildSystemPrompt(hex, input.slotHints) },
      { role: "user", content: buildUserMessage(input.text, hex) },
    ];

    let content = await this.callOnce(model, messages, this.timeoutMs);
    let parsed = parseCandidates(content);
    if (parsed.ok) return parsed.data;

    const remaining = this.timeoutMs - (Date.now() - start);
    if (remaining < MIN_REPAIR_BUDGET_MS) throw new NimBadOutputError("invalid output, no time to repair");

    // At most ONE single-turn repair retry.
    content = await this.callOnce(
      model,
      [
        ...messages,
        { role: "assistant", content },
        {
          role: "user",
          content: `Your previous reply was invalid:\n${parsed.error}\nReply again with ONLY valid JSON matching the schema. Same rules apply.`,
        },
      ],
      remaining,
    );
    parsed = parseCandidates(content);
    if (!parsed.ok) throw new NimBadOutputError("invalid output after repair");
    return parsed.data;
  }

  private async callOnce(model: string, messages: ChatMessage[], budgetMs: number): Promise<string> {
    const caps = getCapabilities(model);
    const body: Record<string, unknown> = {
      model,
      messages,
      temperature: caps.temperature,
      max_tokens: caps.maxTokens,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "brief_extraction",
          schema: candidateJsonSchema,
          ...(caps.supportsStrictFlag ? { strict: true } : {}),
        },
      },
    };
    if (caps.disableThinkingParam === "reasoning_effort") body.reasoning_effort = "low";
    if (caps.disableThinkingParam === "enable_thinking") body.chat_template_kwargs = { enable_thinking: false };

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), budgetMs);
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new NimHttpError(res.status);
      const data = (await res.json()) as {
        choices?: { message?: { content?: string | null; refusal?: string | null } }[];
      };
      const msg = data.choices?.[0]?.message;
      if (msg?.refusal) throw new NimBadOutputError("model refusal");
      const content = msg?.content ?? "";
      if (!content.trim()) throw new NimBadOutputError("empty content");
      return content;
    } catch (e) {
      if (ctrl.signal.aborted) throw new NimTimeoutError();
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }
}
