# BriefReady — Product Specification

**Document Status:** Living Specification (`v1.0` Target Design)
**Product Tagline:** Turn one pasted client request into an editable, provenance-verified project brief that separates what the client actually said from what you would have to guess.

---

## 1. Problem Definition & Evidence Base

### 1.1 Operational Context
Independent freelancers (web developers, UI/UX designers, no-code builders, brand designers, copywriters, technical consultants) and small delivery studios (2–10 people) routinely initiate fixed-price or milestone engagements from short, informal messages sent over email, WhatsApp, Slack, or marketplace chat.

A representative real-world request reads:
> *"Build a modern website quickly. Can you also add a dashboard? We'll use our existing logo, no blog needed."*

This 18-word message contains:
* **Explicit facts** (`website`, `existing logo`)
* **Subjective qualifiers** (`modern`, `quickly`)
* **Tentative proposals phrased as questions** (`Can you also add a dashboard?`)
* **Explicit exclusions** (`no blog needed`)
* **Material omissions** (page count/sitemap, copy/image ownership, hard deadline, revision cap, hosting/handover, definition of done)

When a practitioner quotes a price or starts building without surfacing those gaps, both sides hold mismatched mental models—resulting in unpaid scope creep, endless revisions, missed deadlines, and commercial disputes.

### 1.2 Symptoms vs. Root Causes

| Analytical Layer | Manifestation in Freelance & Small-Team Delivery | Supporting Evidence |
| :--- | :--- | :--- |
| **Symptoms** | Unpaid extra features, endless revisions, missed deadlines, eroded effective hourly rates, client disputes, late payments. | Boehm & Basili (2001): avoidable rework consumes 40%–50% of software effort; late requirements fixes cost 5x–100x more than early clarification. Ignition (2025 vendor report): 57% of U.S. agencies report losing $1,000–$5,000/month to unbilled out-of-scope work. |
| **Actual Problem** | Builders quote fixed prices or begin execution without a mutually verified baseline separating confirmed facts, subjective wording, and unsettled decisions. | NaPiRE global survey (Méndez Fernández et al., 2017; 228 organizations across 10 countries): incomplete/hidden requirements (48%), team–customer communication flaws (41%), and underspecified requirements (33%) rank as top project failure drivers. |
| **Root Causes** | 1. **Linguistic asymmetry & subconscious disambiguation:** Clients speak in business qualifiers; builders silently fill technical defaults.<br>2. **Pre-sales friction asymmetry:** Long intake forms trigger buyer drop-off.<br>3. **LLM epistemic compliance bias:** Generative AI optimizes for plausible completion rather than abstention. | Berry, Kamsties & Krieger (2003) ambiguity taxonomy; PMI Pulse of the Profession (2018): 52% of projects experience scope creep; Zuko Analytics (2022–2025 secondary summary): 65.4% web form view-to-abandonment; Zhang et al. (ACL 2024, CLAMBER) & Su & Cardie (May 2026 preprint, Cornell University; 10 models on 1,000 ambiguous queries): LLMs recognize ambiguity yet rarely ask clarifying questions instead of answering directly. |
| **Contributing Factors** | Informal async channels; small project budgets unable to fund $3k–$40k formal discovery sprints; soloists wearing sales, BA, and delivery hats; fear of losing leads by asking too many questions upfront. | Jobbers.io (2026 self-reported survey, ~5,000 users): 38.2% of freelancer weeks spent on non-billable tasks; Mercury Development (2026): commercial software discovery sprints priced at $3,000–$40,000. |

> **Evidence Integrity Note:** The published sources above support the underlying problem. Primary validation studies (freelancer interviews, 30–50 request Golden Corpus, paired A/B trial vs. ChatGPT, and live-lead pilot) are defined in [`testing-and-quality.md`](./testing-and-quality.md) and are explicitly tracked as planned until executed.

---

## 2. Target Users, Needs & Scope Boundaries

### 2.1 Primary Users
* **Solo Freelancers:** Web developers, UI/UX designers, brand/graphic designers, no-code builders, copywriters, and independent technical consultants.
* **Micro-Agencies / Studios (2–10 people):** Account leads and technical founders who triage incoming leads asynchronously without a dedicated business analyst.

