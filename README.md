<div align="center">

<img src="./public/brand/briefready-icon.png" alt="BriefReady" width="56" />

# BriefReady

**Team Kernel Prime · CodeAstra India 2026 — Round 2: The Build**

*Turn one messy client email, Slack, or WhatsApp message into an editable, provenance-verified project brief — with explicit exclusions, `To be confirmed` locks, and prioritized clarifying questions.*


<p align="center">
  <img src="https://img.shields.io/static/v1?label=Next.js&message=16.5&color=000000&style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16.5" />
  <img src="https://img.shields.io/static/v1?label=TypeScript&message=7.0&color=3178C6&style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 7.0" />
  <img src="https://img.shields.io/static/v1?label=Unit%20Tests&message=12%2F12&color=34796E&style=flat-square" alt="Unit Tests: 12/12" />
  <img src="https://img.shields.io/static/v1?label=Security%20Tests&message=27%2F27&color=34796E&style=flat-square" alt="Security Tests: 27/27" />
  <img src="https://img.shields.io/static/v1?label=Stress%20Tests&message=10%2F10&color=34796E&style=flat-square" alt="Stress Tests: 10/10" />
  <img src="https://img.shields.io/static/v1?label=Authentication&message=Zero%20Login&color=34796E&style=flat-square" alt="Zero Login Authentication" />
</p>


