# PaperPortal — Release Verification (`RELEASE_QA.md`)

**Release Status:** **Local Build Verified — Preview & Production Verification Pending**  
**Tested Branch:** `fix/final-release-verification` (branched from `main` at `2eef2ac`)  
**Runtime:** Node.js `v24.14.0` · npm `10.8.3` · Next.js `16.5.3` (Turbopack)

## 1. Automated Quality Gates

| Check | Result | Notes |
| --- | --- | --- |
| `npm run test` | **PASS** | `25/25` test files, `169/169` passed (Vitest) |
| `npm run typecheck` | **PASS** | `0` TypeScript errors (`tsc --noEmit`) |
| `npm run lint` | **PASS** | `0` ESLint errors, `0` warnings |
| `npm run build` | **PASS** | Compiled in `867 ms` (`next build`, Turbopack) |
| `git ls-files "*.env*"` | **PASS** | Only `.env.example` tracked; `.env.local` ignored |
| `git diff --check` | **PASS** | No whitespace/conflict defects |

## 2. Local Production Build Route & Metadata Verification (`next start`)

| Route | HTTP Status | `document.title` | Console / Hydration Errors | Result |
| --- | --- | --- | --- | --- |
| `/` | `200` | `PaperPortal — Turn Physics Sketches into Interactive Simulations` | `0` | **PASS** |
| `/scan` | `200` | `Scan a Sketch \| PaperPortal` | `0` | **PASS** |
| `/lab/projectile` | `200` | `Projectile Motion Lab \| PaperPortal` | `0` | **PASS** |
| `/lab/pendulum` | `200` | `Simple Pendulum Lab \| PaperPortal` | `0` | **PASS** |
| `/lab/spring` | `200` | `Spring-Mass Lab \| PaperPortal` | `0` | **PASS** |
| `/does-not-exist` | `404` | Branded PaperPortal 404 card | `0` | **PASS** |

## 3. Scientific Benchmarks (Local Production UI)

| Laboratory | Expected | Measured UI Readout | Result |
| --- | --- | --- | --- |
| Projectile (`v₀=20, θ=45°, h₀=0, m=1, g=9.81`) | Range `40.77 m`, Height `10.19 m`, Time `2.88 s`, Energy `200.00 J` | `40.77 m`, `10.19 m`, `2.88 s`, `200.00 J` | **PASS** |
| Pendulum (`L=1, θ₀=30°, m=1, g=9.81`) | Period `2.041 s`, Small-angle `2.006 s`, Error `1.71%` | `2.041 s`, `2.006 s`, `1.71%` | **PASS** |
| Spring-Mass (`m=1, k=20, x₀=0.2, v₀=0, c=0`) | `ω₀ ≈ 4.472 rad/s`, `T₀ ≈ 1.405 s`, `E₀ = 0.400 J`, `c_c ≈ 8.944 N·s/m` | `4.47 rad/s`, `1.405 s`, `0.400 J`, `8.94 N·s/m` | **PASS** |

## 4. Controls, Visuals & Responsive Overflow (`0` Gemini Requests)

- Projectile Launch → Pause (`0.1326 s`) → Reset (`0 s`), Compare Worlds, Graphs, Equations, and Ask PaperPortal welcome + disclaimer open/close: **PASS**.
- Spring-Mass Forces legend displays `"Damping force"` (no raw `F_d`): **PASS**.
- Zero horizontal overflow across tested widths:
  - `360×800`: `/lab/projectile`, `/lab/spring` (`344.8 px <= 360 px`) — **PASS**
  - `390×844`: `/`, `/scan`, `/lab/pendulum` (`375.2 px <= 390 px`) — **PASS**
  - `768×1024`: `/lab/projectile` (`752.8 px <= 768 px`) — **PASS**
  - `1440×900`: `/` (`1424.8 px <= 1440 px`) — **PASS**
- **Genuine Gemini requests consumed in Phase 10.1:** **`0`** (`/api/analyze`: `0`, `/api/tutor`: `0`).

## 5. Known Limitations & Pending Verification

- **Preview & production deployment:** Not executed or verified in this local phase; verify `GEMINI_API_KEY` and `GEMINI_MODEL` are configured in Vercel before running post-deploy smoke checks.
- **Rate limiting:** In-memory per-instance sliding window; pair with hosting-level WAF/rate limiting or a distributed store for high-traffic production use.
- **Cross-browser & Lighthouse:** Only Chromium-based browser verification was executed locally; Firefox, WebKit, physical mobile devices, and Lighthouse scores remain unverified.
- **Free-form AI prose:** Regex physical-dimension checks and grounded quantity pills catch explicit unit mismatches, but cannot mathematically guarantee free-form LLM prose is error-free.
