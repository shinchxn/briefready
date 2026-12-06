# ADR-002: Neuro-Symbolic "Extract–Verify–Lock" Pipeline & Upgraded 6-Check Provenance Verifier

## Status
Accepted

## Date
2026-12-06

## Context
* **Problem:** General-purpose LLMs exhibit epistemic compliance bias—they smoothly invent unstated project deliverables, ignore subtle negations (*"no blog needed"*), treat exploratory client questions (*"Can you also add a dashboard?"*) as firm commitments, and expand simple requests (*"dashboard"*) into unrequested features (*"analytics and reporting"*).
* **Constraints:** Must achieve **0% unverified AI claims** entering the Confirmed Deliverables Checklist, prove every Confirmed/Unclear claim against exact `[start, end]` character offsets in the client's message, and keep the human user as the final authority on meaning.

## Options Considered

| Option | Pros | Cons | Complexity | When Valid |
| :--- | :--- | :--- | :---: | :--- |
| **1. Prompt-Only LLM Guardrails (Self-Reported Confidence/Quotes)** | Fast to write; zero post-processing code | LLMs hallucinate verbatim quotes and ignore prompt instructions under indirect injection (50%–84% single-layer bypass rates) | **Low** | Casual brainstorming where silent inventions carry zero commercial cost |
| **2. Pure Deterministic Rule Engine (No LLM)** | 100% predictable, $0 API cost, 0 network calls | Weak semantic recall on indirect colloquial business language (*"pay a deposit so clients stop flaking"*) | **Medium** | Strict NDA offline contexts (retained as Stage 3 Local Offline Mode) |
| **3. Neuro-Symbolic "Extract–Verify–Lock" + 6-Check Provenance Verifier** | Combines LLM colloquial recall with deterministic TypeScript grounding, negation/question/expansion checks, Quarantine Tray, and mechanical `To be confirmed` locking | Moderate engineering complexity in DP span alignment and Check 5 noun-diff tuning | **Medium** | High-stakes scoping where every confirmed claim requires verifiable source provenance |

## Decision
Implement a **Neuro-Symbolic "Extract–Verify–Lock"** architecture that treats all LLM JSON output as an **untrusted candidate proposal** validated by a deterministic **6-Check Provenance Verifier** (5 automated TypeScript checks + Check 6 explicit human approval):
1. **Check 1 (Order-Preserving DP Span Alignment + Density Gate):** Adapted from Google LangExtract `resolver.py` (`exact` -> `normalized` -> bounded token Levenshtein requiring `>= 0.90` coverage and `>= 0.85` span density), plus `FEW_SHOT_BLEED` detection.
2. **Check 2 (Sentence Context):** Resolves enclosing sentence `S` and flags quotes `<= 2` words for human glance.
3. **Check 3 (Contrastive Negation Window):** 4-token pre-span lookback stopping cleanly at clause punctuation and contrastive pivots (`but`, `just`, `instead`, `only`, `however`) routing negations strictly to `Explicit Exclusions`.
4. **Check 4 (Question Check):** Demotes `?` and leading interrogative sentences to `UNCLEAR` (`PROPOSED_AS_QUESTION`).
5. **Check 5 (Placeholder-Aware Semantic Expansion):** Lemmatizes content nouns/verbs via `compromise`, whitelists Stage 2 semantic tokens (`Organization_*`, `Stakeholder_*`, etc.) and auditable `benignAliases.json`, and quarantines ungrounded additive features (`SEMANTIC_EXPANSION`) with `ungroundedTerms[]` highlighted.
6. **Check 6 (Human Approval):** Quarantine Tray exposes `Approve`, `Trim to Quote`, `Edit`, and `Discard`.

## Rationale
* Framing Layer 3 strictly as a **Provenance Verifier** (never a "truth verifier") is technically accurate and builds user trust.
* Order-preserving DP alignment prevents repeated phrases (e.g., *"no admin dashboard, add a client dashboard?"*) from binding both claims to the first occurrence.
* Contrastive pivot boundaries prevent *"No blog, just a 5-page site"* from accidentally excluding the positive deliverable.

## Trade-offs Accepted
* Check 5 may occasionally quarantine valid paraphrases when a client uses slang not present in `benignAliases.json`.
* Accepted because false quarantines are safely recoverable in one click (**Approve** or **Trim to Quote**), whereas silent scope inventions cause unbilled rework.

## Consequences
* **Positive:** Mechanically enforces the Zero-Invention Invariant (`0%` unquoted AI claims in Confirmed deliverables); defeats indirect prompt-injection scope forgery deterministically.
* **Negative:** Requires maintaining curated `lexicon.json` and `benignAliases.json` and achieving `>= 85%` Vitest coverage across `src/lib/verifier/`.
* **Mitigation:** Automated canonical regression suite and 30–50 request Golden Corpus evaluation catch threshold drift early.

## Revisit Trigger
Revisit Check 1 density thresholds (`0.90` / `0.85`) or `benignAliases.json` if Golden Corpus evaluation shows a false-quarantine rate exceeding 10% on valid paraphrased deliverables.