**Live Demo:** [`https://<your-vercel-url>.vercel.app`](https://<your-vercel-url>.vercel.app)

<br />

<img src="./docs/screenshots/02-verified-workspace.png" alt="BriefReady Verified Split-Pane Workspace" width="100%" />

</div>

---

## Visual Walkthrough

| Pre-Transmission Privacy Gate (`02 Privacy review`) | Ranked Client Questions & Export (`06 Client questions`) |
| :---: | :---: |
| <img src="./docs/screenshots/01-privacy-gate.png" alt="Pre-Transmission Privacy Gate" width="100%" /> | <img src="./docs/screenshots/03-questions-export.png" alt="Ranked Client Questions" width="100%" /> |
| *Masks emails, US/international phones, honorific names, budgets, and custom phrases locally before any cloud call.* | *Deduplicated, risk-weighted clarifying questions with `Resolves:` badges and sanitized export.* |

---

## Architecture — 4-Layer "Extract–Verify–Lock" Pipeline

```mermaid
flowchart LR
    A["Client Message<br/>(10–10,000 chars)"] --> B["Layer 1: <50 ms Scanner<br/>vagueTerms · chrono-node · negations"]
    B --> C["02 Privacy Gate<br/>Quick AI · Privacy Mask · Offline"]
    C -->|"Cloud Path (HTTPS)"| D["Layer 2: Stateless API + NVIDIA NIM<br/>XML delimiters · Zod · rate limit"]
    D --> E["Layer 3: 6-Check Provenance Verifier<br/>span · context · clause negation · ? · NLP · human"]
    C -->|"Offline Path (0 Network Calls)"| F["100% Rule-Based Local Engine<br/>compromise · chrono-node · checklists"]
    E --> G["Layer 4: Editable Workspace & Sanitized Export<br/>Confirmed · To be confirmed · Exclusions · Quarantine"]
    F --> G
```

---

## Built Today (Round 2) vs. Planned for Round 3

| Status | Capability | Current Reality |
| :--- | :--- | :--- |
| **Built Today (Round 2)** | **Local Offline Mode (`offline`)** | **100% deterministic rule-based** (`compromise` + `chrono-node` + clause-scoped negation + vertical checklists, **0 network calls**). **No custom model has been trained yet.** |
| **Built Today (Round 2)** | **Cloud AI Mode (`quick_ai` / `masked_ai`)** | Pre-trained **NVIDIA NIM** endpoints via stateless API (`nvidia/nemotron-3.5-bolt-e4b` with failover to `nvidia/nemotron-3.5-lightning-30b-a3b` / `meta/llama-3.3-70b-instruct`), gated by Layer 3 6-Check Provenance Verification. |
| **Built Today (Round 2)** | **Privacy Masking & Workspace** | Reversible RAM-only PII masking (`Email_1`, `Phone_1`, `Client_1`, `Budget_1`, `Custom_Term_1`), 9-screen split-pane workspace, `isomorphic-dompurify` export (`Markdown`, `Plain text`, `Client email`), and WCAG 2.2 AA `44×44px` touch targets / `320px` reflow. |
| **Planned for Round 3 (Not Started Yet)** | **1. Empirical Freelancer A/B & CI** | Paired freelancer A/B benchmark (`n ≥ 18`) vs. raw ChatGPT, Golden Corpus regression (`tests/corpus/golden-corpus.json`), and Playwright + `@axe-core/playwright` WCAG 2.2 AA CI. |
| **Planned for Round 3 (Not Started Yet)** | **2. Deeper Playbooks & Reply Re-Import** | Expanded 4-vertical playbooks and multi-turn client-reply re-import to auto-resolve `To be confirmed` decisions. |
| **Planned for Round 3 (Not Started Yet)** | **3. Opt-In Local SLM (`Qwen3.5-0.8B`) & PDF** | *Future R&D Upgrade (Not Yet Trained):* Fine-tune a lightweight `Qwen3.5-0.8B` SLM via Adaption Labs on verifier-filtered pairs (quantized to 4-bit WebGPU/GGUF) as an opt-in upgrade alongside the current rule-based Local Offline Mode, plus printable PDF export. |

---

## Verification Scorecard

| Check | Result | Scope & Notes |
| :--- | :--- | :--- |
| `npm run typecheck` (`tsc --noEmit`) | **0 errors** | Full TypeScript strict check across `src/` and `tests/` |
| `npm test` (`vitest run`) | **12 / 12 passed** | `tests/unit/llmAdapter.test.ts` (10 tests: XML delimiters, `<think>`/fence stripping, Zod retry, failover) + `tests/unit/dataIntegrity.test.ts` (2 tests: strict `decisionId` linkage, dedup, root deliverable) |
| `npm run test:security` (`tsx --test`) | **27 / 27 passed** | 20 OWASP LLM01 injection cases, 3 rate-limit/quota tests, 4 XSS/CSP/ReDoS tests (`10k`-char input `< 50 ms`) |
| `npm run build` (`next build`) | **Exit 0** | Production bundle for `/`, `/api/review`, `/api/v1/brief-reviews`, `/api/v1/health` |
| **10-Case Unseen Stress Suite** | **10 / 10 passed** | Tested ultra-short, non-project, WhatsApp slang, exclusion-vs-playbook, complete brief, PII+Context Guard, semantic expansion, prompt injection, multi-negation, and 0-network Offline parity |

> **Honest User-Testing Note:** Structured external freelancer interviews and the paired A/B benchmark against raw ChatGPT are **planned for Round 3**; no external user-study metrics are claimed in Round 2.

---

## Reference Details

<details>
<summary>Changes From Round 1 Plan</summary>

- **Cloud AI Provider:** Switched from OpenAI API to **NVIDIA NIM** (`https://integrate.api.nvidia.com/v1`) with capability gating (`src/lib/llm/modelCapabilities.ts`) and failover across `nvidia/nemotron-3.5-bolt-e4b` (primary) and `nvidia/nemotron-3.5-lightning-30b-a3b` / `meta/llama-3.3-70b-instruct` (fallbacks, updated after live probing showed `410 Gone` on older endpoints).
- **Client Privacy & Judge-Safe Rate-Limit Tuning:** Broadened `src/lib/privacy.ts` to mask international phone formats (`+91 98400 12345`) and honorific names (`Dr. Meera Nair`) while keeping generic nouns (`"bakery"`, `"website"`) unmasked; aligned rate-limit cookie `Path=/api` across `/api/review` and `/api/v1/brief-reviews`; raised `RATE_LIMIT_SESSION_PER_HOUR` to `40` so judges can test unseen messages without hitting `429`.
- **UI/UX Polish & Accessibility:** Added `44×44px` minimum touch targets, modal/drawer focus restoration on `Escape`, keyboard-operable open-decision cards, and `prefers-reduced-motion` support (`globals.css`, `Primitives.tsx`, `BriefTab.tsx`).
- **Deferred to Round 3:** Playwright / `@axe-core/playwright` CI automation and printable PDF export.

</details>

<details>
<summary>Installed Libraries, NVIDIA NIM Models & AI-Tool Disclosures</summary>

| Package | Version | Role |
| :--- | :--- | :--- |
| `next` | `^16.5.0` | App Router UI + stateless API routes |
| `react` / `react-dom` | `^19.3.1` | Declarative UI (plain text nodes, zero `dangerouslySetInnerHTML`) |
| `zod` | `^4.6.7` | Request, candidate, and workspace schema validation |
| `compromise` | `^14.21.0` | Browser NLP for Check 5 semantic expansion & offline scan |
| `chrono-node` | `^2.10.3` | Natural-language date/deadline detection |
| `isomorphic-dompurify` | `^4.10.0` | Export sanitization (Markdown / Plain Text / Email) |
| `lucide-react` | `^1.88.0` | Non-color status icons for WCAG 2.2 AA |
| `tailwindcss` / `@tailwindcss/postcss` | `^4.3.5` | Responsive styling (`320px` mobile reflow) |
| `typescript` | `^7.0.2` | Static type safety (`tsc --noEmit`) |
| `vitest` | `^5.1.2` | Unit test runner (`tests/unit/*.test.ts`) |
| `tsx` | `^4.23.15` | Security test runner (`tests/security/*.test.ts`) |

- **External AI Endpoint:** `https://integrate.api.nvidia.com/v1/chat/completions` (NVIDIA NIM developer tier)
- **Models:** `nvidia/nemotron-3.5-bolt-e4b` (primary), `nvidia/nemotron-3.5-lightning-30b-a3b` (`.env.example` fallback), `meta/llama-3.3-70b-instruct` (adapter default fallback)
- **AI Assistance Disclosure:** AI coding assistants (**Google Antigravity**, **Gemini**, and **ChatGPT**) were used to accelerate UI scaffolding, test authoring, debugging, and documentation structuring. All architectural boundaries, verification invariants, security audits, and live test approvals were directed and verified by Team Kernel Prime.

</details>

<details>
<summary>Environment Variables, Project Structure &amp; Vercel Deployment</summary>

#### Environment Variables (`.env.example`)

| Variable | Default / Example | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `NVIDIA_NIM_BASE_URL` | `https://integrate.api.nvidia.com/v1` | Cloud AI | NVIDIA NIM OpenAI-compatible base URL |
| `NVIDIA_NIM_API_KEY` | `nvapi-your-key-here` | Cloud AI | Developer API key (optional — Offline Mode works with none) |
| `NVIDIA_NIM_PRIMARY_MODEL` | `nvidia/nemotron-3.5-bolt-e4b` | Cloud AI | Primary extraction model |
| `NVIDIA_NIM_FALLBACK_MODEL` | `nvidia/nemotron-3.5-lightning-30b-a3b` | Cloud AI | Secondary NIM model on 404/429/timeout |
| `RATE_LIMIT_HMAC_SECRET` | `replace-with-64-char-random-hex` | Prod | HMAC secret signing `br_rl` session rate-limit cookies |
| `RATE_LIMIT_SESSION_PER_HOUR` | `40` | Optional | Per-session hourly cloud extraction limit |
| `RATE_LIMIT_IP_PER_HOUR` | `30` | Optional | Per-IP hourly cloud extraction limit |
| `DAILY_CLOUD_CALL_CAP` | `500` | Optional | Global daily cloud quota circuit breaker |

#### Project Layout

- `src/app/` — App Router entry (`page.tsx`, `globals.css`) and stateless endpoints (`/api/review`, `/api/v1/brief-reviews`, `/api/v1/health`)
- `src/components/` — 9-screen editorial workspace (`PasteScreen`, `PrivacyReviewModal`, `ProcessingScreen`, `BriefTab`, `ClientQuestionsTab`, `OriginalMessageRail`, `ExportDrawer`)
- `src/lib/` — Scanner (`scanner/`), NIM adapter & playbooks (`llm/`, `playbooks/`), 6-Check Verifier (`verifier/`), PII masker (`privacy.ts`), and rule-based offline engine (`offline/`)
- `tests/` — Vitest unit tests (`tests/unit/`) and Node `tsx` security suite (`tests/security/`)

#### Production Deployment (Vercel)

1. Import the repository in Vercel (**Framework Preset:** `Next.js`, **Node.js:** `20+`, **Build Command:** `npm run build`).
2. Add `NVIDIA_NIM_API_KEY` and a 64-character random hex `RATE_LIMIT_HMAC_SECRET` in Vercel Environment Variables.
3. Deploy and verify `GET /api/v1/health` returns `200 OK`.

</details>

---

## Team Contributions — Team Kernel Prime

| Member | Role | Verified Commits & Ownership |
| :--- | :--- | :--- |
| **Tamizharasan R** | Architecture & Verification Lead | Initial wireframes, repo/contracts init (`3c9e02e`), 9-screen UI build from Figma (`9932193`, `2df0a8d`), Zod schemas, Layer 1 scanner, Layer 3 6-Check Verifier, Local Offline engine, and unseen-input audit fixes (`2f4c6a2`, `326f8ed`, `c5fafad`). |
| **Shanthan Sai M** | AI & Product Lead | NVIDIA NIM extractor, capability-gated adapter, 4-vertical playbooks, Top-5 question ranker, and unit tests (`e33a2eb`, `1b8da73`, `671348a`, `79a4092`, `63f2663`). |
| **Joel S** | Frontend & Accessibility Lead | 9-screen Figma component & layout design (`Mt3Q1IcvIpOI0ejxWB289w`), initial Paste/Brief workspace components (`75b521e`, `12e3209`), and WCAG 2.2 AA structure. |
| **Azim Fathima A** | Security, QA & Deployment Lead | Reversible PII masking, API routes & health checks (`3d84d52`, `5996329`, `6e53718`, `3066264`), CSP/rate-limit/quota hardening (`749ac3a`, `e38d022`), 27 security tests (`2ae50db`, `5c6c833`, `539901e`), `aiExtractor.ts` cleanup (`7b8825d`), and Vercel deployment. |

---

## Quickstart

> **Prerequisites:** Node.js `20+` and `npm`. **Local Offline Mode works immediately with zero API key.** Set `NVIDIA_NIM_API_KEY` only if you want live cloud extraction in Quick AI / Privacy Mask modes.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local and add NVIDIA_NIM_API_KEY=nvapi-your-key-here (from https://build.nvidia.com)

# 3. Start local dev server (http://localhost:3000)
npm run dev

# 4. Run verification checks
npm run typecheck
npm test
npm run test:security
npm run build
```

Core engineering specs live in [`docs/`](./docs/README.md).
