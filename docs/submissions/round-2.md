# BriefReady — Round 2 Submission Tracker ("The Build")

> **Scope Notice:** This file is isolated strictly for Round 2 event submission tracking and rubric verification. All evergreen product, architecture, API, security, performance, and ADR documentation lives cleanly in `../` without hackathon-specific noise.

**Team:** Kernel Prime — Tamizharasan R, Shanthan Sai M, Joel S, Azim Fathima A
**Round 2 Deadline:** Tuesday, December 8, 2026 — 10:00 AM IST
**Live Deployed URL:** `<FILL_LIVE_VERCEL_URL_BEFORE_SUBMIT>`
**GitHub Repository URL:** `<FILL_PUBLIC_GITHUB_REPO_URL_BEFORE_SUBMIT>`

---

## 1. Round 2 Judging Rubric Mapping (100 Points Total)

| Rubric Category | Weight | How BriefReady Satisfies It | Verification Artifact |
| :--- | :---: | :--- | :--- |
| **Core Working Product** | Core | Zero-login split-pane workspace, 3 realistic sample requests, quote-cited `Confirmed` / `Unclear` / `Missing` / `Excluded` classification, mechanical `To be confirmed` slot locks, inline editing, copyable outputs, deployed public HTTPS URL. | Live URL Incognito smoke test + `tests/e2e/workspaceFlow.spec.ts` |
| **The Three Named Improvements** | **15 pts** | **Imp. 1:** Full 6-Check Provenance Verifier (DP span aligner + density gate, sentence context, contrastive negation, question check, placeholder-aware Check 5 semantic expansion), Quarantine Tray (`Approve` / `Trim to Quote` / `Edit` / `Discard`), and sweep-line click-to-quote.<br>**Imp. 2:** 4-Vertical Domain Playbooks (`Website`, `Web/Mobile App`, `Design/Branding`, `Content/Copywriting`) + weighted Top-5 Risk-Ranked Question Engine (configurable `3–7`).<br>**Imp. 3:** Upgraded **3-Stage Privacy Mode** (Quick AI, Type-Preserving Context-Masking AI with Pre-Transmission Gate & UTF-16 RAM rehydration, and 100% Local Offline Mode at `0` network calls) + sanitized Export Suite. | `tests/unit/verifier.test.ts`, `tests/unit/playbooks.test.ts`, `tests/unit/privacyMasker.test.ts`, `tests/e2e/offlineZeroEgress.spec.ts` |
| **Technical Depth, Architecture & Reliability** | High | Stateless Next.js + TypeScript modular monolith, Hexagonal `LlmExtractorPort`, Zod v4 native JSON Schema, capability-gated NVIDIA NIM adapter with repair retry & failover, signed cookie rate limits, strict CSP, and `>= 85%` Vitest coverage on `verifier/` & `scanner/`. | `docs/architecture.md`, `docs/decisions/001..004`, `npm run test:coverage` |
| **Testing, Security & Honest Evidence** | High | 20-payload OWASP prompt-injection/XSS/ReDoS suite (`0/20` forges), `@axe-core/playwright` WCAG 2.2 AA audit, unified 3-mode Golden Corpus benchmark (`scripts/runGoldenEval.ts`), and honest separation of measured vs. planned metrics. | `docs/testing-and-quality.md`, `docs/performance-and-benchmarks.md` |
| **Documentation, Disclosures & Team Contributions** | High | Complete living `docs/` suite, pinned dependency/model/AI disclosure registry, and clear per-member contribution statements below. | `README.md`, `docs/dependencies.md`, Section 5 below |

---

## 2. Explicit Changes From Round 1 Plan (Transparent Engineering Diff)

All three Round 1 Named Improvements and every Core MVP invariant remain **100% intact**—nothing promised in Round 1 was dropped. Three disciplined technical upgrades were made and documented via ADRs:

1. **Free Open-Source Models on NVIDIA NIM Replacing Paid OpenAI (`ADR-003`):**
   * *Round 1 Plan:* Single paid OpenAI mini-tier model behind `src/lib/llm/provider.ts`.
   * *Round 2 Upgrade:* Swapped the adapter implementation behind the exact same Hexagonal `LlmExtractorPort` to free open-source models on NVIDIA NIM (`https://integrate.api.nvidia.com/v1`) using capability-gated `response_format: { type: "json_schema" }`, thinking-token suppression, single-turn Zod repair retry, and automatic fallback (`meta/llama-3.3-70b-instruct`), reducing inference cost to `$0` while keeping Layers 1, 3, and 4 untouched.
2. **Zod v4 Native `z.toJSONSchema()` Replacing Deprecated `zod-to-json-schema` (`ADR-003`):**
   * Removed deprecated third-party converter in favor of Zod v4 native Draft 2020-12 JSON Schema generation.
3. **Improvement 3 Upgraded Into a 3-Stage Privacy Mode (`ADR-004`):**
   * *Round 1 Plan:* Two modes (Verified AI with basic regex PII scrubber vs. 100% Local Offline Mode).
   * *Round 2 Upgrade:* Preserved **100% Local Offline Mode** completely as **Stage 3 (`0` network requests, `< 50 ms`)** while upgrading the default cloud path into **Stage 2 Context-Masking AI**—using Unicode NFKC + `compromise` NER + custom click-to-redact with type-preserving tokens (`Organization_A`, `Stakeholder_1`, `Project_Alpha`) and exact UTF-16 offset rehydration in ephemeral browser RAM so users protect client identities without sacrificing AI accuracy.
4. **Verifier Hardening (`ADR-002`):**
   * Upgraded Check 1 with LangExtract-style order-preserving DP alignment and `>= 0.85` span density gating; hardened Check 3 with contrastive-pivot clause boundaries (`"No blog, just a 5-page site"`); made Check 5 placeholder-aware for Stage 2 tokens.

