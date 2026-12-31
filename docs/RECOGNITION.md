# PaperPortal — Gemini Scientific Diagram Recognition

This document describes the server-side multimodal diagram recognition pipeline introduced in Phase 05.

## Architecture

1. **Client (`/scan`):** After local preparation (`PreparedSketch`), the user explicitly clicks **Analyze diagram**. A multipart `POST /api/analyze` request sends only the prepared JPEG Blob (`image/jpeg`, no personal filename or metadata).
2. **Server Route (`src/app/api/analyze/route.ts`, Node.js runtime):**
   - Applies best-effort instance-local rate limiting (`5 req/min/client`, `429` + `Retry-After`).
   - Enforces request body size limit (`2 MB + 256 KB` overhead) before multipart parsing.
   - Independently validates JPEG signature (`FF D8 FF`), parses SOF marker dimensions without full pixel decoding, and checks bounds (`200–1600 px`).
   - Calls `analyzeDiagram()` with a `25 s` `AbortController` timeout and `Cache-Control: no-store`.
- **Gemini Provider (`src/lib/ai/`):**
  - Lazy server-only `@google/genai` client reading `GEMINI_API_KEY` and `GEMINI_MODEL` (`gemini-2.5-flash`).
  - `thinkingConfig: { thinkingBudget: 0 }`, `maxOutputTokens: 1536`, `temperature: 0.1`.
  - Coordinated timeouts: `35 s` provider deadline < `45 s` Next.js route `maxDuration`, `42 s` client `AbortController` deadline.
  - Detects `finishReason === "MAX_TOKENS"` to avoid silently parsing truncated JSON.
  - Emits sanitized dev-only timing diagnostics (`requestId`, `validationMs`, `providerMs`, `normalizationMs`, `totalMs`, `outcome`).
  - Zero tools, search, or code execution enabled; treats all image text as untrusted data.
  - Requests structured JSON (`responseJsonSchema`) and validates output with Zod (`rawDiagramRecognitionSchema`).

## Verified Real Gemini Integration Results (`gemini-2.5-flash`)

| Sample | Latency | Classification | Key Provenance Verification | Lab Result |
| --- | --- | --- | --- | --- |
| Standard Projectile | Verified in Phase 05 | `projectile` | `v0=20`, `θ=45°`, `h0=0`, `g=9.81` Detected; `m=1` Suggested | `40.77 m` range, `10.19 m` height, `2.88 s` |
| Elevated Launch | `9.82 s` (`HTTP 200`) | `elevated_projectile` | `v0=25`, `θ=30°`, `h0=10` Detected; `g=9.81` & `m=1` **Suggested** | `69.02 m` range, `17.96 m` height, `3.19 s` |
| Free Fall (Mobile) | `6.16 s` (`HTTP 200`) | `free_fall` | `v0=0`, `h0=45`, `g=9.81` Detected; `θ=0°` & `m=1` **Suggested** | `0.00 m` range, `45.00 m` height, `3.03 s` |
4. **Deterministic Normalization (`src/lib/recognition/`):**
   - Converts supported non-SI units (`km/h`, `cm/s`, `mm`, `cm`, `km`, `rad`, `g`, `cm/s²`) into exact SI units / degrees.
   - Tracks explicit parameter provenance (`detected`, `inferred`, `suggested`, `uncertain`, `missing`, `edited`).
   - Validates final values against `PROJECTILE_BOUNDS` without silently clamping out-of-bounds readings.
5. **Review & Laboratory Handoff:**
   - Students edit/confirm parameters inside `RecognitionReview.tsx`.
   - Clicking **Open simulation** navigates to `/lab/projectile?v=…&angle=…&h=…&g=…&m=…&src=scan` (numbers only — never image bytes or raw AI output).
   - `ProjectileLabClient` independently validates query params and initializes atomically via `LOAD_EXPERIMENT`.

## Environment Variables

Set exclusively in server-side environment (never `NEXT_PUBLIC_`):

```env
GEMINI_API_KEY=
GEMINI_MODEL=
```

The homepage, local scanner preparation, and manual laboratory remain usable without these variables.

## Rate Limiting Limitation

`src/lib/server/rate-limit.ts` uses an instance-local in-memory sliding window (`5 req/min/client`). In multi-instance serverless deployments (such as scaled Vercel), each instance tracks its own buckets. Pair with hosting-level WAF/rate limiting or a distributed store (e.g., Upstash Redis) for strict global enforcement.

## Supported Classifications

- **Simulatable now:** `projectile`, `elevated_projectile`, `horizontal_launch`, `vertical_launch`, `free_fall`.
- **Handled gracefully (not simulated):** `unsupported`, `unrelated`, `ambiguous`.

## Privacy Boundaries

- Local preparation happens completely on-device.
- Images are sent to Google Gemini **only** when the user explicitly clicks **Analyze diagram**.
- No images, base64 payloads, original filenames, or API keys are logged or stored persistently.
