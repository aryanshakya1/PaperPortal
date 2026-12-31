# PaperPortal — AI Integration & Safety Architecture

PaperPortal integrates **Google Gemini** through the official `@google/genai` SDK exclusively inside server-side Node.js Route Handlers. No credentials are exposed to the browser, and all AI outputs pass through strict schema and scientific validation before reaching the UI.

![AI Integration and Trust Boundaries](assets/diagrams/ai-integration.svg)

## 1. Pipeline A — Sketch Recognition (`POST /api/analyze`)

Implemented in `src/app/api/analyze/route.ts`, `src/lib/ai/analyze-diagram.ts`, and `src/lib/recognition/`:

1. **Local Preparation (`/scan`):** Students upload a file (JPEG, PNG, or WebP), capture via camera, paste from clipboard, or pick one of 7 original notebook-style samples in `public/samples/`. Images are cropped, rotated, optionally enhanced/grayscaled, and encoded locally to JPEG.
2. **Server Validation:** Multipart body checks (`<= 2 MB` prepared JPEG, single file), magic-byte validation (`src/lib/server/image-validation.ts`), and rate limiting (`5 req / 60s`).
3. **Gemini Vision Call:** Structured JSON extraction (`thinkingBudget: 0`, low temperature, bounded timeout) classifies the experiment (`projectile`, `pendulum`, `spring`, or unsupported) and extracts written measurements with original units, missing fields, and uncertainty flags.
4. **Deterministic SI Conversion:** Validated measurements convert deterministically to SI units (e.g., `g → kg`, `cm → m`, `km/h → m/s`). Missing values are never silently invented.
5. **Student Review & Handoff:** The editable review screen shows original vs converted values before launching `/lab/projectile`, `/lab/pendulum`, or `/lab/spring` via validated URL parameters.

*See [RECOGNITION.md](RECOGNITION.md) and [SCANNER.md](SCANNER.md) for detailed scanner limits and diagnostics.*

## 2. Pipeline B — Ask PaperPortal (`POST /api/tutor`)

Implemented in `src/app/api/tutor/route.ts`, `src/lib/ai/ask-tutor.ts`, and `src/lib/tutor/`:

1. **Compact Snapshot:** Client submits `{ question, context, history }` (`<= 32 KB`, `question <= 1500` chars, `history <= 6` messages / `5000` aggregate chars). No images or full datasets are sent.
2. **Authoritative Server Reconstruction:** `reconstructServerPhysicsContext()` recomputes predictions and instantaneous state using the exact same pure TypeScript engines used in the browser. Client telemetry is never trusted as authoritative.
3. **Structured Gemini Output:** Returns `{ answer, equations[0..3], quantityReferences[0..6], experiment|null, followUpQuestions[0..3] }` with `thinkingBudget: 0`, `temperature: 0.2`, `providerTimeoutMs: 22_000`, and `retryOptions: { attempts: 1 }`.
4. **Scientific Quantity Registry (`src/lib/tutor/quantities.ts`):** Resolves allowlisted `{ source: "current" | "proposed", quantity }` references into canonical SI pills. Invalid IDs and undefined quantities (e.g., `dampedPeriod` for critical/overdamped springs) are omitted safely.
5. **Unit Contradiction Detection:** Scans prose for explicit `<quantity> ... <number> <wrong-unit>` mismatches (e.g., range in seconds, period in metres, force in joules, energy in newtons, power in joules, frequency in seconds, gravity in m/s, damping ratio with units) and displays an amber caution banner when triggered.
6. **Experiment Action Safety:** Suggested changes validate against `PROJECTILE_BOUNDS`, `PENDULUM_BOUNDS`, and `SPRING_BOUNDS`. Predictions are computed deterministically by the engines. Cards require an explicit **Apply experiment** click, disable **Apply** when parameters or active discovery change (`isExperimentActionStale`), and guard **Undo** so newer manual edits are never clobbered.

*See [TUTOR.md](TUTOR.md) for full lifecycle and verification details.*

## 3. Illustrative Request & Response Example

The following deterministic example illustrates the `/api/tutor` JSON contract (not a live log):

```json
{
  "question": "What happens if I double my initial speed?",
  "context": {
    "lab": "projectile",
    "workspace": "simulation",
    "environment": "earth",
    "elapsedTime": 0,
    "playbackStatus": "ready",
    "activeDiscovery": null,
    "parameters": {
      "initialVelocity": 20,
      "launchAngle": 45,
      "initialHeight": 0,
      "gravity": 9.81,
      "mass": 1
    }
  },
  "history": []
}
```

```json
{
  "success": true,
  "result": {
    "answer": "On level ground without air resistance, doubling initial speed from 20 m/s to 40 m/s quadruples the horizontal range from 40.77 m to 163.10 m because both horizontal speed and flight time double.",
    "equations": [
      { "label": "Horizontal range (y₀ = 0)", "latex": "R = \\frac{v_0^2 \\sin(2\\theta)}{g}" }
    ],
    "experiment": {
      "title": "Double initial velocity",
      "changes": [{ "label": "Initial velocity", "before": "20.0 m/s", "after": "40.0 m/s" }],
      "predictions": [{ "label": "Range", "before": "40.77 m", "after": "163.10 m" }]
    },
    "groundedQuantities": [
      { "id": "range", "label": "Horizontal range", "formatted": "40.77 m", "source": "current" },
      { "id": "range", "label": "Horizontal range", "formatted": "163.10 m", "source": "proposed" }
    ]
  }
}
```

## 4. Trust & Security Boundaries

- **Credentials:** `GEMINI_API_KEY` and `GEMINI_MODEL` are read lazily on the server only; no `NEXT_PUBLIC_` AI keys exist.
- **No Raw HTML / Code Execution:** AI text renders as plain React text nodes; LaTeX renders via KaTeX with `trust: false` and safe plain-text fallback. No `eval` or `Function`.
- **Cache & Logging:** API responses set `Cache-Control: no-store`. Sanitized diagnostics log `requestId`, `lab`, durations, `finishReason`, `groundedCount`, `unitContradictions`, and `upstreamStatus` — never API keys, prompts, conversations, or image bytes.
- **Error Handling:** Classifies `PROVIDER_UNAVAILABLE`, `PROVIDER_TIMEOUT`, `PROVIDER_INVALID_RESPONSE`, `RESPONSE_SCHEMA_ERROR`, `EMPTY_RESPONSE`, `RATE_LIMITED`, and `CONFIGURATION_ERROR` with friendly student-facing messages.
- **Transparency:** The tutor composer displays: *"AI explanations may contain mistakes. Check numerical results against the simulation."*