### 2.2 Secondary Stakeholders
* **Time-Constrained SMB Clients:** Non-technical buyers who resist multi-page intake questionnaires but will answer 3–5 concrete, polite questions via email or chat.

### 2.3 Core User Needs
1. **Zero Friction:** No account wall, no onboarding wizard, no OAuth permissions—paste a message and produce a usable brief in under 3 minutes.
2. **Defensible Evidence:** Side-by-side traceability to the client's exact words so the freelancer can clarify scope diplomatically without sounding confrontational.
3. **Full Human Control:** Inline editing of every generated line, explicit promotion/demotion controls, and one-click copy into WhatsApp, Slack, or email.
4. **Real-World Confidentiality:** Visibility and control over confidential client details before transmission, plus a zero-network local option for strict NDAs.

### 2.4 Explicit Non-Goals (Scope Boundaries)
BriefReady is **not**:
* A CRM, client portal, or multi-user collaborative workspace.
* A contract generator, legal e-signature platform, or invoicing/time-tracking suite.
* An integrated inbox plugin (no Gmail, Slack, WhatsApp, Notion, or Jira integrations).
* A persistent cloud document repository (no user accounts or server-side databases).

---

## 3. Three Formal Product Invariants

Every engineering decision in BriefReady must uphold three non-negotiable epistemic invariants:

### Invariant 1 — Tri-State Epistemic Separation (Plus Explicit Exclusions)
Every extracted or expected project element is classified strictly into one of four mutually exclusive buckets:
* **Confirmed (`CONFIRMED`):** Explicitly stated in the client's request, unambiguous, non-negated, non-interrogative, and aligned to a verified verbatim span `[start, end]`.
* **Unclear (`UNCLEAR`):** Explicitly stated in the client's request, aligned to `[start, end]`, but containing Scope, Timeline, or Acceptance ambiguity, or phrased as a question rather than a commitment.
* **Missing (`MISSING`):** A material domain decision expected by the active project playbook that is absent from the client's message.
* **Explicit Exclusions (`EXCLUDED`):** Items the client expressly rejected (e.g., *"no blog needed"*, *"skip SEO"*), segregated permanently out of the Deliverables Checklist.

### Invariant 2 — Programmatic Provenance Grounding (Zero-Invention Invariant)
No unverified model inference or silent scope expansion may enter `CONFIRMED` or the Confirmed-Only Deliverables Checklist. Every `CONFIRMED` and `UNCLEAR` claim must trace deterministically to a verified verbatim character span `[start, end]` and its enclosing sentence `sentenceContext` in the original request. Unaligned quotes and unrequested semantic expansions are mechanically trapped in the **Quarantine Tray** unless explicitly approved by the human user.

### Invariant 3 — Explicit Unresolved Locking & Concise Disambiguation
Every unsettled domain slot in the Draft Brief locks mechanically to the literal marker **`To be confirmed`** until resolved by the user. The highest-risk items across `UNCLEAR` and `MISSING` are synthesized into a short, risk-ranked, diplomatic **Top-5 list of client questions** (configurable `3–7`) so the practitioner never overwhelms a prospect.

---

## 4. Three-Stage Privacy Mode Contract

BriefReady exposes a persistent, transparent **3-Stage Privacy Mode Selector** in the header and inside the Pre-Transmission Review Gate so the user always knows what leaves the browser and why:

