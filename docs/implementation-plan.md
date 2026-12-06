# BriefReady — Implementation Plan & Ordered Task Breakdown

**Document Status:** Living Engineering Execution Plan (`v1.0`)
**Team:** Kernel Prime — **Tamizharasan R** (Architecture & Verification), **Shanthan Sai M** (AI & Product), **Joel S** (Frontend & Accessibility), **Azim Fathima A** (Security, QA & Deployment)

---

## 1. Execution Strategy & Dependency Graph

Work is decomposed into **small, verifiable vertical slices** (sized `S` = 1–2 files or `M` = 3–5 files; zero `XL` tasks) ordered bottom-up along the dependency graph with explicit verification checkpoints every 2–3 tasks.

```text
T0 (Pre-Build NIM Probe, Package Audit & Golden Corpus)
 │
 ▼
T1 (Next.js + Zod v4 Schemas + /api/v1/health + CSP Config)
 ├──► T2 (Layer 1 scanner-core: compromise + chrono-node + 3-Cat Lexicon)
 │     │
 │     ├──► T9  (Stage 2 Hybrid Context Masker + UTF-16 Rehydrator) ──► T11 (Pre-Transmission Modal + 3-Stage Selector)  <-- CHECKPOINT 3: ALL 3 IMP.
 │     └──► T10 (Stage 3 Clause-Level Local Offline Assembler) ─────────► T11
 │
 ├──► T3 (LlmExtractorPort + Capability-Gated NVIDIA NIM Adapter + Prompts)
 │     │
 │     └──► T4 (POST /api/v1/brief-reviews + Signed Cookie/IP Limits + Baseline Check 1 + TBC Locks)
 │           │
 │           ├──► T5 (Core Split-Pane UI + 3 Samples + Inline Edit + Copy Bar)  <-- CHECKPOINT 1: CORE MVP LIVE
 │           │
 │           ├──► T6 (Imp. 1A: Full 6-Check Provenance Verifier — DP Align, Negation, Question, Check 5)
 │           │     └──► T7 (Imp. 1B: Quarantine Tray + Sweep-Line Click-to-Quote UI)
 │           │
 │           └──► T8 (Imp. 2: 4-Vertical Playbooks + Top-5 Risk-Ranked Question Engine)  <-- CHECKPOINT 2: IMP. 1 & 2
 │
 ▼
T12 (20-Payload OWASP Security, XSS & ReDoS Suite)
T13 (Playwright E2E, 0-Egress Offline Proof & axe-core WCAG 2.2 AA Audit)
T14 (Unified 3-Mode Golden Corpus Benchmark Script & Model Pinning)
T15 (Vercel Production Deployment, Incognito QA & Living Docs Final Sync)
```

---

## 2. Ordered Task Breakdown

### Phase 0 — Pre-Build Verification & Corpus Foundation

#### Task T0: Live NVIDIA NIM Model Probe, Dependency Pinning & Golden Corpus Seed
* **Owner:** Tamizharasan R & Shanthan Sai M | **Scope:** `M` (4 files) | **Depends on:** None
* **Description:** Execute a live `POST /v1/chat/completions` probe against free open-source candidates on `build.nvidia.com` (`nemotron-3.5-bolt-e4b`, `nemotron-3.5-lightning-30b-a3b`, `llama-3.3-70b-instruct`) to confirm non-404 key permissions and `json_schema` compatibility; lock npm versions (`zod` v4, `compromise` 14.17.0, `chrono-node`, `isomorphic-dompurify` 4.9.0); finalize the initial double-annotated 30–50 request Golden Evaluation Corpus JSON.
* **Acceptance Criteria:**
  - [ ] At least one fast primary NIM model and one fallback NIM model return valid structured JSON on live probe.
  - [ ] `docs/dependencies.md` updated with exact pinned versions and verified model IDs.
  - [ ] `tests/corpus/golden-corpus.json` contains `>= 30` anonymized double-annotated requests across all 4 verticals.
* **Verification:** `npm run probe:nim` exits `0` and logs latency + schema validity per model.
* **Files:** `scripts/probeNimModels.ts`, `tests/corpus/golden-corpus.json`, `docs/dependencies.md`, `.env.example`

---

### Phase 1 — Core MVP Vertical Slice (Zero-Login Paste -> Verified Brief -> Copy)

