# BriefReady

**Team Kernel Prime** · CodeAstra India 2026 — Round 2: The Build  
**Live Demo:** `https://<your-vercel-url>.vercel.app`

Standalone, zero-login, zero-integration web app turning one pasted client request into an editable, provenance-verified project brief (**Confirmed** / **Unclear** / **Missing** locked to `To be confirmed`, **Explicit Exclusions**, **Quarantine Tray**, and prioritized **Client Questions**).

---

## 1. What Is Built & Working (Round 2 MVP)

BriefReady treats a messy client email, Slack, or WhatsApp message as **evidence to audit** rather than a creative-writing prompt, running across **3 Privacy Modes**:

1. **Quick AI (`quick_ai`):** Sends the pasted text over HTTPS to NVIDIA NIM open-source inference, then verifies every claim against the original message.
2. **Privacy Mask (`masked_ai`, Default):** Locally masks emails, US & international phone numbers (`+91 ...`), honorific person names (`Dr. ...`), budgets, and user-added phrases (`Custom_Term_1`) in the browser (`02 Privacy review` Pre-Transmission Gate) before sending anonymized text to NIM, then restores masked values in RAM (`useRef` / memory-only, never persisted).
3. **100% Local Offline Mode (`offline`):** Executes **0 network requests** in the browser using deterministic NLP (`compromise`, `chrono-node`), clause-level negation splitting, and vertical checklists, displaying a persistent `"Rule-Based Local Scan · Reduced Accuracy · 0 Network Requests"` notice.

### 4-Layer "Extract–Verify–Lock" Architecture

- **Layer 1 — `<50 ms` Browser Pre-Scanner (`src/lib/scanner/vagueTerms.ts`):** Synchronous 3-category INCOSE/QuARS lexicon (`scope`, `timeline`, `acceptance`), non-native English hedge exclusions (`kind of`, `maybe`, `sort of`, `perhaps`), concrete-qualifier **Context Guard** (`wordingNote` for phrases like `"simple 1-page contact form"`), `chrono-node` date parsing, and negation/question detection.
- **Layer 2 — Stateless API & NIM Failover (`src/app/api/review/route.ts`, `src/app/api/v1/brief-reviews/route.ts`, `src/lib/llm/nvidiaNimAdapter.ts`):** Zod input/output validation (`10..10,000` chars), randomized XML prompt-injection delimiters (`<client_request_...>`), `<think>` and Markdown fence stripping, 1× Zod repair retry, HMAC-signed cookie + salted IP rate limiting (`40 req/hr` session cap), daily quota circuit breaker, `Cache-Control: no-store, max-age=0`, and automatic `> 8s` / `429` / `503` degradation to Local Offline Mode.
- **Layer 3 — Deterministic 6-Check Provenance Verifier (`src/lib/verifier/verifyBrief.ts`):**
  1. **Span Exists:** 3-tier aligner (exact substring → normalized whitespace/quotes → bounded token fuzzy match).
  2. **Sentence Context:** Resolves enclosing sentence `S` and flags `<= 2`-word quotes.
  3. **Clause-Scoped Negation:** Inspects a 4-token pre-span window scoped to the current comma/semicolon clause (`no`, `not`, `without`, `don't`, `skip`, `exclude`) and routes negated items strictly to **Exclusions**.
  4. **Question Check:** Demotes `?` and interrogative sentences (`can you`, `could we`, etc.) to **Unclear**.
  5. **Semantic Expansion:** Uses `compromise` + multi-sentence grounding to quarantine unrequested AI inventions (`Not in scope`) with `ungroundedTerms`.
  6. **Human Approval:** Interactive review, inline editing, and manual `"Added by you"` scope separation.
- **Layer 4 — 9-Screen Split-Pane Workspace (`src/app/page.tsx`, `src/components/`):** `01 Paste` → `02 Privacy review` → `03 Processing` / `03b Processing fallback` → `04 Brief`, `05 Decisions` (Exclusions), `06 Client questions` (coverage bar, `3–7` cap stepper, `Resolves:` tags, keyboard reorder), `07 Review` (Not in scope), and `08 Export` (`Markdown`, `Plain text`, `Client email` × `Full brief` / `Deliverables only`, sanitized via `isomorphic-dompurify`).

---

## 2. Changes From Round 1 Plan (Honest Engineering Log)

