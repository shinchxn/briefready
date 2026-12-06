# BriefReady — REST API Specification

**Document Status:** Complete API Contract (`v1.0`)
**API Style:** Stateless Resource-Oriented REST over HTTPS (JSON)
**Base Path:** `/api/v1`

---

## 1. Design Standards & Conventions

BriefReady's HTTP API adheres strictly to REST resource modeling, explicit versioning, deterministic error envelopes, and stateless abuse controls:

* **Resource-Oriented Plural Nouns:** Endpoints model domain resources (`/api/v1/brief-reviews`, `/api/v1/health`) rather than RPC verbs (`/api/generateBrief`).
* **URL Path Versioning:** Versioned at `/api/v1/`. Breaking schema changes require `/api/v2/`; non-breaking additive fields remain under `/api/v1/` with optional Zod defaults.
* **Stateless & Zero-Persistence:** No server-side database or session store. Every `POST /api/v1/brief-reviews` call executes completely within one request–response cycle and emits `Cache-Control: no-store, max-age=0`.
* **Zero Authentication Wall:** Designed for anonymous, zero-login access. Abuse protection uses a cryptographically signed anonymous `HttpOnly`, `SameSite=Lax` cookie plus best-effort IP sliding-window limits and a daily cloud call circuit breaker.
* **Strict Runtime Validation:** Every request body and every downstream LLM JSON response is validated with **Zod v4** before processing or transmission.

---

## 2. Endpoint Surface