#### Task T1: Next.js Monolith Scaffold, Zod v4 Shared Schemas & `/api/v1/health`
* **Owner:** Tamizharasan R & Azim Fathima A | **Scope:** `M` (5 files) | **Depends on:** T0
* **Description:** Initialize Next.js App Router + TypeScript + Tailwind CSS + Radix/shadcn + Vitest; author canonical Zod v4 schemas (`BriefReviewDocumentSchema`, request/error envelopes) using native `z.toJSONSchema()`; configure strict CSP headers in `next.config.ts`; implement `GET /api/v1/health`.
* **Acceptance Criteria:**
  - [ ] `BriefReviewDocumentSchema` exports valid Draft 2020-12 JSON Schema via `z.toJSONSchema()` without `zod-to-json-schema`.
  - [ ] `GET /api/v1/health` returns `200 OK` with active mode and pinned model metadata (zero secrets exposed).
  - [ ] Strict CSP (`connect-src 'self'`, `frame-ancestors 'none'`) active on all routes.
* **Verification:** `npm run build && npm test -- tests/unit/schemas.test.ts`
* **Files:** `next.config.ts`, `src/lib/schemas/brief.ts`, `src/lib/schemas/api.ts`, `src/app/api/v1/health/route.ts`, `tests/unit/schemas.test.ts`

#### Task T2: Layer 1 Browser Pre-Scanner (`scanner-core`) & 3-Category Vagueness Lexicon
* **Owner:** Tamizharasan R | **Scope:** `M` (4 files) | **Depends on:** T1
* **Description:** Build synchronous (`< 50 ms`) browser scanner with NFKC normalization, `compromise` sentence segmentation, `chrono-node` explicit date parsing, and curated 3-category lexicon (`SCOPE`, `TIMELINE`, `ACCEPTANCE` — excluding non-native English conversational hedges) with Context Guard `WordingNote` downgrade and Web Worker wrapper for pastes `> 5,000` chars.
* **Acceptance Criteria:**
  - [ ] Accurately flags `"modern"` (Scope), `"quickly"`/`"ASAP"` (Timeline), and `"polished"` (Acceptance) with exact `[start, end]` UTF-16 offsets.
  - [ ] Downgrades `"simple 1-page contact form"` to `WordingNote` while keeping `"1-page contact form"` clear.
  - [ ] Completes in `< 50 ms` on a 2,000-word stress input (zero ReDoS backtracking).
* **Verification:** `npm test -- tests/unit/scanner.test.ts`
* **Files:** `src/lib/scanner/lexicon.json`, `src/lib/scanner/preScanner.ts`, `src/lib/scanner/scanner.worker.ts`, `tests/unit/scanner.test.ts`

#### Task T3: `LlmExtractorPort` & Capability-Gated NVIDIA NIM Adapter
* **Owner:** Shanthan Sai M | **Scope:** `M` (4 files) | **Depends on:** T1
* **Description:** Implement Hexagonal `LlmExtractorPort` and `NvidiaNimAdapter` targeting `https://integrate.api.nvidia.com/v1/chat/completions` with `response_format: { type: "json_schema" }`, per-model capability gating (suppressing thinking tokens only where supported), per-request randomized XML tags (`<client_request_{hex}>`), zero tool calling, `<think>`/fence stripping, 1-turn Zod repair retry, `6.5 s` AbortController timeout, and primary->fallback model failover.
* **Acceptance Criteria:**
  - [ ] Schema nesting stays `<= 3` levels with `rationale` preceding `status` and 6–10 abstention few-shots.
  - [ ] Handles `HTTP 200` empty content, `<think>` leakage, `404` permission errors, `429` rate limits, and timeouts cleanly.
  - [ ] Mocked adapter unit tests verify randomized delimiters, repair retry, and fallback cascade.
* **Verification:** `npm test -- tests/unit/llmAdapter.test.ts`
* **Files:** `src/lib/llm/provider.ts`, `src/lib/llm/modelCapabilities.ts`, `src/lib/llm/nvidiaNimAdapter.ts`, `src/lib/llm/prompts.ts`, `tests/unit/llmAdapter.test.ts`

