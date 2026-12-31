# PaperPortal — Gemini Scientific Diagram Recognition

This document describes the server-side multimodal diagram recognition pipeline introduced in Phase 05.

## Architecture

1. **Client (`/scan`):** After local preparation (`PreparedSketch`), the user explicitly clicks **Analyze diagram**. A multipart `POST /api/analyze` request sends only the prepared JPEG Blob (`image/jpeg`, no personal filename or metadata).
2. **Server Route (`src/app/api/analyze/route.ts`, Node.js runtime):**
   - Applies best-effort instance-local rate limiting (`5 req/min/client`, `429` + `Retry-After`).
   - Enforces request body size limit (`2 MB + 256 KB` overhead) before multipart parsing.
   - Independently validates JPEG signature (`FF D8 FF`), parses SOF marker dimensions without full pixel decoding, and checks bounds (`200–1600 px`).
   - Calls `analyzeDiagram()` with a `25 s` `AbortController` timeout and `Cache-Control: no-store`.
3. **Gemini Provider (`src/lib/ai/`):**
   - Lazy server-only `@google/genai` client reading `GEMINI_API_KEY` and `GEMINI_MODEL`.
   - Zero tools, search, or code execution enabled; treats all image text as untrusted data.
   - Requests structured JSON (`responseJsonSchema`) with bounded `maxOutputTokens: 1024`.
   - Independently validates provider output with Zod (`rawDiagramRecognitionSchema`).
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
