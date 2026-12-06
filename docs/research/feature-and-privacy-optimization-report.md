# Deep Research & Full-Potential Engineering Report: BriefReady Feature & Privacy Optimization

**Document Status:** Engineering Research Reference (`v1.0`)
**Date:** December 6, 2026

---

## Executive Summary

BriefReady can be engineered to target high parity across all three privacy modes—**Stage 1 (Quick Verified AI)**, **Stage 2 (Context-Masking AI)**, and **Stage 3 (100% Local Offline Mode)**—without compromising its zero-invention guarantee or incurring inference fees during development and evaluation, provided its architecture isolates deterministic verification from model choice.

Unlocking the system's full potential requires four interlocking upgrades:
1. Replacing naive redaction with Unicode-normalized, type-preserving pseudonymization (`Organization_A`, `Stakeholder_1`, `Project_Alpha`) paired with deterministic UTF-16 character-offset rehydration.
2. Targeting free open-source models on NVIDIA NIM through a capability-gated `response_format` (`json_schema`) adapter backed by Zod v4 native schema conversion (`z.toJSONSchema()`) and rate-limit circuit breakers.
3. Upgrading the 6-Check Provenance Verifier with dynamic-programming alignment, a fuzzy span-density gate, contrastive-pivot negation boundaries, and placeholder-aware semantic expansion checks.
4. Sharing identical deterministic playbooks, risk rankers, and clause-level extractors across cloud and offline execution.

**Two Evidence Caveats:**
* While general NLP benchmarks support type-preserving masking, layered PII scanning, and LangExtract-style alignment, no independent public benchmark compares 2026 NVIDIA NIM open-source models on informal freelance client requests; final model pinning and cross-mode parity are design targets that must be validated empirically on BriefReady's 30–50 request Golden Evaluation Corpus.
* NVIDIA NIM free-tier access via the NVIDIA Developer Program (`build.nvidia.com`) is licensed strictly for prototyping, research, development, and testing—production commercialization requires an NVIDIA AI Enterprise license or swapping `LlmExtractorPort` to a commercial endpoint—and reviewed public NVIDIA privacy documentation does not publish a zero-day prompt retention SLA for free developer endpoints, making Stage 2 Context Masking and Stage 3 Local Offline Mode functionally indispensable.

---

## 1. Baseline Architecture Audit & Epistemic Invariants

BriefReady is scoped as a stateless modular monolith built on Next.js (App Router), TypeScript, Tailwind CSS, Radix UI/shadcn, and Zod v4, operating with zero login, zero server-side databases, and zero third-party SaaS integrations.

| Architectural Dimension | Baseline Specification | Key Quantitative Target | Upgrade Driver |
| :--- | :--- | :--- | :--- |
| Epistemic Classification | Tri-state separation (`Confirmed`, `Unclear`, `Missing`) plus `Explicit Exclusions` | 0% unverified AI claims in Confirmed deliverables | Eliminate silent scope invention and missed negations |
| Provenance Verification | Check 1 span alignment in Core MVP; 6-Check Provenance Verifier in Improvement 1 | Fuzzy similarity >= 0.90; Vitest coverage >= 85% on `verifier/` and `scanner/` | Upgrade alignment for repeated phrases and masked tokens |
| Domain Completeness | 4-vertical playbooks (Website, App, Design, Copy) plus Top-5 risk ranker in Improvement 2 | >= 35% higher missing-decision recall vs. Control (`p < 0.05`) | Share playbooks and ranker with Stage 3 for cross-mode parity |
| Privacy and Offline Control | Pre-Transmission Privacy Gate, 100% Local Offline Mode, and Export Suite in Improvement 3 | >= 95% PII scrub/restore; 0 network requests offline | Expand into a 3-stage privacy selector with context masking |
| Inference Backend | Free open-source models on NVIDIA NIM behind `provider.ts` | < 4.0 s p95 (MVP) / < 3.5 s p95 (Release); < 50 ms offline | Zero-cost dev-tier open-source inference with failover |
| Security and Accessibility | OWASP LLM01/02/05/09/10 controls; WCAG 2.2 AA at 320 px reflow | 0/20 injection forges; 0 XSS; 0 critical `axe-core` errors | Harden stateless cookie rate limits and XML/DOM boundaries |