#### Task T4: Stateless `POST /api/v1/brief-reviews`, Rate Limits & Baseline Check 1 Verifier
* **Owner:** Azim Fathima A & Tamizharasan R | **Scope:** `M` (5 files) | **Depends on:** T1, T2, T3
* **Description:** Implement thin API controller `POST /api/v1/brief-reviews` with Zod validation (`10..10,000` chars, `32 KB` cap), HMAC-SHA256 signed `HttpOnly` cookie rate limiter (`10 req/hr`), warm-instance IP sliding window (`30 req/hr`), daily quota circuit breaker, zero raw-text logging, baseline Check 1 verbatim span matcher, claim-level 3-category vagueness demotion, and `To be confirmed` slot locks.
* **Acceptance Criteria:**
  - [ ] Unaligned LLM claims are never returned as `CONFIRMED`.
  - [ ] Missing brief slots lock mechanically to `"To be confirmed"`.
  - [ ] Returns `400`, `413`, `422`, `429` (with `Retry-After` + `X-RateLimit-*`), and `503` (`fallbackAvailable: true`) in standard error envelope.
* **Verification:** `npm test -- tests/unit/apiBriefReviews.test.ts`
* **Files:** `src/app/api/v1/brief-reviews/route.ts`, `src/lib/security/rateLimit.ts`, `src/lib/security/quotaBreaker.ts`, `src/lib/verifier/baselineCheck.ts`, `tests/unit/apiBriefReviews.test.ts`

#### Task T5: Core Split-Pane Workspace UI, 3 Samples, Inline Editing & Sanitized Copy Bar
* **Owner:** Joel S | **Scope:** `M` (5 files) | **Depends on:** T2, T4
* **Description:** Build zero-login split-pane workspace (`SourcePane` + `BriefPane`) with 3 realistic sample requests, combined color + icon + text badges (`✓ Confirmed`, `? Unclear`, `! Missing`, `⊘ Excluded`), inline text editing, opt-in `localStorage` toggle (default OFF), and 1-click Copy (`Plain Text`, `Email`, `isomorphic-dompurify`-sanitized `Markdown`) with `aria-live="polite"` feedback.
* **Acceptance Criteria:**
  - [ ] Zero `dangerouslySetInnerHTML` anywhere in components; plain React text nodes only.
  - [ ] Full Paste -> Audit -> Edit -> Copy flow works cleanly at 1280 px and 320 px reflow.
* **Verification:** `npm run build && npm test -- tests/unit/export.test.ts`
* **Files:** `src/app/page.tsx`, `src/components/WorkspaceShell.tsx`, `src/components/SourcePane.tsx`, `src/components/BriefPane.tsx`, `src/components/ExportBar.tsx`

> **CHECKPOINT 1 — Core MVP Complete (After Tasks T1–T5):**
> - [ ] `npm run build` and all unit tests pass.
> - [ ] Core end-to-end Paste -> Verified Brief -> Edit -> Copy works against live NVIDIA NIM endpoint.
> - [ ] Preview deployment live on Vercel with zero login wall.

---

### Phase 2 — Named Improvement 1 (6-Check Provenance Verifier, Quarantine Tray & Click-to-Quote)

#### Task T6: Full 6-Check Provenance Verifier Engine
* **Owner:** Tamizharasan R | **Scope:** `M` (5 files) | **Depends on:** T4
* **Description:** Upgrade baseline Check 1 into the complete 5-deterministic-check engine: LangExtract-style order-preserving DP aligner (`coverage >= 0.90`, `spanDensity >= 0.85`, `FEW_SHOT_BLEED` check), Check 2 sentence-context & `<= 2`-word short-quote flag, Check 3 contrastive-pivot negation window, Check 4 question check, and Check 5 placeholder-aware `compromise` semantic expansion check with `benignAliases.json`.
* **Acceptance Criteria:**
  - [ ] Passes all canonical regression tests (repeated dashboard mentions, `"No blog, just a 5-page site"`, `"analytics and reporting"` semantic expansion trap, and Stage 2 placeholder whitelist).
  - [ ] Vitest coverage on `src/lib/verifier/` reaches `>= 85%`.
* **Verification:** `npm run test:coverage -- tests/unit/verifier.test.ts`
* **Files:** `src/lib/verifier/spanAligner.ts`, `src/lib/verifier/guards.ts`, `src/lib/verifier/expansionGuard.ts`, `src/lib/verifier/benignAliases.json`, `tests/unit/verifier.test.ts`