| Method | Path | Purpose | Auth | Cache Policy |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/brief-reviews` | Runs Layer 2 NVIDIA NIM extraction + Layer 3 6-Check Provenance Verifier + 4-Vertical Playbook & Top-5 Question Ranking | Anonymous (Signed Rate-Limit Cookie) | `no-store, max-age=0` |
| `GET` | `/api/v1/health` | Returns operational status, active cloud/offline mode, pinned model ID, and cached startup probe result | Public | `no-cache` |

No other endpoints exist. Stage 3 (`local_offline`) executes 100% client-side and issues **zero** HTTP calls to `/api/v1/*`.

---

## 3. Rate Limiting & Response Headers

Every response from `POST /api/v1/brief-reviews` includes standard rate-limit and cache headers:

```http
Cache-Control: no-store, max-age=0
X-Content-Type-Options: nosniff
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 9
X-RateLimit-Reset: 1796548000
```

When rate limited (`429 Too Many Requests`), the server also includes:
```http
Retry-After: 3600
```

**Configured Defaults (Environment-Overridable):**
* **Anonymous Signed Session Cookie:** `10 requests / hour` (configurable via `RATE_LIMIT_SESSION_PER_HOUR`, e.g., elevated during controlled evaluation sessions).
* **Warm-Instance IP Sliding Window:** `30 requests / hour` (generous threshold to avoid penalizing shared office/campus Wi-Fi NATs).
* **Daily Cloud Call Circuit Breaker:** Configurable via `DAILY_CLOUD_CALL_CAP` to protect the NVIDIA NIM free developer tier (`40 RPM` account limit).

---

## 4. Standard Error Envelope & HTTP Status Codes

All `4xx` and `5xx` responses conform strictly to a single machine-readable error structure so Layer 4 can surface actionable guidance or trigger Stage 3 Local Offline Mode automatically:

```json
{
  "error": {
    "code": "VALIDATION_ERROR | PAYLOAD_TOO_LARGE | RATE_LIMITED | PROVIDER_UNAVAILABLE | DAILY_QUOTA_REACHED | INTERNAL_ERROR",
    "message": "Human-readable explanation with safe recovery guidance.",
    "details": [
      {
        "field": "text",
        "message": "String must contain at least 10 character(s)"
      }
    ],
    "fallbackAvailable": true,
    "timestamp": "2026-12-06T08:00:00.000Z",
    "path": "/api/v1/brief-reviews"
  }
}
```

| HTTP Status | Error `code` | Trigger Condition | Client Recovery Action |
| :--- | :--- | :--- | :--- |
| `200 OK` | — | Extraction and 6-Check Provenance Verification succeeded | Rehydrate Stage 2 tokens in RAM; render Split-Pane Workspace |
| `400 Bad Request` | `MALFORMED_JSON` | Unparseable JSON body or wrong `Content-Type` | Show inline input warning; keep user text intact |
| `413 Payload Too Large` | `PAYLOAD_TOO_LARGE` | Request body exceeds size ceiling (`> 32 KB`) or `text.length > 10000` | Prompt user to trim pasted message below 10,000 characters |
| `422 Unprocessable Entity` | `VALIDATION_ERROR` | Zod schema failure (`text.length < 10`, invalid `domainHint`, invalid `privacyMode`) | Highlight invalid field using `error.details[]` |
| `429 Too Many Requests` | `RATE_LIMITED` | Signed cookie bucket or IP sliding window exceeded | Display `Retry-After` countdown + 1-click **"Run 100% Local Offline Mode"** |
| `503 Service Unavailable` | `PROVIDER_UNAVAILABLE` | Primary + fallback NVIDIA NIM models timed out (`> 8.0 s` total budget), returned `404`/`429`/`5xx`, or failed Zod repair retry | Display transparent banner + 1-click (or automatic) Stage 3 Local Offline Mode |
| `503 Service Unavailable` | `DAILY_QUOTA_REACHED` | Application daily cloud call circuit breaker tripped | Auto-route to Stage 3 Local Offline Mode with honest accuracy banner |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Unexpected unhandled exception (no stack traces leaked) | Offer retry or Stage 3 Local Offline Mode |

---

## 5. Concrete Endpoint Examples

### 5.1 `POST /api/v1/brief-reviews` — Request (Stage 2 Masked Input)
```json
{
  "text": "Build a modern website for Organization_A quickly. Can you also add a dashboard? We'll use our existing logo, no blog needed.",
  "domainHint": "auto",
  "privacyMode": "masked_ai",
  "maxQuestions": 5,
  "activeTokens": ["Organization_A"]
}
```

### 5.2 `POST /api/v1/brief-reviews` — `200 OK` Success Response (Abbreviated)
```json
{
  "schemaVersion": "1.0",
  "mode": "masked_ai",
  "accuracyBanner": "Privacy-Shielded AI Mode — Identities & custom terms masked locally before AI analysis",
  "domainProfile": "website",
  "modelId": "nvidia/nemotron-3.5-bolt-e4b",
  "draftSummary": "Website build for Organization_A using the client's existing logo. Page count, content ownership, hard deadline, revision limit, and hosting remain To be confirmed.",
  "extractedItems": [
    {
      "id": "item_1",
      "category": "deliverable",
      "summary": "Website build for Organization_A",
      "status": "CONFIRMED",
      "quote": "website for Organization_A",
      "startOffset": 15,
      "endOffset": 41,
      "sentenceContext": "Build a modern website for Organization_A quickly.",
      "ambiguityCategory": null,
      "wordingNote": null,
      "quarantineReason": null,
      "verificationChecks": {
        "spanExists": true,
        "alignmentTier": "exact",
        "alignmentScore": 1.0,
        "spanDensity": 1.0,
        "sentenceIndex": 0,
        "shortQuoteFlag": false,
        "negationDetected": false,
        "questionDetected": false,
        "ungroundedTerms": [],
        "humanApproved": false
      }
    },
    {
      "id": "item_2",
      "category": "constraint",
      "summary": "Modern visual style (subjective scope qualifier)",
      "status": "UNCLEAR",
      "quote": "modern",
      "startOffset": 8,
      "endOffset": 14,
      "sentenceContext": "Build a modern website for Organization_A quickly.",
      "ambiguityCategory": "SCOPE",
      "wordingNote": null,
      "quarantineReason": null,
      "verificationChecks": {
        "spanExists": true,
        "alignmentTier": "exact",
        "alignmentScore": 1.0,
        "spanDensity": 1.0,
        "sentenceIndex": 0,
        "shortQuoteFlag": true,
        "negationDetected": false,
        "questionDetected": false,
        "ungroundedTerms": [],
        "humanApproved": false
      }
    },
    {
      "id": "item_3",
      "category": "feature",
      "summary": "Dashboard feature (proposed as question)",
      "status": "UNCLEAR",
      "quote": "add a dashboard",
      "startOffset": 64,
      "endOffset": 79,
      "sentenceContext": "Can you also add a dashboard?",
      "ambiguityCategory": "SCOPE",
      "wordingNote": null,
      "quarantineReason": null,
      "verificationChecks": {
        "spanExists": true,
        "alignmentTier": "exact",
        "alignmentScore": 1.0,
        "spanDensity": 1.0,
        "sentenceIndex": 1,
        "shortQuoteFlag": false,
        "negationDetected": false,
        "questionDetected": true,
        "ungroundedTerms": [],
        "humanApproved": false
      }
    }
  ],
  "exclusions": [
    {
      "id": "excl_1",
      "category": "feature",
      "summary": "Blog excluded by client",
      "status": "EXCLUDED",
      "quote": "no blog needed",
      "startOffset": 110,
      "endOffset": 124,
      "sentenceContext": "We'll use our existing logo, no blog needed.",
      "ambiguityCategory": null,
      "wordingNote": null,
      "quarantineReason": null,
      "verificationChecks": {
        "spanExists": true,
        "alignmentTier": "exact",
        "alignmentScore": 1.0,
        "spanDensity": 1.0,
        "sentenceIndex": 2,
        "shortQuoteFlag": false,
        "negationDetected": true,
        "questionDetected": false,
        "ungroundedTerms": [],
        "humanApproved": false
      }
    }
  ],
  "quarantinedItems": [],
  "briefSlots": [
    {
      "slotId": "website_pages",
      "label": "Page Count & Sitemap",
      "value": "To be confirmed",
      "isLockedTBC": true,
      "linkedItemIds": [],
      "riskWeight": 3.0
    },
    {
      "slotId": "website_deadline",
      "label": "Hard Target Deadline",
      "value": "To be confirmed",
      "isLockedTBC": true,
      "linkedItemIds": [],
      "riskWeight": 2.0
    }
  ],
  "clientQuestions": [
    {
      "id": "q_1",
      "question": "How many pages do you need on the website (for example: Home, About, Services, Contact)?",
      "category": "scope",
      "riskScore": 3.0,
      "linkedSlotId": "website_pages",
      "linkedItemId": null,
      "sourceQuote": null
    },
    {
      "id": "q_2",
      "question": "You asked 'Can you also add a dashboard?' — should a dashboard be included in this quote, and if so, what key actions must it support?",
      "category": "scope",
      "riskScore": 3.5,
      "linkedSlotId": null,
      "linkedItemId": "item_3",
      "sourceQuote": "Can you also add a dashboard?"
    }
  ],
  "injectionSignals": [],
  "verificationSummary": {
    "confirmedCount": 2,
    "unclearCount": 3,
    "missingLockedCount": 5,
    "excludedCount": 1,
    "quarantinedCount": 0,
    "processingMs": 1840
  }
}
```

### 5.3 `GET /api/v1/health` — `200 OK` Response
```json
{
  "status": "ok",
  "mode": "cloud_enabled",
  "provider": "nvidia_nim",
  "primaryModel": "nvidia/nemotron-3.5-bolt-e4b",
  "fallbackModel": "meta/llama-3.3-70b-instruct",
  "version": "1.0.0",
  "timestamp": "2026-12-06T08:00:00.000Z"
}
```

---

## 6. OpenAPI 3.1.0 Specification

```yaml
openapi: 3.1.0
info:
  title: BriefReady API
  version: 1.0.0
  description: Stateless Neuro-Symbolic project brief extraction and 6-Check Provenance Verification API.
servers:
  - url: /api/v1
paths:
  /brief-reviews:
    post:
      summary: Extract and verify a structured project brief from one client message
      operationId: createBriefReview
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [text]
              additionalProperties: false
              properties:
                text:
                  type: string
                  minLength: 10
                  maxLength: 10000
                  description: Raw (Stage 1) or context-masked (Stage 2) client request text.
                domainHint:
                  type: string
                  enum: [auto, website, webapp, design, content, general]
                  default: auto
                privacyMode:
                  type: string
                  enum: [quick_ai, masked_ai]
                  default: masked_ai
                maxQuestions:
                  type: integer
                  minimum: 3
                  maximum: 7
                  default: 5
                activeTokens:
                  type: array
                  maxItems: 100
                  items:
                    type: string
                    maxLength: 64
                  description: Active Stage 2 placeholder tokens so Check 5 ignores pseudonymized entities.
      responses:
        "200":
          description: Verified BriefReviewDocument aligned to the submitted text
          headers:
            Cache-Control:
              schema: { type: string, example: "no-store, max-age=0" }
            X-RateLimit-Limit:
              schema: { type: integer }
            X-RateLimit-Remaining:
              schema: { type: integer }
            X-RateLimit-Reset:
              schema: { type: integer }
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/BriefReviewDocument"
        "400":
          description: Malformed JSON payload
          content:
            application/json:
              schema: { $ref: "#/components/schemas/ErrorEnvelope" }
        "413":
          description: Request payload exceeds size or character ceiling
          content:
            application/json:
              schema: { $ref: "#/components/schemas/ErrorEnvelope" }
        "422":
          description: Zod schema validation failed
          content:
            application/json:
              schema: { $ref: "#/components/schemas/ErrorEnvelope" }
        "429":
          description: Session or IP rate limit exceeded
          headers:
            Retry-After:
              schema: { type: integer }
          content:
            application/json:
              schema: { $ref: "#/components/schemas/ErrorEnvelope" }
        "500":
          description: Unexpected unhandled server error (no stack traces leaked)
          content:
            application/json:
              schema: { $ref: "#/components/schemas/ErrorEnvelope" }
        "503":
          description: Upstream NVIDIA NIM unavailable or daily quota breaker tripped
          content:
            application/json:
              schema: { $ref: "#/components/schemas/ErrorEnvelope" }
  /health:
    get:
      summary: Service health and active inference mode check
      operationId: getHealth
      responses:
        "200":
          description: Health metadata
          content:
            application/json:
              schema:
                type: object
                required: [status, mode, version, timestamp]
                properties:
                  status: { type: string, enum: [ok, degraded] }
                  mode: { type: string, enum: [cloud_enabled, offline_only] }
                  provider: { type: string }
                  primaryModel: { type: string, nullable: true }
                  fallbackModel: { type: string, nullable: true }
                  version: { type: string }
                  timestamp: { type: string, format: date-time }
components:
  schemas:
    ErrorEnvelope:
      type: object
      required: [error]
      properties:
        error:
          type: object
          required: [code, message, details, fallbackAvailable, timestamp, path]
          properties:
            code:
              type: string
              enum: [MALFORMED_JSON, VALIDATION_ERROR, PAYLOAD_TOO_LARGE, RATE_LIMITED, PROVIDER_UNAVAILABLE, DAILY_QUOTA_REACHED, INTERNAL_ERROR]
            message: { type: string }
            details:
              type: array
              items:
                type: object
                properties:
                  field: { type: string }
                  message: { type: string }
            fallbackAvailable: { type: boolean }
            timestamp: { type: string, format: date-time }
            path: { type: string }
    BriefReviewDocument:
      type: object
      description: Canonical schema generated directly via Zod v4 z.toJSONSchema(BriefReviewDocumentSchema).
```

---

## 7. Pre-Implementation API Review Checklist

- [ ] Resource paths use plural nouns (`/api/v1/brief-reviews`) with URL versioning (`/api/v1/`).
- [ ] `POST /api/v1/brief-reviews` enforces `Content-Type: application/json`, `32 KB` body cap, and `10..10,000` character Zod validation (`413` / `422`).
- [ ] Zero sensitive data appears in URLs, query strings, server logs, or error stack traces.
- [ ] Rate-limit headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`) emit on every `POST`, and `Retry-After` emits on every `429`.
- [ ] `Cache-Control: no-store, max-age=0` is set on every `POST /api/v1/brief-reviews` response.
- [ ] `GET /api/v1/health` validates real upstream connectivity without exposing `NVIDIA_NIM_API_KEY`.
- [ ] CORS restricts cross-origin POST requests strictly to the deployed BriefReady origin (same-origin default).
