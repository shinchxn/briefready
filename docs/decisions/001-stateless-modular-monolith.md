# ADR-001: Stateless Next.js Modular Monolith with Hexagonal LLM Port

## Status
Accepted

## Date
2026-12-06

## Context
* **Problem:** BriefReady transforms one pasted client message into a verified, editable project brief in under 3 minutes with zero login wall and zero third-party SaaS integrations.
* **Constraints:** Small 4-person engineering team (Kernel Prime); zero server-side persistence requirement; shared deterministic TypeScript logic (`schemas/`, `scanner/`, `verifier/`, `playbooks/`, `questionRanker/`) must execute identically across browser (Stage 3 Local Offline Mode), stateless API (Stages 1 & 2), and Vitest unit tests; zero ops overhead on Vercel.

## Options Considered

| Option | Pros | Cons | Complexity | When Valid |
| :--- | :--- | :--- | :---: | :--- |
| **1. Stateless Next.js App Router Modular Monolith + Single Hexagonal Port** | Single TypeScript codebase; zero schema drift between client and server; zero DB/auth surface; instant Vercel deploys; Clean inward dependency rule for `src/lib/` | Server-side rate limiting must be stateless (signed cookies + warm IP window) rather than Redis-backed | **Low** | Team <= 10, synchronous request flow, zero multi-service scaling need |
| **2. Distributed Microservices (React Frontend + Python FastAPI NLP Service + Node Gateway + DB)** | Independent Python NLP ecosystem (spaCy, LangExtract native) | Separate deploys, CORS, duplicate Pydantic/Zod schemas, cold-start network hops, breaks 100% browser Offline Mode, premature splitting for 4 devs | **High** | Team > 10 with proven independent scaling and multi-tenant storage |
| **3. Pure Browser SPA Calling LLM Directly** | Zero backend server needed | Exposes `NVIDIA_NIM_API_KEY` publicly in browser network traffic; impossible to enforce rate limits or daily quota circuit breakers | **Low (Insecure)** | Only when users supply their own BYOK API keys |

## Decision
Adopt a **Stateless Next.js (App Router) + TypeScript Modular Monolith** deployed on Vercel with **zero server-side database** and **zero user accounts**. Enforce Clean Architecture inward dependency rules for `src/lib/` and apply a **Hexagonal Port/Adapter** boundary (`src/lib/llm/provider.ts`) strictly around external LLM inference.

## Rationale
1. **Eliminates Schema and Logic Duplication:** Sharing Zod v4 contracts and deterministic verification modules across client and server guarantees identical behavior across Stages 1, 2, and 3.
2. **Honors Simplicity-First Pattern Selection:** Per architectural pattern selection criteria, microservices are warranted only when clear domain boundaries, >10 engineers, and independent scaling needs all exist simultaneously—none apply to BriefReady.
3. **Eliminates Credential & Breach Surface:** Zero server-side storage removes authentication, multi-tenant IDOR, and stored-PII breach risks completely.
4. **Resilience Without Distributed Overhead:** External-call resilience patterns (6.5 s timeout, jittered retry, primary->fallback model cascade, daily quota circuit breaker) are enforced cleanly inside `nvidiaNimAdapter.ts`.

## Trade-offs Accepted
* No built-in cross-device cloud history or team collaboration (optional opt-in `localStorage` draft saving covers single-device convenience without server storage).
* Serverless isolates do not share in-memory rate-limit counters; mitigated via HMAC-SHA256 signed stateless cookies plus warm-instance IP sliding windows.

## Consequences
* **Positive:** Sub-second local dev feedback, shared TypeScript types, zero infrastructure maintenance, clean isolation of external AI providers.
* **Negative:** Browser NLP must run in pure JavaScript (`compromise` + `chrono-node`) rather than Python `spaCy`.
* **Mitigation:** Deterministic clause extraction and DP alignment implemented cleanly in pure TypeScript with `>= 85%` Vitest coverage.

## Revisit Trigger
Revisit only if BriefReady evolves into a commercial multi-user agency product requiring cross-device brief history, client-facing approval links, or asynchronous background batch processing.
