# ADR-004: 3-Stage Privacy Mode with Type-Preserving Context Masking, UTF-16 Rehydration & Shared-Core Offline Parity

## Status
Accepted (Expands Round 1 Improvement 3 while preserving 100% of Local Offline Mode commitments)

## Date
2026-12-06

## Context
* **Problem:** Freelancers handling sensitive business or organizational inquiries face a false binary in existing tools: either send raw client names, internal codenames, and proprietary context to external cloud AI endpoints (privacy risk, especially on developer-tier endpoints lacking a published zero-day retention SLA), or disable AI completely and rely solely on rigid keyword rules (accuracy drop on colloquial phrasing).
* **Constraints:**
  1. Must **keep 100% Local Offline Mode intact** (zero network requests, `< 50 ms`) to satisfy strict NDA requirements and honor Round 1 Improvement 3.
  2. Must prevent drastic benchmark degradation across all operating modes.
  3. Must preserve exact character-offset `[start, end]` click-to-quote alignment after local rehydration in `SourcePane`.

## Options Considered

| Option | Pros | Cons | Complexity | When Valid |
| :--- | :--- | :--- | :---: | :--- |
| **1. Two-Mode Only (Raw Cloud AI + Generic `[REDACTED]` PII Scrub vs. Basic Offline Rules)** | Simpler implementation | `[REDACTED]` destroys grammar/coreference and degrades LLM recall; generic PII regex misses company names & project codenames; wide accuracy gap vs. offline | **Low** | Basic prototype with non-sensitive demo prompts |
| **2. Replace Cloud AI Completely with Local Browser ONNX / WebLLM** | Zero cloud egress | 93.7–233 MB (NER-only) to multi-GB downloads; fails on mobile/Safari; breaks instant zero-login UX | **High** | Desktop-only offline enterprise appliance |
| **3. Three-Stage Privacy Mode (Quick AI / Type-Preserving Context-Masking AI [Default] / Shared-Core Local Offline Mode)** | Delivers full AI accuracy without disclosing client identity or confidential context; preserves 0-egress NDA mode; minimizes benchmark drift across all 3 modes | Requires exact UTF-16 offset coordinate inversion math (`rehydrator.ts`) and Check 5 placeholder whitelisting | **Medium** | Real-world freelance & studio scoping across public, confidential, and NDA inquiries |

## Decision
Upgrade Improvement 3 into a transparent **3-Stage Privacy Mode Selector**:
1. **Stage 1 — Quick Verified AI (`quick_ai`):** Fast cloud extraction over TLS (optional basic contact scrub) + 6-Check Verifier.
2. **Stage 2 — Context-Masking AI (`masked_ai`, Recommended Default):** Runs Unicode NFKC normalization + checksum-guarded regex + `compromise` NER + business-suffix heuristics + interactive user click-to-redact inside the Pre-Transmission Review Gate, replacing sensitive entities with **non-inflecting, type-preserving semantic tokens** (`Organization_A`, `Stakeholder_1`, `Project_Alpha`, `Email_1`, `Phone_1`, `Url_1`, `Budget_1`, `Location_1`). Verifies quotes against `T'` on the server, then executes deterministic mathematical UTF-16 coordinate inversion $M(p', \text{isEnd})$ in ephemeral React `useRef` RAM to restore real names and exact `[start, end]` spans in `T`.
3. **Stage 3 — 100% Local Offline Mode (`local_offline`):** Executes `0` network requests in `< 50 ms` using `compromise` verb–object clause extraction + `chrono-node` + 4-vertical colloquial intent cues, sharing the **exact same** Check 3/4 guards, 3-category vagueness scanner, 4-vertical playbooks, and Top-5 risk ranker. Persistently displays `"Rule-Based Local Scan — Reduced Accuracy (0 Network Requests)"`.

## Rationale
* Published anonymization research (IEEE BigData 2025 LOPSIDED; Anonymizer SLM; `pii-roundtrip`) demonstrates that type-preserving semantic tokens dramatically outperform `[REDACTED]` on downstream LLM comprehension and round-trip restoration fidelity.
* Sharing deterministic verifier guards, playbooks, and risk ranking structurally prevents drastic benchmark divergence across Stages 1, 2, and 3.
* Preserves every single Round 1 commitment (Pre-Transmission Gate + 100% Local Offline Mode) while directly solving the confidentiality vs. accuracy dilemma.

## Trade-offs Accepted
* Stage 2 rehydration requires strict interval arithmetic and unit property testing to ensure zero highlight offset drift when multiple tokens shift string length.
* Stage 3 still exhibits slightly lower recall on highly metaphorical/indirect colloquial phrasing compared with Stages 1 and 2; mitigated through explicit honest UI labeling.

## Consequences
* **Positive:** Users protect client identities and project codenames by default while retaining full AI recall; strict NDA clients retain verifiable `0`-network-request execution; Check 5 avoids false quarantines via `activeTokens[]` whitelisting.
* **Negative:** Slightly larger Layer 1/privacy test surface (`rehydrator.ts`, `contextMasker.ts`, `offlineAssembler.ts`).
* **Mitigation:** Dedicated Vitest property tests verifying `rawText.slice(start, end) === rehydratedQuote` and Playwright offline-context zero-egress assertions.

## Revisit Trigger
Revisit if Golden Corpus benchmarking reveals `> 3%` F1 gap between `quick_ai` and `masked_ai`, or if lightweight sub-10 MB browser-native NER becomes universally available across iOS, Android, Safari, and Firefox.
