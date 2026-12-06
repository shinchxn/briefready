# BriefReady — System Architecture Specification

**Document Status:** Complete End-State Engineering Architecture (`v1.0`)
**Architecture Style:** Stateless Neuro-Symbolic Modular Monolith with Hexagonal External-Port Isolation

---

## 1. Architectural Philosophy & Pattern Selection

BriefReady applies a **Stateless Modular Monolith** (Next.js App Router + TypeScript) with a **Hexagonal Port/Adapter** boundary strictly around external LLM inference (`src/lib/llm/provider.ts`).

* **Why Modular Monolith (Not Microservices):** The system is operated by a 4-person team, processes a single synchronous request lifecycle with zero shared database state, and has no independently scaling background services. Distributed service boundaries would add network hops, CORS/serialization overhead, and deployment complexity with zero benefit (see [`ADR-001`](./decisions/001-stateless-modular-monolith.md)).
* **Why Pure Domain Core (Clean Architecture Dependency Rule):** All deterministic NLP, privacy masking, provenance verification, playbook auditing, and risk ranking modules under `src/lib/` are pure TypeScript with **zero** dependencies on Next.js HTTP primitives, React components, or external SDKs. Dependencies point strictly inward toward `src/lib/schemas/`, enabling identical execution across browser, serverless API, and Vitest unit tests.
* **Why Hexagonal Port Only at the LLM Boundary:** Swapping cloud LLM providers (for example, migrating from paid OpenAI to free NVIDIA NIM open-source models, or adding a commercial fallback later) requires touching only a single adapter file without modifying API routes, verification checks, or UI state.

---

## 2. End-to-End 4-Layer Architecture & Trust Boundaries

```mermaid
flowchart TD
    subgraph TB1["Trust Boundary 1: User Browser (Untrusted Input + Ephemeral Local RAM)"]
        A["Paste Raw Client Request T<br/>(10..10,000 chars)"] --> B["Layer 1: scanner-core (<50 ms)<br/>NFKC Normalize + compromise + chrono-node + 3-Category Lexicon<br/>(Web Worker offload if >5,000 chars)"]
        B --> C{"Selected Privacy Stage"}
        C -- "Stage 3: 100% Local Offline<br/>(0 Network Requests)" --> H["Deterministic Clause Extractor<br/>+ Shared Check 3/4 + Shared 4-Vertical Playbooks<br/>+ Shared Top-5 Ranker"]
        C -- "Stage 1: Quick Verified AI" --> D1["Optional Basic Contact Scrub<br/>+ Disclosure Confirm"]
        C -- "Stage 2: Context-Masking AI<br/>(Recommended Default)" --> D2["Hybrid PII & Context Masker<br/>(Organization_A, Stakeholder_1, Project_Alpha)<br/>+ Pre-Transmission Review Gate"]
        D1 --> SEND["Explicit User Confirm<br/>HTTPS POST /api/v1/brief-reviews"]
        D2 --> SEND
    end

    subgraph TB2["Trust Boundary 2: Stateless Next.js Serverless API (Vercel)"]
        SEND --> E["Thin API Controller & Guardrails<br/>Zod v4 Validation + Signed Cookie & IP Rate Limit<br/>+ Daily Quota Circuit Breaker + Zero Raw-Text Logs"]
        E --> F["Layer 2: LlmExtractorPort -> NvidiaNimAdapter<br/>Randomized XML Delimiters + Capability-Gated json_schema<br/>(Zod v4 z.toJSONSchema, 0 tools, 6.5s timeout, 1 repair retry)"]
        F --> G["Layer 3: 6-Check Provenance Verifier & Lock Gate<br/>1. DP Span Align + Density | 2. Sentence Context<br/>3. Contrastive Negation | 4. Question Check<br/>5. Placeholder-Aware Semantic Expansion | 6. Claim Vagueness + TBC Lock"]
        G --> R["Shared 4-Vertical Playbooks + Top-5 Risk Ranker"]
    end

    subgraph TB3["Trust Boundary 3: External AI Provider"]
        F <--> NIM["NVIDIA NIM Open-Source Endpoint<br/>(integrate.api.nvidia.com/v1)<br/>Primary -> Fallback Model Chain"]
    end

    R -- "Validated BriefReviewDocument JSON" --> I["Browser In-Memory Rehydrator<br/>(UTF-16 Offset Recalculation + Token Swap in React useRef)"]
    H --> J["Layer 4: Split-Pane Editable Workspace<br/>Left: Sweep-Line Plain-React Highlighted Source<br/>Right: Brief, TBC Checklist, Exclusions, Quarantine Tray, Top-5 Qs"]
    I --> J
    J --> K["Sanitized Copy / Export<br/>(Plain Text, Email, isomorphic-dompurify Markdown)"]
```

