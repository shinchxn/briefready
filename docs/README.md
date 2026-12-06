# BriefReady Documentation Index & Governance

This directory is the **single source of truth** for the BriefReady product, architecture, API contracts, security controls, performance budgets, verification standards, and engineering execution plan.

All files directly under `docs/` and `docs/decisions/` describe **BriefReady as a complete, production-oriented software product**. Event-specific submission trackers live strictly inside `docs/submissions/` and are never mixed into core engineering specs.

---

## 1. Document Directory

| File | Audience | Scope & Core Contents | Primary Owner |
| :--- | :--- | :--- | :--- |
| [`../README.md`](../README.md) | All readers | Product summary, Quick Start, npm scripts, 3-Stage Privacy overview, stack, disclosures | Azim Fathima A |
| [`../CHANGELOG.md`](../CHANGELOG.md) | All readers | Chronological log of shipped milestones, improvements, and fixes | All Leads |
| [`product-spec.md`](./product-spec.md) | Product, UX, Engineers | Problem formulation, three invariants, 3-Stage Privacy Mode UX, playbooks, Quarantine Tray, WCAG 2.2 AA | Shanthan Sai M & Joel S |
| [`architecture.md`](./architecture.md) | Architects, Engineers | End-state 4-layer Neuro-Symbolic monolith, Hexagonal ports, rehydration math, DP verifier, Zod v4 data models | Tamizharasan R |
| [`api-specification.md`](./api-specification.md) | Backend, Frontend, QA | REST conventions, `POST /api/v1/brief-reviews`, `GET /api/v1/health`, rate-limit headers, error envelopes, OpenAPI 3.1 YAML | Tamizharasan R & Azim Fathima A |
| [`security-and-privacy.md`](./security-and-privacy.md) | Security, Backend, Legal | Trust boundaries, STRIDE + OWASP LLM 2025, context masking, honest NIM disclosures, CSP, 20-payload red-team spec | Azim Fathima A |
| [`performance-and-benchmarks.md`](./performance-and-benchmarks.md) | Performance, Engineers | Core Web Vitals (LCP, INP, CLS), `<50 ms` / `<4.0 s p95` budgets, ONNX size tradeoff, observability, 3-mode parity methodology | Tamizharasan R & Joel S |
| [`testing-and-quality.md`](./testing-and-quality.md) | QA, Engineers, Product | Vitest unit targets, 30–50 request Golden Corpus schema, `runGoldenEval.ts` harness, Playwright + `axe-core` gates, empirical trials | Shanthan Sai M & Azim Fathima A |
| [`dependencies.md`](./dependencies.md) | Engineers, Compliance | Pinned npm versions, MIT/Apache licenses, Zod v4 migration, NVIDIA NIM capability manifest, AI-assistance log | Tamizharasan R |
| [`implementation-plan.md`](./implementation-plan.md) | Engineering Team | Dependency graph, vertical-slice tasks (`T0`–`T15`), acceptance criteria, checkpoints, parallel lanes, Definition of Done | Tamizharasan R |
| [`decisions/001-stateless-modular-monolith.md`](./decisions/001-stateless-modular-monolith.md) | Architects, Engineers | ADR-001: Stateless Next.js Modular Monolith vs. Microservices & Server DB | Tamizharasan R |
| [`decisions/002-extract-verify-lock-pipeline.md`](./decisions/002-extract-verify-lock-pipeline.md) | Architects, Engineers | ADR-002: Neuro-Symbolic "Extract–Verify–Lock" & Upgraded 6-Check Provenance Verifier | Tamizharasan R |
| [`decisions/003-nvidia-nim-open-source-llm.md`](./decisions/003-nvidia-nim-open-source-llm.md) | Architects, Backend | ADR-003: Free Open-Source Models on NVIDIA NIM + Zod v4 Replacing Paid OpenAI | Shanthan Sai M & Tamizharasan R |
| [`decisions/004-three-stage-privacy-mode.md`](./decisions/004-three-stage-privacy-mode.md) | Security, Frontend | ADR-004: 3-Stage Privacy Mode, Type-Preserving Masking, UTF-16 Rehydration & Offline Parity | Joel S & Azim Fathima A |
| [`research/feature-and-privacy-optimization-report.md`](./research/feature-and-privacy-optimization-report.md) | Architects, Engineers | Deep research report on NVIDIA NIM, context masking, DP verifier & offline parity | Tamizharasan R & Shanthan Sai M |
| [`assets/`](./assets/) | All readers | Visual overview diagrams (Problem, Solution, Workspace Mockup, 3 Named Improvements) | All Leads |
| [`submissions/round-2.md`](./submissions/round-2.md) | Event Submission Only | Round 2 rubric mapping, Round 1 -> Round 2 plan diff, verification checks, team contributions | Azim Fathima A |
| [`submissions/round-3.md`](./submissions/round-3.md) | Event Submission Only | Round 3 finish checklist, validation/pilot tracking, final demo & post-event roadmap | Azim Fathima A |

