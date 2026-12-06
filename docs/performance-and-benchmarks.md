# BriefReady — Performance Engineering, Observability & Benchmarking

**Document Status:** Complete Performance Budget & Measurement Spec (`v1.0`)
**Evidence Discipline:** All numerical figures in this document distinguish strictly between **Hard Architectural Guarantees**, **Design Targets (Unmeasured)**, and **Measured Results** (populated only from executed artifacts).

---

## 1. User-Facing Performance Goals & Core Web Vitals

BriefReady's core UX promise is turning a messy client message into a verified, copy-ready brief in **under 3 minutes (median)**. Slow initial loads, janky typing/pasting, or multi-second hangs drive freelancers back to raw chat tabs.

### Core Web Vitals Budgets (Current W3C/web.dev Definitions)
*(Note: First Input Delay [FID] is a deprecated historical metric replaced by Interaction to Next Paint [INP]. BriefReady tracks LCP, INP, and CLS.)*

| Metric | Target Budget (75th Percentile) | Measurement Context | Optimization Lever |
| :--- | :--- | :--- | :--- |
| **LCP** (Largest Contentful Paint) | **`<= 1.8 s`** (Good `< 2.5 s`) | Desktop & 4G Mobile (320 px–1440 px) | Zero auth redirects, server-rendered static shell, no blocking hero images or heavy fonts |
| **INP** (Interaction to Next Paint) | **`<= 150 ms`** (Good `< 200 ms`) | Paste, click-to-quote, inline edit, Quarantine clicks | Web Worker offload for pastes `> 5,000` chars; O(n log n) sweep-line memoization via `useMemo` |
| **CLS** (Cumulative Layout Shift) | **`<= 0.05`** (Good `< 0.1`) | Initial load & brief render | Fixed split-pane grid skeleton dimensions; reserved badge & banner heights |

*(Lab runs via Lighthouse/Playwright are reported separately from real-user field telemetry, always specifying device/network profile, measurement window, percentile, and sample size.)*

---

## 2. End-to-End Latency & Timeout Budgets

| Operation / Stage | Latency Budget | Hard Ceiling / Failure Action |
| :--- | :--- | :--- |
| **Layer 1 Browser Pre-Scanner** (`<= 5,000` chars) | **`< 50 ms` (p95)** | Synchronous main-thread execution (`compromise` + `chrono-node` + linear regex) |
| **Layer 1 Browser Pre-Scanner** (`5,001–10,000` chars) | **`< 120 ms` (p95)** | Automatic Web Worker offload (`scanner.worker.ts`) to prevent INP degradation |
| **Stage 2 Context Masking & UTF-16 Rehydration** | **`< 15 ms` (p95)** | Single-pass interval sort `O(m log m)` + linear index sweep `O(n + m)` |
| **Stage 3 Local Offline Full Assembly** | **`< 50 ms` (p95)** | `0` network calls; guaranteed instant response regardless of connectivity |
| **Layer 2 Primary NVIDIA NIM Call** | **`<= 3.0 s` target** | **`6.5 s` AbortController timeout** (leaves `1.5 s` headroom inside `8.0 s` hard API ceiling) |
| **Layer 2 Single-Turn Zod Repair Retry** | **`<= 1.2 s`** | Executes only if `remainingBudgetMs >= 1500` after malformed JSON response |
| **Layer 3 6-Check Provenance Verifier** | **`< 35 ms` (p95)** | Deterministic DP alignment + `compromise` Check 5 on server runtime |
| **End-to-End Stage 1 / Stage 2 (Paste Confirm -> Rendered Audit)** | **`< 4.0 s p95` (MVP) / `< 3.5 s p95` (Final)** | **`8.0 s` hard API timeout** -> `503 PROVIDER_UNAVAILABLE` (`fallbackAvailable: true`) -> Stage 3 |

---

## 3. Client Bundle Optimization & Quantitative Rejection of Browser ONNX NER

Keeping the initial JavaScript payload small is essential for instant zero-login access across desktop and mobile browsers:

| Local Runtime Candidate | Artifact Footprint | Cold-Start & Compatibility Profile | Engineering Verdict |
| :--- | :--- | :--- | :--- |
| **Pure Deterministic TypeScript** (`compromise` v14.17.0 + `chrono-node` + linear regex + JSON lexicons) | Compact JS bundle (exact gzipped KB verified via `next build` bundle analyzer at build start) | `< 50 ms` execution; 100% support on Chrome, Safari, Firefox, iOS, and Android | **Selected Default:** Powers Layer 1, Stage 2 masking, and Stage 3 Local Offline Mode |
| **`@huggingface/transformers` + `Xenova/bert-base-NER`** | **93.7 MB (`q4f16`)** to **108 MB (`int8`)** / **431 MB (`fp32`)** | Multi-second download & WASM memory spikes; fails instant zero-login UX on mobile; CoNLL-2003 news domain mismatch | **Rejected as Default:** Documented quantitatively; deferred to optional user-triggered stretch experiment |
| **Multilingual Quantized NER** (`bert-base-multilingual-cased-ner-hrl`) | **233 MB (`q4f16`)** | Prohibitive mobile download & RAM pressure; token classification only (no deliverable extraction) | **Rejected** |
| **In-Browser WebGPU LLM / Chrome Gemini Nano** | Multi-GB weights (up to 22 GB disk requirement) | Desktop-only; unavailable on Safari, Firefox, iOS, Android | **Rejected** |