### Trust Boundary Rules
1. **Trust Boundary 1 (Browser):** Holds the raw client message `T`, the ephemeral Stage 2 replacement manifest `R_k` (strictly in React `useRef` RAM, wiped on reset/unload), all inline user edits, and Stage 3 offline execution.
2. **Trust Boundary 2 (Stateless API):** Never persists requests or responses, never logs raw or masked user text, validates all inbound/outbound payloads with Zod v4, and treats both user input and LLM output as **untrusted data**.
3. **Trust Boundary 3 (NVIDIA NIM):** Receives only the user-approved outbound payload (masked text `T'` in Stage 2) wrapped in randomized XML tags with zero tool/function access.

---

## 3. Sequence Flow (Stage 2 Context-Masking AI — Default Path)

```mermaid
sequenceDiagram
    autonumber
    actor U as Freelancer
    participant UI as Layer 4 Workspace
    participant L1 as Layer 1 Scanner & Masker
    participant API as POST /api/v1/brief-reviews
    participant NIM as NVIDIA NIM (Open-Source LLM)
    participant L3 as Layer 3 6-Check Verifier

    U->>UI: Paste raw client request T
    UI->>L1: Run synchronous pre-scan (<50 ms) & detect PII/Context
    L1-->>UI: Instant highlights + Masked text T' + Manifest R (RAM only)
    UI->>U: Open Pre-Transmission Review Gate (inspect/add redactions)
    U->>UI: Confirm "Generate Verified Brief"
    UI->>API: POST { text: T', domainHint, privacyMode: "masked_ai", maxQuestions, activeTokens }
    API->>API: Validate Zod v4, check signed cookie/IP limits & daily cap
    API->>NIM: Chat Completions (random XML tags + json_schema, 6.5s timeout)
    NIM-->>API: Candidate JSON (stripped of <think>/fences, Zod validated)
    API->>L3: Run Checks 1-5 on Candidate JSON against T'
    L3->>L3: Apply 3-cat vagueness, 4-vertical TBC locks & Top-5 ranker
    L3-->>API: Verified BriefReviewDocument (offsets aligned to T')
    API-->>UI: 200 OK (Cache-Control: no-store + X-RateLimit-* headers)
    UI->>L1: Rehydrate tokens & recalculate UTF-16 offsets (T' -> T) in RAM
    L1-->>UI: Final BriefReviewDocument aligned to raw T
    UI-->>U: Render split-pane audit, Quarantine Tray & copy controls
```

---

## 4. Deep-Dive Component Specifications

### 4.1 Layer 1: Browser Pre-Scanner, Hybrid Context Masker & Stage 3 Offline Engine

Located in `src/lib/scanner/` and `src/lib/privacy/`.

#### A. Synchronous Pre-Scanner (`scanner-core`)
* Runs in `< 50 ms` on pastes up to 5,000 characters; automatically dispatches to a dedicated Web Worker (`scanner.worker.ts`) for inputs `> 5,000` characters to keep Interaction to Next Paint (INP) responsive.
* **Unicode NFKC Normalization:** Normalizes compatibility characters and strips zero-width characters (`\u200B-\u200D\uFEFF`) while retaining a 1:1 index map back to raw UTF-16 code units. Flags mixed-script homoglyphs inside detected emails/URLs.
* **Tokenization & Parsing:** Uses `compromise` (`v14.17.0`) for sentence segmentation, part-of-speech tagging, and local entity detection, paired with `chrono-node` for explicit and relative date extraction (*"by March 15"*, *"next Friday"*).
* **3-Category Claim-Level Vague Scanner (`lexicon.json`):** Flags Scope, Timeline, and Acceptance ambiguity terms adapted from QuARS and INCOSE Rules R7/R8/R9/R35, applying a Context Guard for concretely qualified phrases (*"simple 1-page contact form"* -> `WordingNote`) and excluding conversational hedges (*"kind of"*, *"maybe"*).