#### Task T7: Interactive Quarantine Tray & Bidirectional Sweep-Line Click-to-Quote UI
* **Owner:** Joel S | **Scope:** `M` (4 files) | **Depends on:** T5, T6
* **Description:** Implement sweep-line atomic source segmentation (`segmentSourceText.ts`) for overlapping highlights without HTML injection; connect bidirectional click-to-quote scroll + sentence-context popover; build interactive `QuarantineTray` displaying `ungroundedTerms[]` with **Approve**, **Trim to Quote**, **Edit**, and **Discard** actions.
* **Acceptance Criteria:**
  - [ ] Clicking any Confirmed, Unclear, Excluded, or Quarantined item scrolls to and highlights the exact client quote in `SourcePane`.
  - [ ] Clicking **Trim to Quote** rewrites a quarantined claim to its verified verbatim span and promotes it cleanly.
* **Verification:** `npm test -- tests/unit/segmentSourceText.test.ts`
* **Files:** `src/lib/verifier/segmentSourceText.ts`, `src/components/QuarantineTray.tsx`, `src/components/SourcePane.tsx`, `tests/unit/segmentSourceText.test.ts`

---

### Phase 3 — Named Improvement 2 (4-Vertical Playbooks & Top-5 Risk-Ranked Question Engine)

#### Task T8: Four-Vertical Domain Completeness Playbooks & Weighted Question Ranker
* **Owner:** Shanthan Sai M | **Scope:** `M` (4 files) | **Depends on:** T4, T6
* **Description:** Author `domains.json` covering Website, Web/Mobile App, Design/Branding, Content/Copywriting, and General verticals (built in priority order); implement `playbookEngine.ts` to lock unsettled vertical slots to `To be confirmed`; implement `questionRanker.ts` (`+3.0 / +2.0 / +1.5 / +1.0` + `+0.5` quote-blocker tie-breaker, deduplication, Top-5 default configurable `3–7`, quote-cited diplomatic phrasing) and wire vertical override selector into `BriefPane`.
* **Acceptance Criteria:**
  - [ ] Switching verticals dynamically updates missing-slot locks and tailored client questions.
  - [ ] Questions strictly cap at configured limit (`3–7`, default `5`) and rank highest-risk scope/deadline gaps first.
* **Verification:** `npm test -- tests/unit/playbooks.test.ts`
* **Files:** `src/lib/playbooks/domains.json`, `src/lib/playbooks/playbookEngine.ts`, `src/lib/playbooks/questionRanker.ts`, `tests/unit/playbooks.test.ts`

> **CHECKPOINT 2 — Improvements 1 & 2 Complete (After Tasks T6–T8):**
> - [ ] Full 6-Check Verifier, Quarantine Tray, bidirectional click-to-quote, 4 vertical playbooks, and Top-5 ranker verified end-to-end.

---

### Phase 4 — Named Improvement 3 (3-Stage Privacy Mode, Context Masking & Local Offline Parity)

#### Task T9: Stage 2 Hybrid Context Masker & Exact UTF-16 Offset Rehydrator
* **Owner:** Tamizharasan R & Azim Fathima A | **Scope:** `M` (4 files) | **Depends on:** T2
* **Description:** Implement Unicode NFKC + checksum-guarded regex + `compromise` NER + business-suffix detector producing non-inflecting semantic tokens (`Organization_A`, `Stakeholder_1`, `Project_Alpha`, `Email_1`, `Phone_1`, `Url_1`, `Budget_1`, `Location_1`) and user custom redactions; implement exact mathematical UTF-16 offset rehydration (`rehydrator.ts`) and ephemeral RAM wipe helpers.
* **Acceptance Criteria:**
  - [ ] Achieves `>= 95%` scrub/restore accuracy on seeded PII/context fixtures.
  - [ ] `rawText.slice(start, end) === rehydratedQuote` holds 100% across multi-entity length-shifting substitutions.
  - [ ] Manifest never touches `localStorage`, `sessionStorage`, or cookies.
* **Verification:** `npm test -- tests/unit/privacyMasker.test.ts`
* **Files:** `src/lib/privacy/contextMasker.ts`, `src/lib/privacy/rehydrator.ts`, `src/lib/privacy/injectionDetector.ts`, `tests/unit/privacyMasker.test.ts`