- **Cloud AI Provider:** Switched from OpenAI API to **NVIDIA NIM** (`https://integrate.api.nvidia.com/v1`) with capability gating (`src/lib/llm/modelCapabilities.ts`) and failover across `nvidia/nemotron-3.5-bolt-e4b` (primary) and `nvidia/nemotron-3.5-lightning-30b-a3b` / `meta/llama-3.3-70b-instruct` (fallbacks, updated after live probing showed `410 Gone` on older endpoints).
- **Client Privacy & Judge-Safe Rate-Limit Tuning:** Broadened `src/lib/privacy.ts` to mask international phone formats (`+91 98400 12345`) and honorific names (`Dr. Meera Nair`) while keeping generic nouns (`"bakery"`, `"website"`) unmasked; aligned rate-limit cookie `Path=/api` across `/api/review` and `/api/v1/brief-reviews`; raised `RATE_LIMIT_SESSION_PER_HOUR` to `40` so judges can test many unseen messages without hitting `429`.
- **Actual Stack vs. Round 1 Plan:** Core runtime uses `next@16.5.0`, `react@19.3.1`, `zod@4.6.7`, `compromise@14.21.0`, `chrono-node@2.10.3`, `isomorphic-dompurify@4.10.0`, `lucide-react@1.88.0`, and `vitest@5.1.2`. Playwright / `@axe-core/playwright` E2E CI and PDF export are deferred to Round 3.

---

## 3. APIs, AI Models, Libraries & AI-Tool Disclosures

### Installed Dependencies (`package.json`)

| Package | Version | License | Role |
| :--- | :--- | :--- | :--- |
| `next` | `^16.5.0` | MIT | App Router UI + stateless API routes |
| `react` / `react-dom` | `^19.3.1` | MIT | Declarative UI (plain text nodes, zero `dangerouslySetInnerHTML`) |
| `zod` | `^4.6.7` | MIT | Request, candidate, and workspace schema validation |
| `compromise` | `^14.21.0` | MIT | Browser NLP for Check 5 semantic expansion & offline scan |
| `chrono-node` | `^2.10.3` | MIT | Natural-language date/deadline detection |
| `isomorphic-dompurify` | `^4.10.0` | MPL-2.0 / Apache-2.0 | Export sanitization (Markdown / Plain Text / Email) |
| `lucide-react` | `^1.88.0` | ISC | Non-color status icons for WCAG 2.2 AA |
| `tailwindcss` / `@tailwindcss/postcss` | `^4.3.5` | MIT | Responsive styling (`320px` mobile reflow) |
| `typescript` | `^7.0.2` | Apache-2.0 | Static type safety (`tsc --noEmit`) |
| `vitest` | `^5.1.2` | MIT | Unit test runner (`tests/unit/llmAdapter.test.ts`) |
| `tsx` | `^4.23.15` | MIT | Security test runner (`tests/security/*.test.ts`) |

### External AI Endpoint & Models
- **Endpoint:** `https://integrate.api.nvidia.com/v1/chat/completions` (NVIDIA NIM, free developer tier)
- **Models:** `nvidia/nemotron-3.5-bolt-e4b` (primary), `nvidia/nemotron-3.5-lightning-30b-a3b` (configured `.env.example` fallback), `meta/llama-3.3-70b-instruct` (adapter default fallback)

### AI Assistance Disclosure
AI coding and research assistants (**Google Antigravity**, **Gemini**, and **ChatGPT**) were used to accelerate UI scaffolding, test authoring, debugging, and documentation structuring. All architectural boundaries, verification invariants, security audits, and live test approvals were directed and verified by Team Kernel Prime.

---

## 4. Verification & Testing Evidence (Honest Status)

| Check | Result | Scope & Notes |
| :--- | :--- | :--- |
| `npm run typecheck` (`tsc --noEmit`) | **0 errors** | Full TypeScript strict check across `src/` and `tests/` |
| `npm test` (`vitest run`) | **10 / 10 passed** | `tests/unit/llmAdapter.test.ts` (XML delimiters, `<think>`/fence stripping, Zod repair retry, 404/timeout failover) |
| `npm run test:security` (`tsx --test tests/security/*.test.ts`) | **27 / 27 passed** | 20 OWASP LLM01 injection cases, 3 rate-limit/quota tests, 4 XSS/CSP/ReDoS tests (`10k`-char input `< 50 ms`) |
| `npm run build` (`next build`) | **Exit 0** | Production bundle for `/`, `/api/review`, `/api/v1/brief-reviews`, `/api/v1/health` |
| **10-Case Unseen Stress Suite** (`localhost:3000/api/review` + `verifyBrief` + `runOffline`) | **10 / 10 passed** | Tested ultra-short, resume/non-project, WhatsApp slang, exclusion-vs-playbook, already-complete, PII+Context Guard, semantic expansion, prompt injection, multi-negation, and 0-network Offline parity (`HTTP 200` on all 9 AI cases) |