#### B. Stage 2 Hybrid Context Masker (`contextMasker.ts`)
Replaces naive `[REDACTED]` blocks—which break sentence grammar and degrade LLM recall—with **non-inflecting, type-preserving semantic tokens**:

| Entity Class | Detection Mechanism | Token Format | Example Transformation |
| :--- | :--- | :--- | :--- |
| Organization / Brand | `compromise.organizations()` + suffix heuristics (`Pvt Ltd`, `LLC`, `Inc`, `GmbH`, `Studio`) + preposition patterns (`for`, `at`) | `Organization_A`, `Organization_B` | `"Apollo Oncology Chennai"` -> `"Organization_A"` |
| Person / Stakeholder | `compromise.people()` + honorifics (`Dr.`, `Mr.`, `Ms.`) + role anchors (`led by`, `contact`) | `Stakeholder_1`, `Stakeholder_2` | `"Dr. Kumar"` -> `"Stakeholder_1"` |
| Project / Codename | Capitalized phrases following `Project`, `Initiative`, `Codename`, `Platform` + user manual tags | `Project_Alpha`, `Project_Beta` | `"Project Helios"` -> `"Project_Alpha"` |
| Email / Phone / URL | Checksum- and lookaround-guarded RFC/E.164 regex (excluding SKU/account labels) | `Email_1`, `Phone_1`, `Url_1` | `"raj@apollo.in"` -> `"Email_1"` |
| Budget / Currency (Toggleable) | Currency symbol + magnitude regex (`$`, `€`, `£`, `₹`, `k`, `L`, `lakhs`) | `Budget_1` (or magnitude-shifted toggle) | `"₹5L"` -> `"Budget_1"` |
| Location / Address | `compromise.places()` + postal/street patterns | `Location_1` | `"Chennai"` -> `"Location_1"` |
| User Custom Secret | Interactive click-and-drag selection in Pre-Transmission Gate | `Confidential_Term_1` | Any proprietary phrase |

#### C. Deterministic UTF-16 Offset Rehydration Algorithm (`rehydrator.ts`)
Because Layer 3 verifies quotes against masked text `T'` while Layer 4 highlights raw text `T`, string replacement alone corrupts character indices. BriefReady executes exact mathematical coordinate inversion:

1. Store the masking pass as a strictly sorted, non-overlapping manifest of replacement records:
   $$R_k = (s_k, e_k, \text{orig}_k, \text{tok}_k), \qquad s_1 < e_1 \le s_2 < e_2 \dots$$
2. Define original length $L_k^{\text{orig}} = e_k - s_k$, token length $L_k^{\text{tok}} = |\text{tok}_k|$, and signed length delta $\Delta_k = L_k^{\text{tok}} - L_k^{\text{orig}}$.
3. In masked text `T'`, token $k$ occupies exact UTF-16 interval $[s'_k, e'_k)$:
   $$s'_k = s_k + \sum_{j=1}^{k-1} \Delta_j, \qquad e'_k = s'_k + L_k^{\text{tok}}$$
4. Given any verified half-open span $[a', b')$ in `T'`, map each endpoint $p' \in \{a', b'\}$ via $M(p', \text{isEnd})$:
   * Compute cumulative delta for all tokens ending at or before $p'$: $D = \sum_{j:\, e'_j \le p'} \Delta_j$.
   * If $p'$ is **strictly interior** to some token $k$ ($s'_k < p' < e'_k$ — e.g., if an LLM accidentally sliced partway through a placeholder), snap deterministically to the enclosing original entity boundary: return $s_k$ when `isEnd === false` and $e_k$ when `isEnd === true`.
   * Otherwise (including exact token boundaries $p' = s'_k$ or $p' = e'_k$), return the exact coordinate $p = p' - D$. Because $s'_k - \sum_{j < k} \Delta_j = s_k$ and $e'_k - \sum_{j \le k} \Delta_j = e_k$, exact boundaries map cleanly without ever swallowing an adjacent token.
