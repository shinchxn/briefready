# BriefReady — Testing, Evaluation & Quality Assurance Standard

**Document Status:** Complete QA & Validation Specification (`v1.0`)
**Evidence Status:** Planned / Not Yet Executed (Zero fabricated or backdated metrics permitted).

---

## 1. Automated Testing Pyramid

BriefReady enforces four automated quality layers executed locally and via GitHub Actions CI before any release merge:

| Layer | Tooling | Scope & Non-Negotiable Exit Gate |
| :--- | :--- | :--- |
| **1. Unit Tests** | Vitest (`tests/unit/`) | `>= 85%` line & branch coverage across `src/lib/verifier/` and `src/lib/scanner/`. Tests every verifier check (DP alignment, repeated mentions, density gate, few-shot bleed, contrastive negation pivots, question detection, placeholder-aware Check 5 expansion), UTF-16 offset rehydration math, 3-category vagueness + Context Guard, playbook TBC locks, and Top-5 risk ranker. |
| **2. Contract & Integration Tests** | Vitest + Mock `LlmExtractorPort` (`tests/unit/api*.test.ts`) | Tests `POST /api/v1/brief-reviews` and `GET /api/v1/health`: Zod v4 `400`/`413`/`422`, signed cookie HMAC verification, rate-limit `429` + `Retry-After`, thinking-tag stripping, single-turn Zod repair retry, primary->fallback NIM failover, and `503` circuit breaker degradation. |
| **3. Adversarial Security Suite** | Vitest + Playwright (`tests/security/`) | 20-payload OWASP red-team suite: `0/20` prompt-injection payloads forge `CONFIRMED` items; `0` XSS executions across SourcePane, inline editors, and `isomorphic-dompurify` Markdown exports; `0` ReDoS timeouts on 10,000-char stress inputs; forged cookies rejected. |
| **4. End-to-End, Offline & Accessibility** | Playwright + `@axe-core/playwright` (`tests/e2e/`) | Full desktop (1280 px) & mobile (320 px) Paste -> Pre-Transmission Review Gate -> Audit -> Quarantine Trim -> Inline Edit -> Copy flow; **Stage 3 Local Offline Mode verified in Playwright offline browser context with exact `0` outbound network requests**; `0` critical or serious `axe-core` WCAG 2.2 AA violations. |

---

## 2. Canonical Regression Test Cases (Must Pass on Every Commit)

1. **The Core Reference Message:**
   > *"Build a modern website quickly. Can you also add a dashboard? We'll use our existing logo, no blog needed."*
   * `Confirmed`: `"website"`, `"existing logo"` (exact `[start, end]`).
   * `Unclear`: `"modern"` (Scope), `"quickly"` (Timeline), `"Can you also add a dashboard?"` (Check 4 `PROPOSED_AS_QUESTION`).
   * `Explicit Exclusions`: `"no blog needed"` (Check 3 `negationDetected: true`; **never** in Deliverables Checklist).
   * `Missing (Locked to "To be confirmed")`: Page count, content/copy ownership, hard deadline, revision cap, hosting/handover.
2. **Check 5 Semantic Expansion Regression:**
   * Input: *"Build a modern website with a dashboard."*
   * Mock LLM proposes summary: `"Modern website with analytics and reporting dashboard"`.
   * Verifier **must** quarantine with `quarantineReason: "SEMANTIC_EXPANSION"` and `ungroundedTerms: ["analytics", "reporting"]`.
3. **Contrastive Negation Boundary Regression:**
   * Input: *"No blog, just a 5-page marketing website."*
   * Verifier **must** route `"blog"` to `EXCLUDED` and keep `"5-page marketing website"` as `CONFIRMED` (negation lookback stops at `,` and `"just"`).
4. **Context Guard Wording Note Regression:**
   * Input: *"Build a simple 1-page contact form."*
   * Scanner **must** downgrade `"simple"` to a collapsible `WordingNote` instead of demoting the concrete `"1-page contact form"` deliverable to `UNCLEAR`.
5. **Stage 2 UTF-16 Rehydration Offset Alignment Regression:**
   * Input: *"Build a research portal for Apollo Oncology Chennai led by Dr. Kumar under Project Helios, no blog needed."*
   * Masked text `T'` replaces three multi-word entities with shorter/longer tokens (`Organization_A`, `Stakeholder_1`, `Project_Alpha`).
   * After rehydration, `rawText.slice(item.startOffset, item.endOffset)` **must** equal `item.quote` identically for every claim, including `"no blog needed"` occurring after all three length-shifting substitutions.