> **Honest User-Testing Note:** Structured external freelancer interviews and the paired A/B benchmark against raw ChatGPT are **planned for Round 3**; no external user-study metrics are claimed in Round 2.

---

## 5. Team Contributions — Team Kernel Prime

| Member | Role | Key Repo Commits & Design Contributions |
| :--- | :--- | :--- |
| **Tamizharasan R** (`shinchxn` / `Tamizharasan`) | Architecture & Verification Lead | Initialized repo, shared contracts & `docs/` (`3c9e02e`); implemented the 9-screen Figma UI redesign (`9932193`, `2df0a8d`); built Zod schemas, Layer 1 3-category pre-scanner (`vagueTerms.ts`), Layer 3 6-Check Provenance Verifier (`verifyBrief.ts`), 100% Local Offline engine (`runOffline.ts`), and `runBriefReady.ts` (`2f4c6a2`, `326f8ed`); resolved unseen-input edge cases and rate-limit/negation patches (`c5fafad`). |
| **Shanthan Sai M** (`SHANTHAN`) | AI & Product Lead | Built `askAI` NVIDIA NIM extractor and project-type checklists (`e33a2eb`, `1b8da73`); implemented structured NIM adapter (`NvidiaNimAdapter`), capability gating, 4-vertical domain playbooks (`domains.json`, `playbookEngine.ts`), risk-weighted Top-5 question ranker (`questionRanker.ts`), and `llmAdapter.test.ts` (`671348a`, `79a4092`, `63f2663`). |
| **Joel S** (`JOEL S`) | Frontend & Accessibility Lead | Designed the 9-screen visual system, split-pane layout, and Figma Dev Mode components (`Mt3Q1IcvIpOI0ejxWB289w`); authored the initial Paste & Brief workspace components (`75b521e`, `12e3209`) and WCAG 2.2 AA accessibility structure (`320px` reflow, non-color status badges). |
| **Azim Fathima A** (`Azim Fathima A` / `azimfathima999`) | Security, QA & Deployment Lead | Built client-side reversible PII masking (`privacy.ts`), `/api/review` & `/api/v1/health` (`3d84d52`, `5996329`, `6e53718`); updated NIM fallback after live probe (`3066264`); added strict CSP headers, injection detector (`749ac3a`), HMAC rate limiter, quota breaker, `/api/v1/brief-reviews` (`e38d022`), 27 security tests (`2ae50db`, `5c6c833`, `539901e`), `aiExtractor.ts` merge cleanup (`7b8825d`), and Vercel deployment. |

---

## 6. Three Major Improvements Planned for Round 3

1. **Improvement 1 — Empirical Freelancer Validation & Paired A/B Benchmark:** Run Golden Corpus regression (`tests/corpus/golden-corpus.json`), a paired A/B evaluation (`n ≥ 18`) against raw ChatGPT, and automated Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA CI checks.
2. **Improvement 2 — Deeper Domain Playbooks & Multi-Turn Reply Re-Import:** Expand 4-vertical + general slot reasoning and allow pasting a client's reply email to automatically resolve `To be confirmed` decisions.
3. **Improvement 3 — Opt-In Local Lightweight SLM (`Qwen3.5-0.8B`):** Fine-tune `Qwen3.5-0.8B` (via Adaption Labs on verifier-filtered BriefReady pairs, quantized to 4-bit WebGPU/GGUF) inside Local Offline Mode—upgrading zero-egress offline scoping from rule-based heuristics to true on-device semantic extraction—plus printable PDF export.

---

## 7. Local Development & Environment Setup

> **Local Offline Mode works immediately with zero API key.** Set `NVIDIA_NIM_API_KEY` only if you want live cloud extraction in Quick AI / Privacy Mask modes.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local and add your NVIDIA_NIM_API_KEY (from https://build.nvidia.com)

# 3. Start local dev server (http://localhost:3000)
npm run dev

# 4. Run verification checks
npm run typecheck
npm test
npm run test:security
npm run build
```

Core engineering specs remain in [`docs/`](./docs/README.md) (`architecture.md`, `product-spec.md`, `api-specification.md`, `security-and-privacy.md`, `decisions/`).
