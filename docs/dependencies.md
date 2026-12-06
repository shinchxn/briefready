# BriefReady — Dependencies, AI Models, Licensing & Disclosure Registry

**Document Status:** Living Dependency Registry (`v1.0`)
**Last Audited:** December 6, 2026

> **Pre-Build Pinning Rule:** Exact semver versions are locked inside `package-lock.json` on repository initialization (`npm ci`). Any package added after initialization requires recording its exact version, license, bundle impact, and justification in this file before merge.

---

## 1. Runtime & Frontend Dependencies

| Package | Target / Verified Version | License | Role in BriefReady | Rationale / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `next` | Latest stable LTS (pin on init) | MIT | Full-stack App Router + stateless API routes | Unified TypeScript modular monolith |
| `react` / `react-dom` | Matched to Next.js release | MIT | Declarative UI rendering | Plain text-node rendering prevents raw HTML injection |
| `typescript` | `^5.x` (pin on init) | Apache-2.0 | Static type safety across layers | Shared contracts between browser and API |
| `zod` | **`v4.x` (or `>= 3.25.0` via `zod/v4`)** | MIT | Runtime validation + native `z.toJSONSchema()` | Replaces deprecated `zod-to-json-schema` (deprecated Nov 2025); eliminates extra dependency and cuts TS compiler overhead |
| `tailwindcss` | Latest stable (pin on init) | MIT | Utility-first styling & responsive reflow | Rapid WCAG 2.2 AA layout implementation |
| `@radix-ui/*` (via shadcn) | Pin exact primitives on init | MIT | Accessible dialogs, tabs, popovers, toggles | Built-in keyboard focus & ARIA semantics |
| `lucide-react` | Pin on init | ISC | Non-color status icons (`✓`, `?`, `!`, `⊘`, `⚠`) | WCAG 2.2 SC 1.4.1 compliance |
| `compromise` | **`14.17.0`** (3 sub-deps) | MIT | Browser NLP: sentence splitting, POS/NER, Check 5 lemmatization, Stage 3 clause extraction | `< 50 ms` pure JS execution; works 100% offline |
| `chrono-node` | Pin latest MIT release on init | MIT | Natural-language date/deadline parser | Separates explicit dates (*"March 15"*) from vague timing (*"ASAP"*) |
| `isomorphic-dompurify` | **`4.9.0`** | MPL-2.0 / Apache-2.0 (dual) | Unified HTML/Markdown XSS sanitization | Runs cleanly in both browser previews and Node export paths |

### Explicitly Rejected / Deferred Packages
* **`zod-to-json-schema`:** Rejected — officially deprecated in favor of Zod v4 native `z.toJSONSchema()`.
* **`@huggingface/transformers` / `onnxruntime-web`:** Rejected for core runtime — adds 93.7–233 MB cold browser model downloads incompatible with zero-login mobile UX (see [`performance-and-benchmarks.md`](./performance-and-benchmarks.md)).
* **PDF Export Library (`@react-pdf/renderer` / `jsPDF`):** Deferred (`[Stretch]`) until core workflow and all three named improvements pass QA.
* **Database / Auth SDKs (`prisma`, `next-auth`, `@supabase/*`):** Excluded by design — BriefReady is strictly stateless with zero accounts.

---

## 2. Development & Quality Assurance Dependencies

| Package | License | Role |
| :--- | :--- | :--- |
| `vitest` + `@vitest/coverage-v8` | MIT | Fast TypeScript unit, security, and contract testing (`>= 85%` coverage target) |
| `@playwright/test` | Apache-2.0 | End-to-end browser tests + offline zero-network verification |
| `@axe-core/playwright` | MPL-2.0 | Automated WCAG 2.2 AA accessibility audits |
| `eslint` + `eslint-config-next` | MIT | Static code quality and security lint rules |
| `tsx` | MIT | Execute `scripts/probeNimModels.ts` and `scripts/runGoldenEval.ts` |

---

## 3. External AI Service & NVIDIA NIM Model Capability Manifest

BriefReady has **zero third-party SaaS integrations** (no email, Slack, WhatsApp, or CRM APIs). Its sole external runtime dependency (used only in Stage 1 and Stage 2; completely bypassed in Stage 3) is an OpenAI-compatible open-source inference endpoint hosted on **NVIDIA NIM** (`https://integrate.api.nvidia.com/v1`).

