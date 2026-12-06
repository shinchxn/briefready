# BriefReady

**Turn one pasted client message into an editable, provenance-verified project brief that separates what the client actually said from what you would have to guess.**

BriefReady is a standalone, zero-login web application built for freelancers and small delivery teams (1–10 people). Paste a single messy email, WhatsApp, or Slack project request and receive an inline-editable draft brief, a confirmed-only deliverables checklist with missing decisions locked to `To be confirmed`, an explicit exclusions list, a Quarantine Tray for unverified AI suggestions, and a prioritized Top-5 list of polite, copy-ready client clarification questions—with zero server-side databases, zero user accounts, and zero third-party SaaS integrations.

---

## Why BriefReady Exists

Informal project requests (for example, *"Build a modern website quickly. Can you also add a dashboard? We'll use our existing logo, no blog needed."*) hide subjective adjectives, tentative questions, and omitted commercial decisions (page counts, content ownership, hard deadlines, revision limits, hosting, and definition of done).

* **Long intake forms** push friction onto prospective clients and suffer high abandonment.
* **General AI chatbots and SOW generators** optimize for fluent completion—silently inventing unrequested scope and presenting assumptions alongside confirmed client statements.
* **Enterprise requirements analyzers** require formal "shall" specifications and enterprise contracts.

BriefReady treats the pasted client request as **evidence to audit**, not a creative-writing prompt. It uses a 4-layer **Neuro-Symbolic "Extract–Verify–Lock"** architecture that pairs schema-constrained open-source LLM extraction with a deterministic **6-Check Provenance Verifier** and a **3-Stage Privacy Mode**.

---

## Core Capabilities

| Capability | Summary | Status |
| :--- | :--- | :--- |
| **Zero-Login Split-Pane Workspace** | Immutable original request on the left; inline-editable Brief, Checklist, Exclusions, Quarantine Tray, and Client Questions on the right. | `[Planned -> Core MVP]` |
| **Tri-State Epistemic Separation** | Strictly classifies items as **Confirmed**, **Unclear**, **Missing** (locked to `To be confirmed`), or **Explicit Exclusions**. | `[Planned -> Core MVP]` |
| **6-Check Provenance Verifier** | Five deterministic TypeScript checks (DP Span Alignment, Sentence Context, Contrastive Negation, Question Check, Placeholder-Aware Semantic Expansion) plus Human Approval. | `[Planned -> Imp. 1]` |
| **4-Vertical Playbooks & Top-5 Ranker** | Domain completeness matrices for **Website**, **Web/Mobile App**, **Design/Branding**, and **Content/Copywriting** (plus General fallback), with risk-weighted Top-5 questions (configurable 3–7). | `[Planned -> Imp. 2]` |
| **3-Stage Privacy Mode** | **Stage 1:** Quick Verified AI; **Stage 2 (Default):** Type-Preserving Context-Masking AI (`Organization_A`, `Stakeholder_1`, `Project_Alpha`) with in-memory UTF-16 offset rehydration; **Stage 3:** 100% Local Offline Mode (`0` network requests, `<50 ms`). | `[Planned -> Imp. 3]` |
| **Sanitized Copy & Export Suite** | One-click copy as Plain Text, Email, or `isomorphic-dompurify`-sanitized Markdown (PDF export is a post-core stretch item). | `[Planned -> Core MVP]` |

---

## Three-Stage Privacy Mode at a Glance

| Mode | What Leaves the Browser? | Engine | Best For |
| :--- | :--- | :--- | :--- |
| **Stage 1: Quick Verified AI** | Full pasted text (or optional contact scrub) over TLS | Free Open-Source Model on NVIDIA NIM + 6-Check Verifier | Non-sensitive inquiries, sample requests, quick demos |
| **Stage 2: Context-Masking AI (Recommended Default)** | Type-preserving anonymized text only (`Organization_A`, `Stakeholder_1`, `Project_Alpha`) after user review in the Pre-Transmission Gate | Browser Context Masker -> NVIDIA NIM -> 6-Check Verifier -> Ephemeral RAM Rehydration | Real business inquiries needing full AI recall without disclosing identities or proprietary context |
| **Stage 3: 100% Local Offline Mode** | **Nothing (`0` network requests)** | Pure in-browser `compromise` + `chrono-node` + clause/regex extractor + shared playbooks (`<50 ms`) | Strict NDA inquiries, offline environments, or automatic API/rate-limit fallback |

> **Honest Privacy & Licensing Notice:** BriefReady stores zero user accounts, maintains zero server-side databases, and logs zero raw request text. Stages 1 and 2 transmit outbound text to free developer-tier endpoints on NVIDIA NIM (`build.nvidia.com`), which are licensed for prototyping, research, development, and testing and do not publish a zero-day prompt-retention SLA in reviewed public privacy documentation. Never claim "zero retention" for cloud requests; use **Stage 3 (100% Local Offline Mode)** for NDA-restricted content.

---

## Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework & Language** | Next.js (App Router) + React + TypeScript | Stateless modular monolith; shares Zod v4 schemas and deterministic verifier modules identically across client and server |
| **Styling & Accessibility** | Tailwind CSS + Radix UI / shadcn | WCAG 2.2 AA accessible primitives, keyboard navigation, and 320 CSS px reflow |
| **Schema & JSON Schema** | Zod v4 (`z.toJSONSchema()`) | Strict runtime validation and native Draft 2020-12 JSON Schema generation (replaces deprecated `zod-to-json-schema`) |
| **Browser NLP & Parsing** | `compromise` (v14.17.0) + `chrono-node` | MIT-licensed browser tokenization, POS/NER, date parsing, and offline clause extraction (`<50 ms`) |
| **Cloud LLM Backend** | Free Open-Source Models via NVIDIA NIM (`https://integrate.api.nvidia.com/v1`) behind `LlmExtractorPort` | Zero-cost open-source inference via OpenAI-compatible `response_format: { type: "json_schema" }` with capability gating and model failover |
| **XSS Sanitization** | `isomorphic-dompurify` (v4.9.0) | Unified HTML/Markdown sanitization across client previews and export pipelines |
| **Testing & QA** | Vitest, Playwright, `@axe-core/playwright` | Deterministic unit testing, E2E + offline zero-network verification, and automated WCAG 2.2 AA checks |
| **Deployment** | Vercel (Stateless Serverless) | Zero-ops HTTPS deployment with strict CSP headers and stateless HMAC-signed cookie rate limiting |