**Bundle Discipline Rules:**
* Lazy-load the Pre-Transmission Modal, Export Bar formatters (`isomorphic-dompurify`), and Web Worker chunk via dynamic `import()` so initial shell hydration stays minimal.
* Never ship server-only SDKs, test corpora, or OpenAPI YAML into the client bundle (`next/bundle-analyzer` check before release).

---

## 4. Serverless Resilience Patterns (Applied to a Modular Monolith)

Although BriefReady rejects distributed microservices, it applies proven resilience patterns at the **Trust Boundary 2 -> 3** external call boundary (`src/lib/llm/nvidiaNimAdapter.ts`):

1. **Bounded Timeout (`6.5 s` primary / `8.0 s` total):** Uses `AbortController` so hanging upstream inference never stalls serverless slots or leaves users spinning indefinitely.
2. **Single Jittered Retry on Transient Faults:** Retries once (200–400 ms jitter) on `HTTP 429` or `502`/`503` only if remaining request budget exceeds `2.5 s`.
3. **Model Failover Cascade:** On `HTTP 404` ("Function not found for account") or persistent `429` from the primary NIM model, immediately routes to `NVIDIA_NIM_FALLBACK_MODEL` (e.g., `meta/llama-3.3-70b-instruct`).
4. **Application Circuit Breaker:** Tracks consecutive upstream failures and daily cloud call volume (`DAILY_CLOUD_CALL_CAP`); when tripped, short-circuits immediately (`< 5 ms`) with `503` + `fallbackAvailable: true` so the client drops straight into Stage 3 Local Offline Mode.
5. **Startup Real-Inference Health Probe:** `scripts/probeNimModels.ts` executes a minimal `POST /v1/chat/completions` probe rather than relying solely on `GET /v1/models` (which can return `200` even when inference endpoints return `404` on personal developer keys).

---

## 5. Privacy-Safe Observability (SLIs & SLOs)

Because BriefReady strictly forbids logging raw or masked client request text, observability relies exclusively on **anonymous structured operational metadata** emitted per API call:

```json
{
  "event": "brief_review_completed",
  "timestamp": "2026-12-06T08:05:12.400Z",
  "mode": "masked_ai",
  "domainProfile": "website",
  "modelId": "nvidia/nemotron-3.5-bolt-e4b",
  "httpStatus": 200,
  "totalMs": 1840,
  "llmMs": 1790,
  "verifierMs": 22,
  "repaired": false,
  "counts": { "confirmed": 2, "unclear": 3, "missing": 5, "excluded": 1, "quarantined": 0 }
}
```

| SLI | SLO Target | Alert / Action Trigger |
| :--- | :--- | :--- |
| **API Availability (Cloud + Graceful Stage 3 Fallback)** | `>= 99.0%` | Any unhandled `500` response rate `> 1%` over 5 min |
| **Stage 1/2 API Latency (p95)** | `< 4.0 s` (MVP) / `< 3.5 s` (Final) | Primary NIM p95 `> 4.0 s` -> evaluate faster candidate model in capability manifest |
| **JSON Schema Validity Rate (Post-Repair)** | `>= 99.0%` | Schema failure rate `> 2%` -> inspect prompt/model thinking flags |
| **Zero Unverified Invention Invariant** | `100%` (Zero tolerance) | Any unit/Golden test showing an unaligned Confirmed item blocks CI merge |

---

## 6. Unified Three-Mode Cross-Parity Benchmarking Protocol

Every candidate NVIDIA NIM model and every milestone runs through `scripts/runGoldenEval.ts` across all three privacy modes (`quick_ai`, `masked_ai`, `local_offline`) on the same **30–50 Request Golden Evaluation Corpus**.

| Benchmark Dimension | Guarantee vs. Target | Stage 1: `quick_ai` | Stage 2: `masked_ai` | Stage 3: `local_offline` | Measured Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Confirmed Quote Precision** | **Hard Architectural Guarantee** | `100%` (0 unaligned Confirmed) | `100%` (post-rehydration UTF-16 exact) | `100%` (direct raw source span) | *Pending first build run* |
| **Masking & Rehydration Fidelity** | **Design Target** | N/A | `>= 95%` PII/context scrub & exact offset restore | N/A (`0` network egress) | *Pending first build run* |
| **Unclear & Exclusion F1** | **Design Target** | `>= 0.80 F1` | Parity within `<= 2%` of Stage 1 | Shared Checks 3 & 4 + 3-cat scanner | *Pending first build run* |
| **Missing-Decision Recall** | **Design Target** | `>= 35%` higher than ChatGPT control (`p < 0.05`) | Parity within `<= 2%` of Stage 1 | High parity via shared 4-vertical playbooks | *Pending first build run* |
| **Vague-Term Recall** | **Design Target** | `>= 85%` on seeded corpus | `>= 85%` on seeded corpus | `>= 85%` on seeded corpus | *Pending first build run* |
| **End-to-End Latency (p95)** | **Design Target** | `< 4.0 s` (MVP) / `< 3.5 s` (Final) | `< 4.0 s` (MVP) / `< 3.5 s` (Final) | `< 50 ms` (`0` network requests) | *Pending first build run* |

*Update Rule: Replace "Pending first build run" with dated JSON artifact links, sample size `n`, and exact p50/p95 numbers immediately after executing `npm run eval:golden`.*