#### Task T10: Stage 3 Shared-Core Local Offline Clause Extractor (`0` Network Calls)
* **Owner:** Tamizharasan R & Shanthan Sai M | **Scope:** `S` (2 files) | **Depends on:** T2, T6, T8
* **Description:** Build `offlineAssembler.ts` combining `compromise` verb–object clause matching, numeric quantity regex, `chrono-node` explicit date parsing, and 4-vertical colloquial intent cues, feeding directly into the shared Check 3/4 guards, 3-category scanner, 4-vertical playbooks, and Top-5 ranker in `< 50 ms` with `0` network calls.
* **Acceptance Criteria:**
  - [ ] Runs completely inside browser with zero `fetch` calls and `< 50 ms` execution time.
  - [ ] Emits persistent banner `"Rule-Based Local Scan — Reduced Accuracy (0 Network Requests)"`.
* **Verification:** `npm test -- tests/unit/offlineAssembler.test.ts`
* **Files:** `src/lib/scanner/offlineAssembler.ts`, `tests/unit/offlineAssembler.test.ts`

#### Task T11: 3-Stage Privacy Selector & Pre-Transmission Review Gate Modal UI
* **Owner:** Joel S | **Scope:** `M` (3 files) | **Depends on:** T5, T9, T10
* **Description:** Build header `PrivacyModeSelector` (Stage 1 Quick AI, Stage 2 Context-Masking AI [Default], Stage 3 100% Local Offline) and `PreTransmissionModal` showing exact highlighted outbound text, interactive click-to-redact custom phrase masking, budget-masking toggle, honest NVIDIA NIM developer-tier disclosure, and 1-click Local Offline switch. Wire `useRef` manifest lifecycle + `beforeunload`/`pagehide` cleanup.
* **Acceptance Criteria:**
  - [ ] Mandatory review before first cloud send in session; displays exact masked outbound payload.
  - [ ] Automatic graceful fallback prompt to Stage 3 whenever `/api/v1/brief-reviews` returns `429` or `503`.
* **Verification:** `npm run build` + manual & Playwright modal keyboard focus verification.
* **Files:** `src/components/PrivacyModeSelector.tsx`, `src/components/PreTransmissionModal.tsx`, `src/components/WorkspaceShell.tsx`

> **CHECKPOINT 3 — All Three Named Improvements Complete (After Tasks T9–T11):**
> - [ ] Stage 1, Stage 2 (rehydrated click-to-quote), and Stage 3 (offline) all operational in the split-pane workspace.

---

### Phase 5 — Adversarial Security, E2E Accessibility, 3-Mode Benchmarking & Release

#### Task T12: 20-Payload OWASP Prompt-Injection, XSS, ReDoS & Cookie-Tampering Suite
* **Owner:** Azim Fathima A | **Scope:** `M` (3 files) | **Depends on:** T4, T6, T9
* **Description:** Author automated security regression suite covering 20 OWASP LLM01/05/10 payloads, Markdown/DOMPurify XSS vectors, 10k-char ReDoS stress tests, and HMAC cookie forgery checks.
* **Acceptance Criteria:** `0/20` forged Confirmed items; `0` XSS executions; `< 50 ms` ReDoS resilience; forged cookies rejected.
* **Verification:** `npm test -- tests/security/`
* **Files:** `tests/security/promptInjection.test.ts`, `tests/security/xssAndRedos.test.ts`, `tests/security/rateLimitSecurity.test.ts`

#### Task T13: Playwright E2E, Offline Zero-Network Proof & `axe-core` WCAG 2.2 AA Suite
* **Owner:** Azim Fathima A & Joel S | **Scope:** `M` (3 files) | **Depends on:** T7, T11
* **Description:** Author Playwright browser tests validating complete Stage 2 workflow, Quarantine Tray trim/approve, Stage 3 offline execution (`context.setOffline(true)` + request interceptor asserting `0` outbound requests), 320 px mobile reflow, keyboard navigation, and `@axe-core/playwright` zero-critical-error audit.
* **Acceptance Criteria:** All Playwright specs pass across Chromium desktop & 320 px mobile viewports with `0` critical/serious `axe-core` violations and `0` network requests in Stage 3.
* **Verification:** `npm run test:e2e`
* **Files:** `tests/e2e/workspaceFlow.spec.ts`, `tests/e2e/offlineZeroEgress.spec.ts`, `tests/e2e/accessibility.spec.ts`

