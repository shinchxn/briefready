# Changelog

All notable changes to **BriefReady** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Planned — Round 3 (Empirical Validation, Deeper Playbooks & Opt-In Local SLM)
* Paired A/B benchmark (`n ≥ 18` freelancers) comparing BriefReady against raw general-purpose AI chat workflows on seeded messy client requests, plus Golden Evaluation Corpus regression (`tests/corpus/golden-corpus.json`) and Playwright / `@axe-core/playwright` WCAG 2.2 AA CI.
* Expanded 4-vertical domain playbooks and multi-turn client-reply re-import to auto-resolve `To be confirmed` decisions.
* Opt-in fine-tuned lightweight local SLM (`Qwen3.5-0.8B` via Adaption Labs on verifier-filtered pairs, quantized to 4-bit WebGPU/GGUF) alongside the current rule-based Local Offline Mode, plus printable PDF export.

---

## [0.1.0] - 2026-12-08

### Added (Round 2 MVP — Team Kernel Prime)
* **Zero-Login 9-Screen Split-Pane Workspace (`src/app/page.tsx`, `src/components/`):** Single-paste intake (`10–10,000` chars), 3 realistic samples, optional browser draft saving (OFF by default), live processing progress, interactive `Brief` / `Questions` / `Exclusions` / `Not in scope` tabs, click-to-quote `Original client message` rail, and `44×44px` WCAG 2.2 AA touch targets with `320px` mobile reflow.
* **3-Mode "Extract–Verify–Lock" Pipeline:**
  * **Quick AI (`quick_ai`):** Stateless HTTPS extraction via NVIDIA NIM (`nvidia/nemotron-3.5-bolt-e4b` with failover to `nvidia/nemotron-3.5-lightning-30b-a3b` / `meta/llama-3.3-70b-instruct`) + 6-Check Provenance Verifier.
  * **Privacy Mask (`masked_ai`, Default):** Pre-Transmission Gate (`02 Privacy review`) masking emails, US/international phones, honorific names, multi-currency budgets, and custom phrases locally, with drift-tolerant RAM-only rehydration and post-rehydration span re-alignment.
  * **100% Local Offline (`offline`):** Deterministic rule-based engine (`src/lib/rules/textRules.ts`, `compromise`, `chrono-node`) with ConText negation/possession-guard scope, `0` network requests, and persistent reduced-accuracy disclosure banner.
* **Deterministic 6-Check Provenance Verifier & 1:1 Question Sync (`verifyBrief.ts`, `questionRanker.ts`, `questions.ts`):** 3-tier quote span alignment, enclosing sentence resolution, ConText clause-scoped negation & possession guard, tentative-question / conditional demotion, `compromise` semantic-expansion quarantine (`Not in scope`), `To be confirmed` slot locking, and 1:1 `resolvesDecisionId` sync across `BriefTab`, `Questions`, and `ExportDrawer` (`Markdown`, `Plain text`, `Client email`, sanitized via `isomorphic-dompurify`).
* **Security & Verification:** Randomized XML prompt-injection delimiters, `<think>`/fence stripping + 1× Zod repair retry, HMAC-signed `HttpOnly` rate-limit cookies (`Path=/api`), daily quota circuit breaker, strict CSP headers, `vitest` unit suite, and `27` OWASP LLM01 / XSS / ReDoS / rate-limit security tests.

---

## [0.0.1-docs] - 2026-12-06

### Added
* Established evergreen product documentation suite under `docs/` (`product-spec.md`, `architecture.md`, `api-specification.md`, `security-and-privacy.md`, `performance-and-benchmarks.md`, `testing-and-quality.md`, `dependencies.md`, `implementation-plan.md`).
* Authored Architecture Decision Records `ADR-001` through `ADR-004` capturing modular monolith selection, Extract–Verify–Lock pipeline, migration to free open-source models on NVIDIA NIM with Zod v4, and 3-Stage Privacy Mode with reversible context masking.
* Isolated event-specific submission checklists into `docs/submissions/round-2.md` and `docs/submissions/round-3.md` to keep core engineering documentation clean and reusable.