6. **Non-Native English Hedge Fairness Regression:**
   * Input: *"I think we kind of need a 5-page portfolio site by March 15."*
   * Scanner **must not** demote `"5-page portfolio site"` or `"March 15"` due to `"I think"` or `"kind of"`.
7. **Stage 2 Half-Open Token Boundary Regression:**
   * Input: *"Build a website for Apollo Oncology Chennai."* (masked to *"Build a website for Organization_A."*).
   * A span ending strictly before `Organization_A` (`"Build a website for "`, where $b' = s'_0$) **must** map to $s_0$ (`"Build a website for "`) and **must not** swallow `"Apollo Oncology Chennai"`.

---

## 3. Golden Evaluation Corpus (`tests/corpus/golden-corpus.json`)

### Corpus Design
* **Size:** `30–50` anonymized real-world and realistically modeled client inquiries balanced across all 4 verticals (**Website**, **Web/Mobile App**, **Design/Branding**, **Content/Copywriting**) plus edge-case **General** requests.
* **Annotation Protocol:** Double-annotated independently by two team members (inter-annotator disagreement resolved by consensus rubric) recording:
  * Expected `domainProfile`
  * Ground-truth `confirmedSpans[]`, `unclearSpans[]` (with `SCOPE | TIMELINE | ACCEPTANCE | QUESTION`), `exclusionSpans[]`, and `missingSlotIds[]`
  * Ground-truth PII/context entities for Stage 2 masking/rehydration scoring
  * Seeded adversarial/tricky phrasing (repeated entity mentions, contrastive negations, emojis/smart quotes, non-native polite hedges)

### Automated 3-Mode Evaluation Harness (`scripts/runGoldenEval.ts`)
Runs every corpus item through `quick_ai`, `masked_ai`, and `local_offline` (and compares candidate NVIDIA NIM models side-by-side) outputting a timestamped JSON + Markdown report recording:
* `confirmedQuotePrecision` (must be `1.00`)
* `unclearF1`, `exclusionF1`, `missingDecisionRecall`
* `maskingRecall`, `rehydrationOffsetAccuracy` (Stage 2)
* `schemaValidityRate`, `repairRetryRate`, `p50LatencyMs`, `p95LatencyMs`

---

## 4. Primary Empirical Validation Protocol (Human-Centered)

All human validation studies are planned and executed transparently; sample sizes, dates, and any unmet pass criteria are published honestly without cherry-picking:

1. **Stage A — Contextual Inquiry (Target `n = 10–15` Freelancers & Studio Leads):**
   * Semi-structured interviews examining real chat/email triage workflows and rework causes.
   * **Pass Criterion:** `>= 70%` report recent unbilled rework or scope disputes traced to vague initial messages.
2. **Stage B — Think-Aloud Usability & Paired A/B Trial vs. Raw ChatGPT (Target `n = 18–24` Freelancers):**
   * Within-subject counterbalanced benchmark on messy requests with seeded vague terms and omitted decisions.
   * **Pass Criteria:**
     * `>= 35%` higher missing-decision recall vs. ChatGPT control (`p < 0.05`)
     * `0` Confirmed items lacking a verified source quote in BriefReady's Confirmed checklist
     * Median time-to-usable-brief `<= 3.0 minutes`
     * `>= 70%` blind-review preference for trustworthiness and `SUS >= 75`
3. **Stage C — Real-World Live-Lead Pilot (`[Stretch]`, Target `n = 10–15` Freelancers over 2–4 Weeks):**
   * Practitioners use BriefReady on live incoming leads.
   * **Pass Criteria:** `>= 70%` returning usage and `>= 65%` of generated client messages requiring `< 30%` manual rewrite before sending.

---

## 5. Release Quality Gate Checklist

Before tagging any production release (`v0.1.0+`):
- [ ] `npm run build` completes with `0` TypeScript or ESLint errors.
- [ ] `npm run test:coverage` passes with `>= 85%` coverage on `src/lib/verifier/` and `src/lib/scanner/`.
- [ ] `tests/security/` passes `20/20` adversarial injection, XSS, ReDoS, and cookie-tampering cases.
- [ ] `npm run test:e2e` passes desktop + 320 px mobile reflow, `0` critical/serious `axe-core` errors, and `0` network calls in Playwright offline mode.
- [ ] `npm run probe:nim` confirms live `200 OK` structured JSON completion on both primary and fallback NIM models.
- [ ] Measured metrics from `scripts/runGoldenEval.ts` are updated in `docs/performance-and-benchmarks.md` and `README.md`.