Key dependency upgrades:
* **Zod v4 (`z.toJSONSchema()`):** Replaces deprecated `zod-to-json-schema` (deprecated November 2025) and removes an unnecessary third-party dependency.
* **`isomorphic-dompurify` (v4.9.0):** Provides unified XSS sanitization across browser previews and server-side export paths.
* **3-Stage Privacy Selector:** Preserves 100% Local Offline Mode as Stage 3 while making Stage 2 Context-Masking AI the recommended default.

---

## 2. Client-Side Context Masking & Reversible Pseudonymization

### Hybrid Multi-Layer Browser Detection Stack
Single off-the-shelf NER/rule libraries suffer precision-recall imbalances (for example, PII-TRACE reported Microsoft Presidio at 0.762 character recall / 0.045 precision and zero-shot GLiNER-PII at 0.785 recall / 0.261 precision, while AmBench found 20%–40% recall drops on ambiguous personal names). BriefReady layers four deterministic browser checks without neural weight downloads:
1. **Unicode NFKC Normalization & Invisible-Character Stripping:** Neutralizes zero-width characters and flags mixed-script homoglyphs inside emails/URLs while maintaining a 1:1 raw UTF-16 index map.
2. **Checksum-Guarded Regex Extractors:** Captures emails (`+` subaddresses), E.164/regional phones, URLs, addresses, and budgets using negative lookarounds to exclude benign SKU or account labels.
3. **Browser-Local NER & Suffix Heuristics:** Uses `compromise` (v14.17.0) `.people()`, `.organizations()`, and `.places()` reinforced by business suffixes (`Pvt Ltd`, `LLC`, `Inc`, `GmbH`, `Studio`) and preposition anchors (`for`, `at`, `led by`, `under Project`).
4. **Custom Context Dictionary & Interactive Click-to-Redact Gate:** Lets users tag proprietary codenames (`Project Helios`) directly inside the Pre-Transmission Review Gate.

### Type-Preserving Semantic Tokens vs. Generic Redaction
Research in IEEE BigData 2025 (LOPSIDED) and Anonymizer SLM demonstrates that type-preserving semantic pseudonymization preserves coreference and downstream LLM task quality far better than `[REDACTED]`, while `pii-roundtrip` confirms that non-inflecting singular tokens achieve 99.98%–100% restoration fidelity on English documents. BriefReady uses clean singular tokens (`Organization_A`, `Stakeholder_1`, `Project_Alpha`, `Location_1`, `Email_1`, `Phone_1`, `Url_1`, `Budget_1`) paired with exact mathematical UTF-16 coordinate inversion in ephemeral React `useRef` RAM (see `docs/architecture.md` Section 4.1.C).

---

## 3. Free Open-Source Models & Structured Extraction on NVIDIA NIM

| Candidate Model ID | Active / Total Params & Notes | BriefReady Fit Assessment |
| :--- | :--- | :--- |
| `nvidia/nemotron-3.5-bolt-e4b` | Compact E4B model; confirms `json_schema` on `integrate.api.nvidia.com/v1/chat/completions` | **Top Speed Candidate:** Benchmark first as default low-latency extractor |
| `nvidia/nemotron-3.5-lightning-30b-a3b` | 3B active / 30B total Mamba-2 + MoE hybrid; 1M context | **Primary Balanced Candidate:** Pin `response_format` + Zod repair retry |
| `nvidia/nemotron-3-super-120b-a12b` | 12B active / 120B total MoE; reasons by default unless suppressed | **High-Accuracy Candidate:** Viable under 4 s only with reasoning disabled |
| `deepseek-ai/deepseek-v4.1-flash` | 8B active / 552B total MoE | **Strong Contender:** Probe personal key permissions first (`404` caveat) |
| `mistralai/mistral-large-4-1t-a52b` | 52B active / 1T total MoE; structured outputs | **Quality Ceiling Reference:** Benchmark as accuracy upper bound |
| `meta/llama-3.3-70b-instruct` | 70B dense non-reasoning open model | **High-Reliability Safety Fallback:** Broad account access backup |
| `nvidia/nemotron-3-ultra-550b-a55b` | 55B active / 550B total (~38 s observed with thinking) | **Excluded from Interactive UI:** Exceeds 4 s latency budget |