5. Substitute every `tok_k` back to `orig_k` across `quote`, `sentenceContext`, `summary`, and `clientQuestions` in browser RAM only. Assert `T.slice(a, b)` matches the rehydrated quote boundary before rendering.

#### D. Stage 3 Local Offline Clause Extractor (`offlineAssembler.ts`)
Runs with `0` network calls in `< 50 ms` by combining:
1. `compromise` verb–object clause matching (`#Verb+ #Determiner? #Adjective* #Noun+`), list splitting, and numeric quantity extraction (`\d+\s+(pages?|screens?|posts?|revisions?)`) with direct raw UTF-16 spans.
2. `chrono-node` explicit date extraction (`Confirmed`) vs. vague temporal lexicon (`Unclear`).
3. Curated 4-vertical colloquial intent mapping JSON (e.g., `"book online"` -> Booking/Scheduling, `"take deposits"` -> Payment Gateway).
4. Identical downstream execution of **Check 3 (Negation)**, **Check 4 (Question)**, **3-Category Vague Scanner**, **4-Vertical Domain Playbooks**, and **Top-5 Risk Ranker**.

---

### 4.2 Layer 2: Provider-Agnostic LLM Port & NVIDIA NIM Adapter

Located in `src/lib/llm/`.

#### Hexagonal Port Interface (`provider.ts`)
```typescript
export interface LlmExtractionInput {
  sanitizedText: string;
  domainHint: DomainVertical;
  delimiterToken: string; // Per-request 8-byte random hex
  timeoutMs: number;      // Default 6500ms primary
}

export interface LlmExtractionResult {
  candidate: LlmCandidateExtraction; // Validated by Zod v4
  modelId: string;
  latencyMs: number;
  repaired: boolean;
  usage?: { promptTokens: number; completionTokens: number };
}

export interface LlmExtractorPort {
  readonly providerName: string;
  extract(input: LlmExtractionInput): Promise<LlmExtractionResult>;
  healthProbe(): Promise<{ ok: boolean; modelId: string; latencyMs: number; error?: string }>;
}
```