### Candidate Open-Source Models & Capability Gating (`src/lib/llm/modelCapabilities.ts`)
*(Final primary model ID is locked empirically via `npm run probe:nim` + `npm run eval:golden` on the team's active `nvapi-...` key.)*

| Model ID | Architecture / Size | Capability Flags (Gated Per Model) | Intended Role | Known Operational Caveats |
| :--- | :--- | :--- | :--- | :--- |
| `nvidia/nemotron-3.5-bolt-e4b` | Compact E4B open model | `response_format: json_schema` supported; verify `strict` & thinking flags via probe | **Primary Speed Candidate** | Compact footprint targets `< 3.5 s p95`; latency to be measured on Golden Corpus |
| `nvidia/nemotron-3.5-lightning-30b-a3b` | 3B active / 30B total Mamba-2 + MoE | `response_format: json_schema`; ensure adequate `max_tokens` (1800) + Zod repair retry | **Primary Balanced Candidate** | Strong speed/quality ratio; validate JSON validity rate (`>= 99%`) via probe |
| `nvidia/nemotron-3-super-120b-a12b` | 12B active / 120B total MoE | Must disable default reasoning (`reasoning_effort: "none"` or `enable_thinking: false` where accepted) | **High-Accuracy Candidate** | Default reasoning consumes latency/tokens unless suppressed |
| `deepseek-ai/deepseek-v4.1-flash` | 8B active / 552B total MoE | `response_format: json_schema` | **Alternative Fast Candidate** | Some personal developer accounts report `404` / missing Public API permissions — probe before pinning |
| `mistralai/mistral-large-4-1t-a52b` | 52B active / 1T total MoE | Supports structured outputs & function calling | **Offline Quality Ceiling Reference** | 52B active params likely exceed `< 4.0 s p95` interactive target |
| `meta/llama-3.3-70b-instruct` | 70B dense open model | Non-reasoning dense; reliable broad account access | **High-Reliability Safety Fallback** | High availability backup when newer preview endpoints return `404`/`429` |
| `nvidia/nemotron-3-ultra-550b-a55b` | 55B active / 550B total hybrid | `response_format: json_schema` | **Excluded from Interactive UI** | Observed ~38 s latency with thinking enabled (exceeds 4 s budget) |

### Licensing & Commercialization Terms
* **Development / Evaluation Tier:** NVIDIA Developer Program serverless endpoints (`build.nvidia.com`) provide free prototyping, research, development, and testing access subject to a `40 RPM` account-wide rate limit.
* **Commercial Production Path:** Commercial production deployment requires either upgrading to an **NVIDIA AI Enterprise** license or swapping `src/lib/llm/nvidiaNimAdapter.ts` via `LlmExtractorPort` to a self-hosted vLLM/NIM cluster or commercial inference endpoint—requiring zero changes to Layers 1, 3, or 4.

---

## 4. Internal Curated Data Assets

| Asset File | Origin & License | Purpose |
| :--- | :--- | :--- |
| `src/lib/scanner/lexicon.json` | Team-curated, adapted from published academic INCOSE R7/R8/R9/R35 & QuARS taxonomies (MIT) | 3-category vague-term detection (Scope, Timeline, Acceptance) + Context Guard rules |
| `src/lib/verifier/benignAliases.json` | Team-created (MIT) | Narrow non-expanding synonym whitelist for Check 5 (`mobile-friendly` <-> `responsive`) |
| `src/lib/playbooks/domains.json` | Team-created (MIT) | 4-vertical domain completeness slots + colloquial offline intent cues |
| `tests/corpus/golden-corpus.json` | Team-collected & anonymized (`30–50` requests, MIT) | Double-annotated ground truth for unified 3-mode benchmarking |

---

## 5. AI-Assistance Transparency Log

| Project Area | Role of AI Assistance | Human Ownership & Verification |
| :--- | :--- | :--- |
| **Research & Competitive Synthesis** | Literature aggregation, source verification drafting, and comparative tables | All cited sources checked against live URLs; problem framing & caveats owned by team |
| **Architecture & Documentation** | Structural drafting of specs, OpenAPI contracts, and ADR templates | All architectural choices (monolith, 6-check verifier, NIM swap, 3-Stage Privacy Mode) reviewed and decided by Kernel Prime |
| **Implementation & Testing** | Boilerplate scaffolding, unit test drafting, and CSS layout acceleration | Every line reviewed in PRs; verified deterministically via Vitest, Playwright, `axe-core`, and 20-payload security tests |