**Structured Output & Resilience Rules:**
* Use strictly `response_format: { type: "json_schema" }` generated via Zod v4 `z.toJSONSchema()` — never send deprecated `nvext: { guided_json }` or top-level `guided_json`.
* Gate `strict: true`, `reasoning_effort: "none"`, and `enable_thinking: false` per model in `modelCapabilities.ts` to prevent `HTTP 400 Unsupported parameter(s)`.
* Strip `<think>...</think>` blocks and markdown fences, validate with Zod v4, allow at most 1 fast repair retry, probe via real `POST /v1/chat/completions` (not just `GET /v1/models`), and fail over automatically from primary -> `meta/llama-3.3-70b-instruct` -> Stage 3 Local Offline Mode.

---

## 4. Verifier & Local Offline Parity Optimizations

1. **Order-Preserving DP Span Alignment & Dual Density Gate:** Adapted from Google LangExtract (`resolver.py`), aligning repeated mentions in document order with `coverage >= 0.90` and `spanDensity >= 0.85`, plus `FEW_SHOT_BLEED` tagging.
2. **Contrastive-Pivot Negation Window (Check 3):** Halts the 4-token negation lookback at clause punctuation and contrastive pivots (`but`, `just`, `instead`, `only`, `however`) so `"No blog, just a 5-page site"` isolates `"blog"` cleanly without demoting `"5-page site"`.
3. **Placeholder-Aware Check 5 Semantic Expansion:** Whitelists active Stage 2 tokens (`Organization_*`, `Stakeholder_*`, etc.) and auditable `benignAliases.json` while trapping ungrounded additive nouns (`analytics`, `reporting`, `CMS`, `SEO`).
4. **Quantitative Rejection of Browser ONNX NER:** `Xenova/bert-base-NER` requires 93.7 MB (`q4f16`) to 108 MB (`int8`) and multilingual quantized NER requires 233 MB (`q4f16`), violating zero-login instant UX on mobile. Pure deterministic TypeScript (`compromise` v14.17.0 + `chrono-node` + verb–object clause extraction + shared playbooks and Top-5 ranker) delivers `< 50 ms` execution and `0` network calls while maximizing cross-mode benchmark parity.

---

## References

1. Google LangExtract `resolver.py` & Alignment Issues (`#209`, `#259`): https://github.com/google/langextract/blob/main/langextract/resolver.py
2. IEEE BigData 2025 — LOPSIDED Semantic Pseudonymization: https://www.computer.org/csdl/proceedings-article/bigdata/2025/11401540/2eDt8xBX28M
3. Anonymizer SLM Technical Report (Hugging Face): https://huggingface.co/blog/pratyushrt/anonymizerslm
4. PII-TRACE Preprint (`arXiv:2609.22200v1`): https://arxiv.org/html/2609.22200v1
5. `pii-roundtrip` Preprint (`arXiv:2610.34012v1`): https://arxiv.org/html/2610.34012v1
6. FutureAGI PII Detection Engineering Guide (2026): https://futureagi.com/blog/evaluating-llm-pii-detection-2026/
7. NVIDIA NIM Product & API Reference: https://docs.api.nvidia.com/nim/docs/product and https://build.nvidia.com/models
8. NVIDIA Auto-Ontology Structured Output Issue `#440`: https://github.com/NVIDIA/auto-ontology/issues/440
9. H2O Enterprise Guide — NVIDIA NIM LLMs: https://docs.h2o.ai/enterprise-h2ogpte/guide/models-section/nvidia-nim-llms
10. Zod v4 Native JSON Schema Documentation: https://zod.dev/json-schema
11. `compromise` v14.17.0 & `isomorphic-dompurify` v4.9.0 Registries: https://www.npmjs.com/package/isomorphic-dompurify
12. Hugging Face ONNX Model Footprints (`Xenova/bert-base-NER`): https://huggingface.co/Xenova/bert-base-NER/tree/main/onnx