---

## Quick Start

### Prerequisites
* Node.js `>= 20.11` LTS and `npm >= 10`
* A free NVIDIA Developer Program API key (`nvapi-...`) from `https://build.nvidia.com` (required for Stages 1 & 2; **not required** for Stage 3 Local Offline Mode)

### Local Setup
```bash
# 1. Clone the repository
git clone <REPOSITORY_URL>
cd briefready

# 2. Install exact locked dependencies
npm ci

# 3. Configure environment variables
cp .env.example .env.local
```

Populate `.env.local` (never commit secrets):
```bash
# NVIDIA NIM OpenAI-compatible endpoint
NVIDIA_NIM_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_NIM_API_KEY=nvapi-your-key-here

# Pinned primary and fallback model IDs (verified via live probe before pinning)
NVIDIA_NIM_PRIMARY_MODEL=nvidia/nemotron-3.5-bolt-e4b
NVIDIA_NIM_FALLBACK_MODEL=meta/llama-3.3-70b-instruct

# Stateless signed rate-limit cookie secret (32+ random bytes hex)
RATE_LIMIT_HMAC_SECRET=replace-with-64-char-hex-secret

# Rate limits & circuit breaker
RATE_LIMIT_SESSION_PER_HOUR=10
RATE_LIMIT_IP_PER_HOUR=30
DAILY_CLOUD_CALL_CAP=500
```

```bash
# 4. Run the local development server
npm run dev
```

Open `http://localhost:3000`.

---

## Available Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js local development server |
| `npm run build` | Production build and TypeScript type check |
| `npm run lint` | Run ESLint and formatting checks |
| `npm test` | Run Vitest unit and adversarial security test suites |
| `npm run test:coverage` | Run Vitest with coverage thresholds (`>= 85%` on `verifier/` and `scanner/`) |
| `npm run test:e2e` | Run Playwright end-to-end, offline zero-egress, and `axe-core` accessibility tests |
| `npm run eval:golden` | Run the 3-mode Golden Evaluation Corpus benchmark (`quick_ai`, `masked_ai`, `local_offline`) |
| `npm run probe:nim` | Verify live non-404 chat-completion access and JSON schema support on configured NIM models |

---

## Documentation Map

Core engineering documentation lives in [`docs/`](./docs/README.md) and describes BriefReady as a complete, living software product:

* **[Documentation Index & Governance](./docs/README.md)** — Reading paths by role and living-doc update rules
* **[Product Specification](./docs/product-spec.md)** — Invariants, tri-state rules, 3-Stage Privacy Mode, playbooks, and UX contracts
* **[System Architecture](./docs/architecture.md)** — 4-layer Neuro-Symbolic design, Hexagonal ports, rehydration math, and verifier algorithms
* **[REST API Specification](./docs/api-specification.md)** — Endpoint contracts, rate limiting, error envelopes, and OpenAPI 3.1.0 YAML
* **[Security & Privacy Architecture](./docs/security-and-privacy.md)** — Threat model (STRIDE + OWASP LLM 2025), Privacy Gate, CSP, and disclosures
* **[Performance & Benchmarking](./docs/performance-and-benchmarks.md)** — Core Web Vitals (LCP/INP/CLS), latency budgets, and 3-mode parity methodology
* **[Testing & Quality Assurance](./docs/testing-and-quality.md)** — Unit, Golden Corpus, adversarial red-team, E2E, and empirical validation protocols
* **[Dependencies, Models & Licenses](./docs/dependencies.md)** — Pinned npm packages, NIM model capability manifest, and AI-assistance log
* **[Implementation Plan & Task Breakdown](./docs/implementation-plan.md)** — Ordered vertical-slice tasks, checkpoints, and Definition of Done
* **[Architecture Decision Records](./docs/decisions/)** — `ADR-001` through `ADR-004` capturing key design trade-offs
* **[Changelog](./CHANGELOG.md)** — Chronological record of shipped milestones and improvements

---

## Contributing & Living Documentation Rules

1. **Same-PR Doc Updates:** Every feature or bug-fix PR that modifies behavior, schemas, security controls, or benchmarks must update the relevant file(s) in `docs/` before merge.
2. **Record Architectural Trade-offs:** Any change to trust boundaries, verification thresholds, model providers, or privacy guarantees requires a new sequentially numbered ADR in `docs/decisions/`.
3. **Evidence Over Projection:** Never report target metrics as measured results. Update benchmark tables strictly from executed `vitest`, `playwright`, and `runGoldenEval.ts` runs.

---

## License & Disclosures

* **Application License:** MIT (see `LICENSE` once initialized).
* **Third-Party Packages & Services:** All npm dependencies, licenses, and external API terms are tracked in [`docs/dependencies.md`](./docs/dependencies.md).
* **AI-Assistance Disclosure:** AI assistants were used for research synthesis, documentation structuring, and code-assistance workflows under human engineering review. All architectural, verification, privacy, and security design decisions are authored and verified by the BriefReady engineering team (Tamizharasan R, Shanthan Sai M, Joel S, Azim Fathima A).
