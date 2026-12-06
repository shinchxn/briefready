# Changelog

All notable changes to **BriefReady** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Planned — v0.3.0 (Empirical Validation & Production Hardening)
* Paired A/B benchmark (`n = 18–24` freelancers) comparing BriefReady against raw general-purpose AI chat workflows on seeded messy client requests.
* Full 3-mode Golden Evaluation Corpus (`30–50` double-annotated anonymized requests) benchmark publication (`quick_ai` vs. `masked_ai` vs. `local_offline`).
* Optional stretch PDF export (`react-pdf` / print stylesheet) after core workflow freeze.
* Optional stretch 2–4 week live-lead freelancer pilot and privacy-safe aggregate operational counters.

### Planned — v0.2.0 (Three Named Improvements & 3-Stage Privacy Mode)
* **Improvement 1:** Full **6-Check Provenance Verifier** (LangExtract-style order-preserving DP span alignment, ≥0.90 coverage + ≥0.85 span-density gate, sentence-context resolution, contrastive-pivot negation window, question check, placeholder-aware Check 5 semantic expansion check, and Check 6 human approval), interactive **Quarantine Tray** (`Approve`, `Trim to Quote`, `Edit`, `Discard`), and bidirectional sweep-line **Click-to-Quote** highlighting.
* **Improvement 2:** **4-Vertical Domain Completeness Playbooks** (`Website`, `Web/Mobile App`, `Design/Branding`, `Content/Copywriting`, plus `General` fallback) and weighted (`+3.0 / +2.0 / +1.5 / +1.0` + `+0.5` quote-blocker tie-breaker) **Top-5 Risk-Ranked Question Engine** (configurable `3–7`).
* **Improvement 3:** **3-Stage Privacy Mode Selector** combining **Stage 1** (Quick Verified AI), **Stage 2** (Type-Preserving Context-Masking AI with Unicode NFKC normalization, `Organization_A`/`Stakeholder_1`/`Project_Alpha` tokens, manual click-to-redact Pre-Transmission Gate, and deterministic UTF-16 offset rehydration in ephemeral RAM), and **Stage 3** (**100% Local Offline Mode** with clause-level `compromise` + `chrono-node` extraction, `0` network requests, `<50 ms` execution, and shared playbooks/ranker).

### Planned — v0.1.0 (Core MVP Baseline)
* Zero-login single-paste Next.js App Router + TypeScript split-pane workspace with 3 realistic sample client requests.
* Stateless `POST /api/v1/brief-reviews` and `GET /api/v1/health` endpoints validated with **Zod v4** (`z.toJSONSchema()`).
* Capability-gated **NVIDIA NIM** free open-source LLM adapter (`response_format: { type: "json_schema" }`), randomized XML untrusted-data delimiters, zero model tool calling, and single-turn Zod repair retry.
* Baseline Check 1 verbatim span matcher, 3-category claim-level vague-term scanner, and deterministic `To be confirmed` slot locking.
* Stateless HMAC-signed `HttpOnly` session cookie rate limiting, best-effort IP sliding window, daily cloud call circuit breaker, `isomorphic-dompurify` Markdown sanitization, and strict CSP headers.
* Inline-editable Brief, Confirmed-Only Deliverables Checklist, Explicit Exclusions, basic prioritized Client Questions, and one-click copy (`Plain Text`, `Email`, `Markdown`).

---

## [0.0.1-docs] - 2026-12-06

### Added
* Established evergreen product documentation suite under `docs/` (`product-spec.md`, `architecture.md`, `api-specification.md`, `security-and-privacy.md`, `performance-and-benchmarks.md`, `testing-and-quality.md`, `dependencies.md`, `implementation-plan.md`).
* Authored Architecture Decision Records `ADR-001` through `ADR-004` capturing modular monolith selection, Extract–Verify–Lock pipeline, migration to free open-source models on NVIDIA NIM with Zod v4, and 3-Stage Privacy Mode with reversible context masking.
* Isolated event-specific submission checklists into `docs/submissions/round-2.md` and `docs/submissions/round-3.md` to keep core engineering documentation clean and reusable.
