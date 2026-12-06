# ADR-003: Free Open-Source Models on NVIDIA NIM & Zod v4 Native JSON Schema (Replacing Paid OpenAI)

## Status
Accepted (Supersedes Round 1 Plan Section 5.3 OpenAI-only selection)

## Date
2026-12-06

## Context
* **Problem:** The initial Round 1 plan targeted a paid OpenAI mini-tier model (`gpt-4.1-mini` / `gpt-4o-mini`) alongside `zod-to-json-schema`. Two concrete constraints changed prior to build start:
  1. **Zero Paid API Budget Constraint:** The team requires **100% free open-source LLM inference** via API with zero credit card spend during development, benchmarking, and live judging.
  2. **Library Deprecation:** `zod-to-json-schema` was deprecated in November 2025 following Zod v4's native `z.toJSONSchema()` release.
* **Constraints:** Must preserve `< 4.0 s p95` latency (MVP), reliable structured JSON extraction, zero changes to Layers 1, 3, or 4, and honest licensing/privacy disclosures.

## Options Considered

| Option | Pros | Cons | Complexity | When Valid |
| :--- | :--- | :--- | :---: | :--- |
| **1. Paid OpenAI API (`gpt-4.1-mini`)** | Native `strict: true` llguidance decoding; documented 30-day abuse-log policy | Requires paid prepaid credit / billing card (violates $0 free-API constraint) | **Low** | Commercial production launch with revenue budget |
| **2. Free Open-Source Models via NVIDIA NIM (`integrate.api.nvidia.com/v1`) + Zod v4** | **$0** developer-tier inference; OpenAI-compatible REST API; strong open MoE speed candidates (`nemotron-3.5-bolt-e4b`, `nemotron-3.5-lightning-30b-a3b`) + reliable fallback (`meta/llama-3.3-70b-instruct`); native `z.toJSONSchema()` | `40 RPM` account limit; heterogeneous NIM/vLLM/SGLang JSON-parameter handling; personal keys can return `404` on select preview models; developer tier is non-commercial & lacks published zero-day retention SLA | **Medium** | Zero-budget R&D, prototyping, and evaluation with Hexagonal adapter isolation |
| **3. In-Browser WebGPU LLM / ONNX Weights** | Zero server API dependency | Multi-GB weights (or 93.7–233 MB for NER-only ONNX); fails on iOS/Safari/mobile; destroys instant zero-login UX | **High** | Specialized desktop-only local power-user builds |

## Decision
1. Implement `NvidiaNimAdapter` behind `LlmExtractorPort` (`src/lib/llm/provider.ts`) calling `https://integrate.api.nvidia.com/v1/chat/completions`.
2. Standardize strictly on `response_format: { type: "json_schema" }` generated via **Zod v4 native `z.toJSONSchema(schema, { target: "draft-2020-12" })`** (never sending deprecated `nvext: { guided_json }` or top-level `guided_json`).
3. Gate model-specific parameters (`strict`, `reasoning_effort: "none"`, `enable_thinking: false`) in `src/lib/llm/modelCapabilities.ts` to avoid `HTTP 400 Unsupported parameter(s)`.
4. Strip `<think>...</think>` blocks and markdown fences, validate with Zod v4, execute at most 1 repair retry, and fail over automatically from primary model -> fallback (`meta/llama-3.3-70b-instruct`) -> Stage 3 Local Offline Mode.
5. Verify real model accessibility via `POST /v1/chat/completions` in `scripts/probeNimModels.ts` and lock the fastest `>= 99%` schema-valid model empirically on the Golden Corpus.

## Rationale
* Preserves the entire Round 1 4-layer architecture without altering `verifier/`, `scanner/`, `playbooks/`, or UI contracts.
* Because open-source models occasionally paraphrase quotes or emit extra reasoning tokens, BriefReady's deterministic **6-Check Provenance Verifier** acts as an authoritative safety net.
* Native Zod v4 removes an obsolete dependency and improves TypeScript compile speed.

## Trade-offs Accepted
* Free NVIDIA Developer Program endpoints are licensed for prototyping/research/dev/testing only and do not publish a zero-day prompt-retention SLA in reviewed public privacy docs.
* Accepted by making **Stage 2 Context-Masking AI** the default mode, retaining **Stage 3 100% Local Offline Mode** for NDAs, and documenting the exact licensing boundary transparently in the UI and `docs/security-and-privacy.md`.

## Consequences
* **Positive:** `$0` inference cost across development, benchmarking, and demos; open-source transparency; clean Hexagonal swap path.
* **Negative:** Requires per-model capability gating, live `404` probing, and `40 RPM` traffic management.
* **Mitigation:** Automated `probeNimModels.ts`, primary->fallback cascade, signed cookie rate limits, daily quota breaker, and instant Stage 3 fallback.

## Revisit Trigger
Revisit upon commercial production launch (migrate to NVIDIA AI Enterprise, self-hosted vLLM, or a commercial structured-output endpoint via `LlmExtractorPort`), or if primary NIM p95 latency exceeds `4.0 s` on the Golden Corpus.