---

## 3. Scope Tier Status Tracker

* **MUST (Core MVP Baseline):**
  - [ ] Zero-login split-pane workspace with 3 realistic sample requests
  - [ ] Quote-cited `Confirmed` / `Unclear` / `Missing` / `Excluded` labels (color + icon + text)
  - [ ] Mechanical `To be confirmed` locks on missing decisions
  - [ ] Inline-editable Draft Brief, Confirmed-Only Deliverables Checklist, prioritized Client Questions
  - [ ] One-click Copy (`Plain Text`, `Email`, `isomorphic-dompurify` `Markdown`)
  - [ ] Deployed public HTTPS Vercel link + judge-accessible GitHub repository
* **SHOULD (The Three Named Improvements — 15 pts):**
  - [ ] **Imp. 1:** Full 6-Check Provenance Verifier + Quarantine Tray + bidirectional click-to-quote
  - [ ] **Imp. 2:** 4-Vertical Domain Playbooks (`Website`, `App`, `Design`, `Copy`) + Top-5 risk ranker (`3–7`)
  - [ ] **Imp. 3:** 3-Stage Privacy Mode Selector + Pre-Transmission Context-Masking Gate + 100% Local Offline Mode (`0` network requests)
* **STRETCH (Post-Core / Round 3):**
  - [ ] PDF Export
  - [ ] Full `n = 18–24` Paired A/B Benchmark vs. ChatGPT
  - [ ] 2–4 Week Live-Lead Freelancer Pilot

---

## 4. Three-Minute Live Demo Script

1. **The Problem Contrast (40 s):** Paste *"Build a modern website quickly. Can you also add a dashboard? We'll use our existing logo, no blog needed."* Show how general AI silently invents pages/features, then paste the same message into BriefReady (zero login, `< 50 ms` highlights).
2. **Stage 2 Context-Masking Privacy Gate (40 s):** Paste an organizational example (*"Research portal for Apollo Oncology Chennai led by Dr. Kumar under Project Helios, no blog needed"*). Show automatic type-preserving masking (`Organization_A`, `Stakeholder_1`, `Project_Alpha`), manual click-to-redact, honest NVIDIA NIM disclosure, and click **Generate Verified Brief**.
3. **The Moat — 6-Check Provenance Verifier & Quarantine Tray (55 s):** Click **Website build** (rehydrated exact quote highlight on left), show *"Can you also add a dashboard?"* demoted to `Unclear` (Check 4), *"no blog needed"* routed to `Explicit Exclusions` (Check 3), and an AI-expanded *"analytics & reporting"* suggestion trapped in the **Quarantine Tray** (Check 5) -> click **Trim to Quote**.
4. **Playbooks, Copy & Stage 3 Offline Proof (45 s):** Switch vertical playbook to show tailored `To be confirmed` locks and Top-5 questions, edit one question inline, click **Copy Email**, then open DevTools -> Offline and run **Stage 3 (100% Local Offline Mode)** showing `< 50 ms` output with **0 network requests**.

---

## 5. Individual Team Member Contributions (Update With Exact PRs/Commits Before Submit)

* **Tamizharasan R (Architecture & Verification Lead):** Next.js modular monolith scaffold, Zod v4 schemas, Layer 1 `scanner-core` & 3-category lexicon, full 6-Check Provenance Verifier (DP span aligner, contrastive negation, placeholder-aware Check 5), UTF-16 offset rehydration math, and Golden Corpus evaluation script. *(Commits/PRs: `<FILL>`)*
* **Shanthan Sai M (AI & Product Lead):** `LlmExtractorPort` and capability-gated NVIDIA NIM open-source adapter, strict-schema prompts & abstention few-shots, 4-Vertical Domain Playbooks (`domains.json`), weighted Top-5 Risk-Ranked Question Engine, Golden Corpus annotation, and practitioner interviews. *(Commits/PRs: `<FILL>`)*
* **Joel S (Frontend & Accessibility Lead):** Zero-login split-pane workspace (`SourcePane` + `BriefPane`), sweep-line plain-React click-to-quote highlighter, inline editing, interactive `QuarantineTray`, 3-Stage `PrivacyModeSelector` & `PreTransmissionModal`, sanitized `ExportBar`, and WCAG 2.2 AA 320 px responsive reflow. *(Commits/PRs: `<FILL>`)*
* **Azim Fathima A (Security, QA & Deployment Lead):** `POST /api/v1/brief-reviews` & `GET /api/v1/health` guardrails, HMAC-SHA256 signed stateless cookie + IP rate limiting, daily quota circuit breaker, CSP headers, 20-payload OWASP prompt-injection/XSS/ReDoS suite, Playwright E2E + offline zero-egress + `axe-core` suite, and Vercel deployment/CI. *(Commits/PRs: `<FILL>`)*

---

## 6. Pre-Submission Incognito Verification Checklist

- [ ] Open live Vercel URL in a fresh **Incognito browser window** (verify zero login wall, zero console errors).
- [ ] Run `GET https://<LIVE_URL>/api/v1/health` -> returns `200 OK` with live NIM model ID.
- [ ] Test all **3 sample requests** across **Stage 1**, **Stage 2** (verify rehydrated quotes align character-for-character), and **Stage 3** (DevTools Network tab shows `0` requests).
- [ ] Verify public GitHub repository opens in Incognito with clean build-window commit history and zero secrets (`.env.local` never committed).
- [ ] Verify `README.md` contains live link, local setup commands, pinned NIM model ID, measured Golden Corpus table, AI-assistance disclosure, and individual contribution statements.
- [ ] Export/upload any required Round 2 summary PDF and verify every hyperlink works.