#### NVIDIA NIM Capability-Gated Adapter (`nvidiaNimAdapter.ts`)
* **Endpoint:** `POST https://integrate.api.nvidia.com/v1/chat/completions` (OpenAI-compatible REST payload).
* **Schema Generation:** Uses native Zod v4 `z.toJSONSchema(LlmCandidateExtractionSchema, { target: "draft-2020-12" })` passed strictly via `response_format: { type: "json_schema", json_schema: { name: "brief_extraction", schema } }`. Never sends deprecated `nvext: { guided_json }` or top-level `guided_json` keys.
* **Per-Model Capability Manifest (`modelCapabilities.ts`):** Gates optional flags (`strict: true`, `reasoning_effort: "none"`, `chat_template_kwargs: { enable_thinking: false }`) per model ID so endpoints that return `HTTP 400 Unsupported parameter(s)` never receive unsupported keys.
* **Flat Schema & Reasoning-Before-Labeling:** Limits schema nesting to `<= 3` levels and places `rationale` before `status` to prevent schema-complexity degradation and improve abstention accuracy.
* **Defensive Response Parser:** Strips leaked `<think>...</think>` reasoning blocks and markdown code fences (` ```json `), handles `HTTP 200` empty `content` or model refusals explicitly, validates against Zod v4, and executes at most **1 fast single-turn repair retry** with the formatted Zod error before failing over.
* **Failover Chain:** Primary model (`6.5 s` timeout, e.g., `nvidia/nemotron-3.5-bolt-e4b` or `nvidia/nemotron-3.5-lightning-30b-a3b` locked after live Golden Corpus benchmarking) -> Secondary fallback (`meta/llama-3.3-70b-instruct`) on `404` or persistent `429` -> Typed `503 PROVIDER_UNAVAILABLE` (`fallbackAvailable: true`) triggering Stage 3 Local Offline Mode.
* **Zero Tool Agency:** `tools` and `tool_choice` are strictly omitted from all outbound requests.

---

### 4.3 Layer 3: Upgraded 6-Check Provenance Verifier & Lock Gate

Located in `src/lib/verifier/`. Runs authoritatively server-side on `T'` (for Stages 1 & 2) and shares deterministic sub-modules client-side (for Stage 3 and inline verification).

| Check # | Module | Deterministic Algorithm | Output / State Transition |
| :--- | :--- | :--- | :--- |
| **1. Span Exists** | `spanAligner.ts` | Order-preserving **Dynamic Programming alignment** (adapted from LangExtract `resolver.py`) resolving repeated mentions in document order via 3 tiers: (a) exact substring, (b) whitespace/case/smart-quote normalized, (c) bounded token Levenshtein requiring **coverage >= 0.90** (`matched_tokens >= ceil(quote_tokens * 0.90)`), **span density >= 0.85** (`matched_tokens / candidate_span_tokens`), and max 2-char punctuation delta. Also checks against stored few-shot strings. | Pass -> attach exact `[startOffset, endOffset]`. Fail -> **Quarantine** (`UNALIGNED_QUOTE` or `FEW_SHOT_BLEED`). |
| **2. Sentence Context** | `guards.ts` (`resolveSentenceContext`) | Resolves full enclosing sentence `S` and `sentenceIndex` from Layer 1 sentence boundaries. Disambiguates short repeated quotes using LLM `sentenceIndex`. Flags ultra-short quotes (`<= 2` words). | Attaches `sentenceContext`; sets `needsHumanReview: true` if short/ambiguous. |
| **3. Contrastive Negation** | `guards.ts` (`checkNegation`) | Inspects up to 4 tokens preceding `startOffset` within `S`, **halting lookback** at clause punctuation (`,`, `;`, `.`) and contrastive pivots (`but`, `just`, `instead`, `only`, `however`). Matches negation cues (`not`, `no`, `don't`, `without`, `skip`, `exclude`, `never`) or LLM `EXCLUDED` tag. | Routes strictly to **Explicit Exclusions** (`EXCLUDED`); mechanically blocked from Deliverables Checklist. |
| **4. Question Check** | `guards.ts` (`checkQuestion`) | Inspects enclosing sentence `S` for `?` or leading interrogative patterns (`can you`, `could we`, `do you`, `is it possible`, `would you`, `could you`). | Demotes `CONFIRMED` -> `UNCLEAR` (`PROPOSED_AS_QUESTION`). |
| **5. Semantic Expansion** | `expansionGuard.ts` | Extracts lemmatized content nouns/verbs from `claim.summary` vs. `sentenceContext` via `compromise`. Strips active Stage 2 placeholder tokens (`Organization_*`, `Stakeholder_*`, etc.), schema stopwords, and an auditable `benignAliases.json` map (`mobile-friendly` <-> `responsive`). Detects novel additive feature nouns absent from `S`. | If `>= 1` ungrounded feature noun detected -> **Quarantine** (`SEMANTIC_EXPANSION`) with exact `ungroundedTerms[]`. |
| **6. Human Approval** | Layer 4 UI + State | Quarantine Tray and Unclear items expose `Approve`, `Trim to Quote`, `Edit`, and `Discard`. Confirmed-Only Checklist renders strictly `CONFIRMED` (verified or human-approved) items. | Human user holds final authority on meaning. |

**Post-Verifier Deterministic Pipeline:**
1. **Claim-Level 3-Category Vagueness Demotion:** Intersects verified `[startOffset, endOffset]` spans with Layer 1 vague-term hits, demoting only affected claims (respecting Context Guard `WordingNote` downgrades).
2. **Domain Completeness Matrix & TBC Lock (`playbookEngine.ts`):** Evaluates verified claims against the active vertical's slot definitions (`src/lib/playbooks/domains.json`). Any slot lacking a verified `CONFIRMED` item locks mechanically to `value: "To be confirmed"`, `isLockedTBC: true`.
3. **Top-5 Risk-Ranked Question Engine (`questionRanker.ts`):** Scores all `MISSING` slots and `UNCLEAR` claims (`+3.0` scope, `+2.0` timeline/budget, `+1.5` dependencies, `+1.0` aesthetics, `+0.5` quote-blocker), merges overlapping categories, and returns Top 5 (configurable `3–7`) with client quotes embedded.

---

### 4.4 Layer 4: Split-Pane Workspace & Sweep-Line DOM Highlighter

Located in `src/components/`.

* **Sweep-Line Atomic Segmentation (`segmentSourceText.ts`):** Collects all unique `[start, end]` boundaries across verified claims and Layer 1 smells, sorts indices ascending, partitions `T` into contiguous non-overlapping intervals `[b_i, b_{i+1})`, computes highest-precedence visual state (`ActiveSelection > Excluded > Unclear > Confirmed > WordingNote`), and renders strictly as React text nodes inside semantic `<mark>` or `<button>` elements.
* **Zero HTML Injection:** Never invokes `dangerouslySetInnerHTML`. Markdown previews and exports sanitize output via `isomorphic-dompurify` (`v4.9.0`).
* **Ephemeral Rehydration Lifecycle:** The Stage 2 token manifest lives in a React `useRef` closure inside the workspace root; calling `resetWorkspace()` or firing `pagehide`/`beforeunload` overwrites and nulls all entries.

---

## 5. Core Zod v4 Data Contracts (`src/lib/schemas/brief.ts`)

```typescript
import { z } from "zod";

export const PrivacyModeSchema = z.enum(["quick_ai", "masked_ai", "local_offline"]);
export const DomainVerticalSchema = z.enum(["auto", "website", "webapp", "design", "content", "general"]);
export const ItemStatusSchema = z.enum(["CONFIRMED", "UNCLEAR", "EXCLUDED", "QUARANTINED"]);
export const AmbiguityCategorySchema = z.enum(["SCOPE", "TIMELINE", "ACCEPTANCE"]).nullable();
export const QuarantineReasonSchema = z.enum([
  "UNALIGNED_QUOTE",
  "FEW_SHOT_BLEED",
  "SEMANTIC_EXPANSION",
]);

export const BriefReviewRequestSchema = z.object({
  text: z.string().min(10).max(10000),
  domainHint: DomainVerticalSchema.default("auto"),
  privacyMode: z.enum(["quick_ai", "masked_ai"]).default("masked_ai"),
  maxQuestions: z.number().int().min(3).max(7).default(5),
  activeTokens: z.array(z.string().max(64)).max(100).default([]),
}).strict();

export const VerificationChecksSchema = z.object({
  spanExists: z.boolean(),
  alignmentTier: z.enum(["exact", "normalized", "fuzzy_dp", "none"]),
  alignmentScore: z.number().min(0).max(1),
  spanDensity: z.number().min(0).max(1),
  sentenceIndex: z.number().int().nonnegative().nullable(),
  shortQuoteFlag: z.boolean(),
  negationDetected: z.boolean(),
  questionDetected: z.boolean(),
  ungroundedTerms: z.array(z.string()),
  humanApproved: z.boolean(),
});

export const ExtractedItemSchema = z.object({
  id: z.string(),
  category: z.enum(["deliverable", "feature", "asset", "timeline", "budget", "constraint", "other"]),
  summary: z.string().min(1),
  status: ItemStatusSchema,
  quote: z.string(),
  startOffset: z.number().int().nonnegative().nullable(),
  endOffset: z.number().int().nonnegative().nullable(),
  sentenceContext: z.string().nullable(),
  ambiguityCategory: AmbiguityCategorySchema,
  wordingNote: z.string().nullable(),
  quarantineReason: QuarantineReasonSchema.nullable(),
  verificationChecks: VerificationChecksSchema,
});

export const BriefSlotSchema = z.object({
  slotId: z.string(),
  label: z.string(),
  value: z.string(), // Mechanically "To be confirmed" when isLockedTBC is true
  isLockedTBC: z.boolean(),
  linkedItemIds: z.array(z.string()),
  riskWeight: z.number().positive(),
});

export const ClientQuestionSchema = z.object({
  id: z.string(),
  question: z.string().min(1),
  category: z.enum(["scope", "timeline", "budget", "dependency", "acceptance", "aesthetics"]),
  riskScore: z.number().positive(),
  linkedSlotId: z.string().nullable(),
  linkedItemId: z.string().nullable(),
  sourceQuote: z.string().nullable(),
});

export const BriefReviewDocumentSchema = z.object({
  schemaVersion: z.literal("1.0"),
  mode: PrivacyModeSchema,
  accuracyBanner: z.string(),
  domainProfile: z.enum(["website", "webapp", "design", "content", "general"]),
  modelId: z.string().nullable(), // null in local_offline mode
  draftSummary: z.string(),
  extractedItems: z.array(ExtractedItemSchema),
  exclusions: z.array(ExtractedItemSchema),
  quarantinedItems: z.array(ExtractedItemSchema),
  briefSlots: z.array(BriefSlotSchema),
  clientQuestions: z.array(ClientQuestionSchema),
  injectionSignals: z.array(z.string()),
  verificationSummary: z.object({
    confirmedCount: z.number().int().nonnegative(),
    unclearCount: z.number().int().nonnegative(),
    missingLockedCount: z.number().int().nonnegative(),
    excludedCount: z.number().int().nonnegative(),
    quarantinedCount: z.number().int().nonnegative(),
    processingMs: z.number().nonnegative(),
  }),
});
```

---

## 6. Repository Directory Layout

```text
briefready/
├── README.md
├── CHANGELOG.md
├── next.config.ts                       # Strict CSP & security headers
├── docs/                                # Evergreen product docs + isolated submissions/
├── scripts/
│   ├── probeNimModels.ts                # Live non-404 & json_schema capability probe
│   └── runGoldenEval.ts                 # Unified 3-mode Golden Corpus benchmark harness
├── src/
│   ├── app/
│   │   ├── page.tsx                     # Split-pane BriefReady workspace
│   │   ├── layout.tsx                   # Accessible document shell
│   │   └── api/v1/
│   │       ├── brief-reviews/route.ts   # Thin validated POST controller
│   │       └── health/route.ts          # Live capability & mode health check
│   ├── components/
│   │   ├── WorkspaceShell.tsx           # Root state + ephemeral useRef manifest
│   │   ├── PrivacyModeSelector.tsx      # 3-Stage Privacy selector & honesty banner
│   │   ├── PreTransmissionModal.tsx     # Interactive masking & click-to-redact gate
│   │   ├── SourcePane.tsx               # Immutable left pane + sweep-line highlights
│   │   ├── BriefPane.tsx                # Inline-editable Brief, TBC Checklist, Exclusions
│   │   ├── QuarantineTray.tsx           # Approve / Trim to Quote / Edit / Discard
│   │   ├── QuestionsPanel.tsx           # Top-5 (3-7) risk-ranked questions editor
│   │   └── ExportBar.tsx                # Copy Plain Text / Email / Sanitized Markdown
│   └── lib/
│       ├── schemas/                     # brief.ts, api.ts (shared Zod v4 contracts, innermost layer)
│       ├── scanner/                     # lexicon.json, preScanner.ts, scanner.worker.ts, offlineAssembler.ts
│       ├── privacy/                     # contextMasker.ts, rehydrator.ts (UTF-16 math), injectionDetector.ts
│       ├── llm/                         # provider.ts, modelCapabilities.ts, nvidiaNimAdapter.ts, prompts.ts
│       ├── verifier/                    # baselineCheck.ts, spanAligner.ts, guards.ts (Checks 2-4), expansionGuard.ts, benignAliases.json, segmentSourceText.ts
│       ├── playbooks/                   # domains.json (4 verticals + General), playbookEngine.ts, questionRanker.ts
│       ├── export/                      # plainText.ts, emailFormatter.ts, markdownSanitizer.ts (isomorphic-dompurify)
│       └── security/                    # rateLimit.ts (signed cookie + IP window), quotaBreaker.ts
└── tests/
    ├── corpus/                          # golden-corpus.json (30-50 double-annotated requests)
    ├── unit/                            # schemas, scanner, llmAdapter, apiBriefReviews, verifier, segmentSourceText, playbooks, privacyMasker, offlineAssembler, export
    ├── security/                        # promptInjection.test.ts, xssAndRedos.test.ts, rateLimitSecurity.test.ts
    └── e2e/                             # workspaceFlow.spec.ts, offlineZeroEgress.spec.ts, accessibility.spec.ts
```