| Mode | Default | What Leaves the Browser | Processing Pipeline | UI Banner & Honesty Label |
| :--- | :---: | :--- | :--- | :--- |
| **Stage 1: Quick Verified AI** | No | Full pasted text (or optional email/phone scrub) over HTTPS | Layer 1 Scanner -> NVIDIA NIM Open-Source LLM -> 6-Check Provenance Verifier -> Workspace | `"Verified AI Mode — Text sent to NVIDIA NIM developer endpoint"` |
| **Stage 2: Context-Masking AI** | **Yes** | Type-preserving anonymized text only (`Organization_A`, `Stakeholder_1`, `Project_Alpha`, `Budget_1`) after explicit user approval in Pre-Transmission Gate | Layer 1 Scanner + Context Masker -> Pre-Transmission Review Gate -> NVIDIA NIM -> 6-Check Verifier -> In-Memory UTF-16 Rehydration -> Workspace | `"Privacy-Shielded AI Mode — Identities & custom terms masked locally before AI analysis"` |
| **Stage 3: 100% Local Offline Mode** | Fallback / Manual | **Nothing (`0` network requests)** | Layer 1 Scanner + Clause-Level `compromise` & `chrono-node` Extractor + Shared Check 3/4 + Shared 4-Vertical Playbooks & Top-5 Ranker -> Workspace | `"Rule-Based Local Scan — Reduced Accuracy (0 Network Requests)"` |

**Contract Rules:**
1. Stage 3 **never** claims full semantic equivalence to Stages 1 and 2 on highly indirect colloquial requests; its reduced-accuracy label remains persistently visible whenever local mode produced the active brief.
2. Stage 2's replacement map (`token -> original`) resides strictly in ephemeral browser memory and is wiped on **Reset**, **New Request**, or tab unload.
3. If the cloud API times out (`> 8.0 s`), returns `429`/`503`, or trips the daily quota circuit breaker, the workspace offers a clean 1-click transition (and optional auto-fallback) into Stage 3 without losing pasted text.

---

## 5. End-to-End User Workflow (Target: Median <= 3 Minutes)

1. **Paste or Load Sample (`< 50 ms` feedback):**
   * User lands directly on the workspace with zero login wall.
   * User pastes raw client text (10–10,000 characters) or clicks one of **3 realistic sample requests** (e.g., Vague Website Request, Mobile App Feature Creep, Brand Identity Redesign) and optionally picks a domain vertical (`Auto` default).
   * Layer 1 runs synchronously in the browser, highlighting vague terms, explicit dates, and potential PII immediately.
2. **Select Privacy Mode & Inspect Pre-Transmission Gate:**
   * In **Stage 2 (Default)**, the Pre-Transmission Gate displays the exact anonymized outbound text with highlighted semantic tokens (`Organization_A`, `Stakeholder_1`, `Project_Alpha`).
   * User can click/select any additional sensitive phrase (proprietary codenames, secret business context) to mask it, toggle budget masking, or click **Run 100% Local Offline Mode**.
   * User reviews the concise disclosure notice and clicks **Generate Verified Brief** (mandatory before the first cloud send in a session; toggleable for subsequent sends).
3. **Audit & Edit Side-by-Side:**
   * The immutable **Original Request** stays anchored in the left pane with interactive color + icon + text highlights.
   * The right pane displays: **Draft Brief** (inline editable), **Confirmed-Only Deliverables Checklist** (with `To be confirmed` locks), **Explicit Exclusions**, **Quarantine Tray** (for any unaligned or expanded AI claims), and **Top-5 Client Questions**.
   * Clicking any item on the right smoothly scrolls to and highlights the exact matching quote and enclosing sentence on the left.
   * Users can edit any text inline, click **Approve / Trim to Quote / Edit / Discard** on Quarantined items, promote an `Unclear` item to `Confirmed`, or manually fill a `To be confirmed` slot.
4. **Copy & Send:**
   * User clicks **Copy Brief & Checklist** or **Copy Client Questions** in **Plain Text**, **Email**, or **Markdown** format.
   * An `aria-live="polite"` toast confirms clipboard copy; user pastes directly into email, WhatsApp, or Slack.
   * Optional browser `localStorage` draft saving is **off by default** and strictly opt-in (never storing PII rehydration maps).

---

## 6. Functional Module Specifications

### 6.1 6-Check Provenance Verifier & Quarantine Tray UX `[Planned -> Imp. 1]`
Layer 3 is explicitly named a **Provenance Verifier** (never a "truth verifier") in code, documentation, and UI tooltips: it proves whether a claim traces cleanly to the client's text without unrequested expansion, while the human user remains the final authority on meaning.