---

## 2. Reading Paths by Role

* **New Developer Onboarding (15 minutes):**
  1. [`../README.md`](../README.md) -> 2. [`product-spec.md`](./product-spec.md) -> 3. [`architecture.md`](./architecture.md) -> 4. [`implementation-plan.md`](./implementation-plan.md)
* **Architecture & Technical Review:**
  1. [`architecture.md`](./architecture.md) -> 2. [`decisions/`](./decisions/) (`ADR-001` to `ADR-004`) -> 3. [`api-specification.md`](./api-specification.md) -> 4. [`performance-and-benchmarks.md`](./performance-and-benchmarks.md)
* **Security, Privacy & Compliance Audit:**
  1. [`security-and-privacy.md`](./security-and-privacy.md) -> 2. [`decisions/004-three-stage-privacy-mode.md`](./decisions/004-three-stage-privacy-mode.md) -> 3. [`dependencies.md`](./dependencies.md) -> 4. [`testing-and-quality.md`](./testing-and-quality.md)
* **Frontend & Accessibility Engineer:**
  1. [`product-spec.md`](./product-spec.md) (Sections 4–7) -> 2. [`architecture.md`](./architecture.md) (Layers 1 & 4, Rehydration Math, Sweep-Line DOM) -> 3. [`api-specification.md`](./api-specification.md)

---

## 3. Status Tag Convention

Because core documentation describes the complete end-state product, individual modules and features carry an explicit inline status tag so readers never confuse design targets with deployed functionality:

* **`[Active]`** — Implemented, unit/E2E tested, and deployed on the live URL.
* **`[In Progress]`** — Active development on a feature branch; not yet merged to `main`.
* **`[Planned]`** — Specified and scheduled in [`implementation-plan.md`](./implementation-plan.md); not yet built.
* **`[Stretch]`** — Explicitly deferred until all core MVP and three named improvement quality gates pass.

---

## 4. Living Documentation Maintenance Rules

1. **Same-PR Updates:** A PR that ships or modifies a module must flip its status tag and update affected schemas, endpoints, thresholds, or test counts in the same commit/PR.
2. **Three-Touch Upgrade Rule:** Whenever a feature upgrade or threshold calibration lands:
   * Update the specification in `docs/product-spec.md`, `docs/architecture.md`, or `docs/security-and-privacy.md`.
   * Add a concise bullet to `CHANGELOG.md`.
   * Add a new numbered ADR (`docs/decisions/00X-*.md`) if the change alters a trust boundary, external provider, data contract, or major library. Never delete old ADRs—mark superseded ADRs with `Superseded by ADR-00X`.
3. **Strict Evidence Integrity:** Keep **Design Targets** clearly separated from **Measured Results**. Never enter projected latency, recall, or pass rates into a "Measured" column without a saved run artifact from Vitest, Playwright, or `scripts/runGoldenEval.ts`.
4. **Zero Hackathon Leakage:** Never introduce competition deadlines, judging rubrics, or round numbers into `docs/product-spec.md`, `docs/architecture.md`, `docs/api-specification.md`, `docs/security-and-privacy.md`, `docs/performance-and-benchmarks.md`, or `docs/testing-and-quality.md`. Keep all event-specific tracking strictly inside `docs/submissions/`.