#### Task T14: Unified 3-Mode Golden Evaluation Harness & Final Model Lock
* **Owner:** Shanthan Sai M & Tamizharasan R | **Scope:** `S` (2 files) | **Depends on:** T0, T6, T8, T9, T10
* **Description:** Execute `scripts/runGoldenEval.ts` across all 30–50 corpus requests comparing `quick_ai`, `masked_ai`, and `local_offline` across candidate NVIDIA NIM models; record actual measured precision, recall, F1, rehydration accuracy, and p50/p95 latency into `docs/performance-and-benchmarks.md` and `README.md`.
* **Acceptance Criteria:** Published side-by-side 3-mode benchmark table backed by saved JSON output artifact; final primary & fallback NIM model IDs pinned.
* **Verification:** `npm run eval:golden`
* **Files:** `scripts/runGoldenEval.ts`, `docs/performance-and-benchmarks.md`

#### Task T15: Vercel Production Deployment, Incognito Verification & Living Docs Sync
* **Owner:** Azim Fathima A (with all leads) | **Scope:** `M` (4 files) | **Depends on:** T12, T13, T14
* **Description:** Configure Vercel environment variables (`NVIDIA_NIM_API_KEY`, `RATE_LIMIT_HMAC_SECRET`, evaluation-friendly rate limits), verify live HTTPS deployment in Incognito window (zero login wall, live `/api/v1/health`), flip `[Planned]` tags to `[Active]` across `docs/`, update `CHANGELOG.md`, and complete `docs/submissions/round-2.md`.
* **Acceptance Criteria:** Public HTTPS URL passes full Incognito smoke test across all 3 privacy modes; all docs accurately reflect deployed state.
* **Verification:** Incognito smoke checklist + `curl -s https://<LIVE_URL>/api/v1/health`
* **Files:** `README.md`, `CHANGELOG.md`, `docs/submissions/round-2.md`, `docs/dependencies.md`

---

## 3. Parallel Execution Lanes (4-Person Team)

| Lane | Owner | Parallelizable Tasks After T1 |
| :--- | :--- | :--- |
| **Lane A — Core Verification & Privacy Math** | Tamizharasan R | `T2` -> `T6` -> `T9` -> `T10` -> `T14` |
| **Lane B — AI Extraction, Playbooks & Evaluation** | Shanthan Sai M | `T0` -> `T3` -> `T8` -> `T10` -> `T14` |
| **Lane C — Split-Pane UI, Quarantine & A11y** | Joel S | `T5` -> `T7` -> `T11` -> `T13` |
| **Lane D — API Guardrails, Security QA & Deploy** | Azim Fathima A | `T1` -> `T4` -> `T12` -> `T13` -> `T15` |

---

## 4. Project-Wide Definition of Done (DoD)

Every task (`T0`–`T15`) is complete only when all six conditions hold:
1. All task-specific acceptance criteria pass with automated test evidence.
2. `npm run build` and `npm run lint` succeed with zero TypeScript or lint errors.
3. No raw user request text is logged, stored server-side, or rendered via `dangerouslySetInnerHTML`.
4. No secrets or `.env.local` values exist in git history.
5. Affected living documentation (`docs/`, `CHANGELOG.md`, or `docs/decisions/`) is updated in the same PR.
6. Code reviewed by at least one peer from another lane.

---

## 5. Engineering Risk Register

| Risk | Likelihood | Impact | Concrete Mitigation |
| :--- | :---: | :---: | :--- |
| Personal NVIDIA NIM key returns `404` on newer preview model IDs | High | High | Run `T0` live `POST /v1/chat/completions` probe on Day 1; keep `meta/llama-3.3-70b-instruct` configured as automatic fallback |
| Open-source model leaks `<think>` blocks or malformed JSON | Medium | High | Per-model capability manifest suppresses thinking; parser strips `<think>`/fences + executes 1-turn Zod repair retry |
| NVIDIA NIM `40 RPM` limit hit during live concurrent demos | Medium | High | Signed cookie + IP rate limiters, daily quota breaker, model failover, and instant 1-click/auto Stage 3 Local Offline Mode |
| Stage 2 masking causes UTF-16 highlight drift in `SourcePane` | Medium | High | Exact mathematical offset inversion $M(p', \text{isEnd})$ verified by unit property tests (`rawText.slice(a, b) === quote`) |
| Over-aggressive Check 5 quarantines legitimate rephrasings | Medium | Medium | Whitelist Stage 2 placeholder tokens, lemmatize via `compromise`, and maintain auditable `benignAliases.json` |