Every candidate AI claim passes five deterministic checks before human review:
1. **Check 1 — Span Exists (DP Alignment + Density Gate):** Aligns quote to `[start, end]` in source text via exact -> normalized -> bounded Levenshtein (`>= 0.90` coverage, `>= 0.85` span density). Failures route to Quarantine (`UNALIGNED_QUOTE` or `FEW_SHOT_BLEED`).
2. **Check 2 — Sentence Context:** Resolves full enclosing sentence `S` and flags ultra-short quotes (`<= 2` words) for quick human inspection.
3. **Check 3 — Contrastive Negation Check:** Scans up to 4 pre-span tokens stopping at clause punctuation or contrastive pivots (`but`, `just`, `instead`, `only`, `however`) for negation terms (`not`, `no`, `don't`, `without`, `skip`, `exclude`, `never`). Negated claims route strictly to **Explicit Exclusions**.
4. **Check 4 — Question Check:** Detects `?` or leading interrogatives (`can you`, `could we`, `do you`, `is it possible`, `would you`) in enclosing sentence `S`. Interrogative items demote to **Unclear** (`PROPOSED_AS_QUESTION`).
5. **Check 5 — Placeholder-Aware Semantic Expansion Check:** Compares lemmatized content nouns/verbs in `claim.summary` against `sentenceContext` (ignoring Stage 2 semantic tokens and approved benign aliases). Unrequested additive feature nouns (e.g., `"analytics"`, `"reporting"` added to `"dashboard"`) quarantine the claim (`SEMANTIC_EXPANSION`) with exact `ungroundedTerms[]` highlighted.
6. **Check 6 — Human Approval:** Quarantined items display four explicit buttons:
   * **Approve** (accepts claim into Confirmed/Unclear as user-verified)
   * **Trim to Quote** (rewrites claim summary directly to the client's verbatim span and promotes)
   * **Edit** (opens inline editor before accepting)
   * **Discard** (removes item permanently from brief)

### 6.2 Three-Category, Claim-Level Vague-Term Scanner `[Planned -> Core MVP]`
Vague-term detection evaluates only the **specific claim span** `[start, end]`—never blindly demoting an entire sentence or co-located explicit deliverables:

| Category | Example Lexicon Terms | Routing Action |
| :--- | :--- | :--- |
| **Scope Ambiguity** | `modern`, `simple`, `user-friendly`, `clean`, `intuitive`, `etc.`, `various`, `similar`, `nice` | Demotes only the affected scope/design claim to `Unclear`; maps to Scope Clarification question. |
| **Timeline Ambiguity** | `ASAP`, `quickly`, `soon`, `urgent`, `flexible`, `fast`, `right away` | Demotes only the timeline claim to `Unclear` (leaving explicit deliverables like *"5 pages"* in the same sentence `Confirmed`); maps to Deadline Clarification. |
| **Acceptance Ambiguity** | `complete`, `professional`, `polished`, `high-quality`, `ready`, `best-in-class` | Demotes only the quality/acceptance claim to `Unclear`; maps to Definition-of-Done Clarification. |

* **Context Guard:** Context-dependent terms (`simple`, `modern`, `clean`) accompanied by a concrete measurable qualifier in the same sentence (e.g., *"simple 1-page contact form"*) downgrade from `Unclear` auto-demotion to a collapsible **Wording Note**.
* **Non-Native English Fairness Audit:** Conversational epistemic hedges (`kind of`, `maybe`, `I think`, `a bit`, `sort of`) are explicitly excluded from the vagueness lexicon so polite or non-native English phrasing is never disproportionately penalized.

### 6.3 Four-Vertical Domain Completeness Playbooks `[Planned -> Imp. 2]`
Built in strict priority order, with automatic vertical detection (`auto`) and manual override dropdown:

| Vertical | Mandatory Playbook Slots (Locked to `To be confirmed` if Absent) |
| :--- | :--- |
| **1. Website** | Page count / sitemap; Core functional features (forms, CMS, booking, payments); Content & media ownership (copy, images, logo); Hard target deadline; Revision round limit; Hosting, domain & handover; Definition of done / launch criteria |
| **2. Web / Mobile App** | Target platforms & browsers (Web, iOS, Android); User roles & authentication model; Core data entities & workflows; External APIs / third-party services; Deployment & infrastructure ownership; Hard target deadline; Acceptance & QA criteria |
| **3. Design / Branding** | Deliverable list & variants (logo, palette, typography, UI screens); Editable source file formats (Figma, SVG, AI, PDF); Target audience & visual references; Copy/asset dependencies; Revision round limit; Usage/brand guidelines scope; Hard target deadline |
| **4. Content / Copywriting** | Deliverable count & target word length; Target audience, tone & brand voice; SEO keywords / search intent expectations; SME interview or research source access; Revision round limit; Final delivery format (Docs, Markdown, CMS upload); Hard target deadline |
| **Fallback: General** | Primary deliverable(s); Functional or quality criteria; Client-supplied inputs/dependencies; Hard target deadline; Revision & approval process; Budget / commercial constraints |

### 6.4 Top-5 Risk-Ranked Question Engine `[Planned -> Imp. 2]`
Every `MISSING` slot and `UNCLEAR` claim generates a candidate clarification question scored deterministically by commercial and scope risk:
* **Scope & Deliverables:** `+3.0`
* **Timeline & Budget:** `+2.0`
* **Client Dependencies (copy, assets, credentials):** `+1.5`
* **Aesthetics / Subjective Tone:** `+1.0`
* **Fixed-Price Quoting Blocker Tie-Breaker:** `+0.5` when an `Unclear` span directly blocks estimating (e.g., tentative feature question or `"ASAP"`)

Overlapping gaps in the same category merge into one concise question referencing the client's exact phrase (e.g., *"You mentioned 'quickly' — do you have a specific target launch date in mind?"*). Output defaults to **Top 5** (user-configurable **3 to 7**).

### 6.5 Split-Pane Workspace & Export Suite `[Planned -> Core MVP + Imp. 3]`
* **Left Pane (`SourcePane`):** Immutable client message rendered via sweep-line plain-React `<mark>`/`<button>` nodes (never `dangerouslySetInnerHTML`). Displays active sentence context popover when an item is clicked.
* **Right Pane (`BriefPane`):** Tabbed or stacked cards for Draft Brief, Confirmed-Only Checklist, Explicit Exclusions, Quarantine Tray (with badge count), and Client Questions. Every AI-generated card displays a subtle `"AI Suggestion — Review Before Sending"` badge.
* **Export Formats:**
  * **Plain Text:** Ready for WhatsApp, Slack, and SMS.
  * **Email:** Subject line + polite greeting + numbered Top-5 questions + optional confirmed-scope recap.
  * **Markdown:** Structured document sanitized via `isomorphic-dompurify` before preview/copy.
  * **PDF Export:** `[Stretch]` Deferred until core workflow and all three named improvements pass QA.

---

## 7. Accessibility Requirements (WCAG 2.2 Level AA)

1. **Non-Color Status Encoding (SC 1.4.1):** Every status combines distinct color, icon, and text label (`✓ Confirmed`, `? Unclear`, `! Missing`, `⊘ Excluded`, `⚠ Quarantine`).
2. **Reflow & Responsive Layout (SC 1.4.10):** Split-pane workspace collapses cleanly into a single-column stacked/tabbed layout at **320 CSS pixels** width and **200% browser zoom** with zero horizontal scrolling.
3. **Keyboard Accessibility (SC 2.1.1 & 2.4.11):** Full `Tab` / `Shift+Tab` / `Enter` / `Escape` navigation across source highlights, inline editors, Privacy Gate modal, Quarantine controls, and export buttons with visible focus rings and zero focus traps.
4. **Status Announcements (SC 4.1.3):** Clipboard copy confirmations, verification completion, mode switches, and Quarantine actions announce via `aria-live="polite"` regions.
5. **Automated Gate:** Zero critical or serious violations reported by `@axe-core/playwright` across desktop and mobile viewports.
