# Matchday 27: Architecture & Execution Plan

## 1. Library Check (Verified via npm on 2026-12-09)

| Package | Verified Version | Peer / Compatibility Notes | Role |
|---|---|---|---|
| `next` | `16.5.1` | React 19 (`^19.0.0`), App Router | Framework & static/ISR deploy on Vercel |
| `react` / `react-dom` | `19.3.1` | — | UI runtime |
| `@react-three/fiber` | `9.8.2` | `react >=19 <19.4`, `three >=0.156` | Canvas host for Gaussian-splat portrait only |
| `@react-three/drei` | `10.7.9` | `react ^19`, `@react-three/fiber ^9`, `three >=0.159` | Camera/orbit helpers (and fallback `<Splat>`) |
| `three` | `0.187.0` | — | Core WebGL context for splat only |
| `gsap` | `3.15.1` | Includes `gsap/ScrollTrigger` | Scrubbing `MOVING` sequences, splat orbit, replay transitions |
| `lenis` | `1.3.30` | `lenis/react` (`ReactLenis`) | Smooth scroll, disabled on `prefers-reduced-motion` |

*(Per `BRIEF.md` section 5 as amended: `3d-tiles-renderer` is **not** installed in v1; it is deferred to v2.)*

### Gaussian-Splat Renderer Evaluation & Choice

| Candidate | Latest Version | Last Modified | Formats | Decision |
|---|---|---|---|---|
| **`@sparkjsdev/spark`** | `2.4.0` | `2026-10-20` | `.spz`, `.splat`, `.ply` | **Recommended.** Actively maintained Three.js splat renderer (`three >=0.180.0`), native `.spz` compressed format (~10x smaller than `.ply` for mobile transfer budgets), fast GPU/worker sorting, integrates directly into R3F scenes. |
| `@mkkellogg/gaussian-splats-3d` | `0.4.7` | `2025-01-25` | `.ksplat`, `.splat`, `.ply` | Rejected: stale maintenance (no release since Jan 2025) and no native `.spz`. |
| `gsplat` | `1.2.9` | `2025-07-12` | `.splat`, `.ply` | Rejected: standalone WebGL engine, not Three.js/R3F native. |
| `@react-three/drei` `<Splat>` | `10.7.9` | `2026-12-03` | `.splat` | Backup only if Spark hits a bundler edge case in Next.js 16. |

### Four-Point Homography Choice

| Candidate | Status | Decision |
|---|---|---|
| `perspective-transform` | `1.1.3` (2022) | Rejected: unmaintained, CommonJS, untyped. |
| `homography` | `1.8.1` (2023) | Rejected: heavier dependency for a 4-point planar map. |
| **Custom `lib/pitch/homography.ts`** | ~45 lines TS | **Recommended.** Exact 8x8 linear system (Gaussian elimination with partial pivoting, `h33 = 1`), zero runtime dependencies, `< 1 KB` gzipped, fully unit-tested with Vitest (corner round-trip `< 1e-6 px`, projective interpolation, collinear-point rejection). |

---

## 2. Repo Structure (`~/Projects/matchday-27`)

```text
matchday-27/
├── .gitignore
├── package.json
├── next.config.ts
├── tsconfig.json
├── docs/
│   ├── BRIEF.md
│   ├── CONTENT.md
│   ├── DESIGN_TOKENS.md
│   ├── PITCH.md
│   ├── SHOTLIST.md
│   ├── PLAN.md
│   ├── ref/                     # MoConsulting screenshots + stadium refs
│   └── align/                   # Phase 1+ alignment verification images
├── scripts/
│   ├── compute-pitch.mjs        # Phase 0: 4 corners -> Law 1 geometry JSON
│   └── ingest-footage.mjs       # Phase 1: Earth Studio -> AVIF/WebP/MP4/WebM + manifests
├── public/
│   ├── robots.txt               # Disallow: /
│   ├── footage/                 # Ingested shots + corners.json + manifest.json
│   └── capture/                 # Compressed .spz splat + alpha video clips
├── src/
│   ├── app/
│   │   ├── layout.tsx           # noindex/nofollow, tokens, Lenis, Scorebug, QuickView
│   │   ├── page.tsx             # Continuous matchday scroll driven by section registry
│   │   ├── globals.css          # Tailwind v4 @theme + CSS vars from DESIGN_TOKENS.md
│   │   ├── lab/splat/page.tsx   # Phase 1 isolated splat test route (excluded from prod nav)
│   │   └── dev/align/page.tsx   # Dev-only homography corner picker + live SVG Law 1 preview
│   ├── content/
│   │   └── matchday.ts          # Typed content module mirroring docs/CONTENT.md
│   ├── lib/
│   │   ├── sections/registry.ts # Ordered insertable section registry + clock calculator
│   │   ├── pitch/
│   │   │   ├── law1.ts          # Parametric Law 1 model in centre-mark metres
│   │   │   ├── homography.ts    # 4-point planar homography solver & point projector
│   │   │   └── formation.ts     # 4-3-3 team-perspective coordinates & role mapping
│   │   └── motion/tokens.ts     # Easing curves & ScrollTrigger helpers
│   └── components/
│       ├── chrome/              # Scorebug, ScorebugNav, QuickViewLink, AttributionFooter
│       ├── media/               # ScrubSequencePlayer (MOVING), GraphicStage (GRAPHIC)
│       ├── pitch/               # PitchSvgOverlay, FormationOverlay, PassingMoveOverlay
│       ├── splat/               # SplatPortrait (lazy R3F + Spark), LineupCard
│       └── sections/            # Section renderers 0..8
└── tests/
    ├── clock.test.ts
    ├── pitch.test.ts
    ├── homography.test.ts
    └── formation.test.ts
```

---

## 3. Section Registry Design (Insertable for v2)

Instead of hardcoded indices `0..8`, `src/lib/sections/registry.ts` exports an ordered array of section definitions with stable string IDs (`pre-match`, `team-news`, `team-sheet`, `first-half`, `half-time`, `second-half`, `home-end`, `stoppage-time`, `full-time`).

Each entry specifies:
- `id`: stable slug used for anchor links, scorebug selection, and analytics-free scroll tracking.
- `label`: display name shown in the scorebug (`Pre-match`, `Team news`, etc.).
- `phase`: `'pre_match' | 'first_half' | 'half_time' | 'second_half' | 'stoppage' | 'full_time'`.
- `clockSpec`:
  - `pre_match`: displays kickoff time (`4:40 p.m. EDT`).
  - `first_half`: maps section scroll progress `[0, 1]` to `00:00`..`45:00`, then `45+1` / `45+2` near the end of section 3.
  - `half_time`: displays `HT`.
  - `second_half`: restarts at `45:00` and maps progress across `second-half` + `home-end` to `90:00`.
  - `stoppage`: displays `90+n` (fourth official board).
  - `full_time`: displays `FT`.

Inserting v2's `tactical-cam` between `home-end` and `stoppage-time` requires adding one entry to the registry array; no section indices or clock formulas break.

---

## 4. Footage, Homography & Dev Alignment Data Flow

### `MOVING` shots (`shot-0-prematch`, `shot-5-secondhalf`, `shot-6-homeend`, `shot-8-fulltime`)
1. Raw frames in `/footage/raw/<shot-id>/` -> `scripts/ingest-footage.mjs` -> desktop `1920x1080` AVIF/WebP sequence (scrubbed) or short-GOP MP4/VP9 WebM (passive), plus mobile lighter variant and poster still, plus `public/footage/<shot-id>/manifest.json`.
2. `ScrubSequencePlayer` renders frames onto `<canvas>` synced to GSAP `ScrollTrigger` with priority preloading and `createImageBitmap` off-main-thread decoding where supported; `prefers-reduced-motion` and mobile fallback swap to crossfaded stills or passive video.
3. Carries DOM text only — never pitch graphics.

### `GRAPHIC` shots (`TEST`, `shot-2-teamsheet`, `shot-3a-gripper`, `shot-3b-mukwano`, `shot-3c-localization`)
1. Raw `3840x2160` still -> `scripts/ingest-footage.mjs` -> crisp `3840x2160` (desktop high-DPI) and `1920x1080` / mobile WebP/AVIF stills, keeping burned-in Earth Studio attribution intact.
2. **Dev-only alignment tool (`/dev/align`, disabled/excluded in production builds):**
   - Loads the ingested `GRAPHIC` still in an interactive viewport.
   - Lets Levi either **click the 4 playing-surface corners** (`NW`, `NE`, `SE`, `SW`, zoomed loupe for sub-pixel accuracy) OR **import Earth Studio track-point JSON** if exported.
   - Computes the four-point homography against `surfaceDimensionsM.cornersLocalM` (`docs/PITCH.md`) in real time and overlays the Law 1 SVG pitch lines live so alignment can be checked by eye.
   - Saves `public/footage/<shot-id>/corners.json` (`{ nw: [u, v], ne: [u, v], se: [u, v], sw: [u, v], referenceWidth: 3840, referenceHeight: 2160 }`).
3. **`GraphicStage` runtime component:**
   - Renders the still image and a matching `viewBox="0 0 3840 2160"` `<svg>` overlay inside **one shared wrapper**.
   - Any slow broadcast push-in or pan transforms that single shared wrapper (`transform: scale(...) translate3d(...)`), guaranteeing zero drift between imagery and SVG telestration.

---

## 5. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Mobile transfer > `25 MB` | Fails performance budget | Desktop-only scrubbed sequences; mobile uses compressed passive video/stills and a lighter `.spz` splat. Fail the ingest script if budgets are exceeded. |
| Initial JS > `200 KB` gzipped before 3D | Slow first paint | Dynamic `import()` for `SplatPortrait` (`three` + `@sparkjsdev/spark`), `FloorLocalizationEmbed`, and GSAP plugins only after hero poster is visible. |
| Spec Martin surface corners occluded by stand roof/shadow in steep angles | Homography error | `SHOTLIST.md` enforces high-tactical / elevated angles keeping all 4 corners in frame + optional Earth Studio `NW/NE/SE/SW` track points. |
| `--hatter-green` (`#3B8729`) contrast on white (`4.48:1`) | Fails WCAG AA normal text | Use `--stetson-green` (`#095540`, `8.80:1`) for all normal text on white/stone; use `#3B8729` only with `#000000` ink (`4.68:1`) or large graphics/pitch highlights. |
| Earth Studio approval delay | Blocks Phase 2 real renders | Build Phase 1 against synthetic/test geometry and validate `TEST` still first as soon as access arrives. |

---

## 6. Brief vs. Reality / Open Discrepancies Noted in Phase 0

1. **Fonts (`BRIEF.md` 3.1 vs Phase 1 prompt):** MoConsulting uses system `Helvetica, Arial, sans-serif` (no `next/font`). Keep `Helvetica, Arial, sans-serif` for UI/editorial copy; only introduce `next/font` if desired for a tabular monospace match clock (`--font-mono`).
2. **`--hatter-green` AA contrast (`BRIEF.md` 3.2 vs 5):** `#3B8729` on `#FFFFFF` is `4.48:1` (fails 4.5:1 AA normal text). Documented strict rule in `DESIGN_TOKENS.md`.
3. **Spec Martin width (`BRIEF.md` 6.1):** Gridiron width (`~48.8 m`) fits IFAB Law 1 general width (`45–90 m`) rather than international width (`64–75 m`).
4. **Portfolio internal link discrepancy:** `~/Cheptoyek_Levi_Portfolio/src/content.ts#L341` uses `/projects/floor-level-localization/` while `content.ts#L459` uses `/projects/floor-localization/`. Verify the live portfolio URL before Phase 4 embeds it.
5. **Repo vs. Resume content differences:**
   - Summer 2025: `content.ts` lists **The Salvation Army (IT Intern)**; `refs/resume.pdf` lists **AdventHealth (Enterprise IT Intern)**. Kept `[CONFIRM]`.
   - Minors (`Finance, Civic and Social Responsibility`) and `D3.js` appear in `refs/resume.pdf` but not `content.ts`.
   - Airtel Uganda hours saved: `content.ts` says `10 hours a week`; `resume.pdf` says `22 hrs/week`. Kept `content.ts` per Phase 0 rule.
   - Gripper tests: `pytest --collect-only -q` collected **409** tests (`198` unit passed, `210` integration, `2` model with 1 overlap), vs `400+` in `content.ts` and `401` in `resume.pdf`.

## Shot-design pass — 9 December 2026 (no Phase 1)

- Source render gathered from Downloads, copied into `footage/raw/TOPDOWN/`. Newest `(2)` is a rejected panoramic baseball view; `(1)` is the selected valid overhead football view. All originals remain untouched.
- `PITCH.md`, `SHOTLIST.md`, `SHOT_CARDS.md`, `EARTH_STUDIO.md` replace provisional camera assumptions with image measurements, tested local framing and explicit calibration gates. See `docs/ref/stadium/measurements.json` and `docs/previz/validation.json` for reproducible evidence.
- **OpenStreetMap used for geometry only (ODbL). Nothing from OSM is displayed on the product site.** Source polygon and road data are retained only in the private measurement/authoring materials. Source attribution: © OpenStreetMap contributors, https://www.openstreetmap.org/copyright. The Overpass endpoints did not return the stadium polygon. The public map API supplied way 171896208. No OSM map tiles are displayed. This note is provenance, not a substitute for ODbL obligations if derived geometry is later distributed.
- Standalone `/lab/previz/` is served only by `scripts/serve-previz.py` on loopback. It is outside all product app/public folders; do not copy the lab or raw footage into deployment. No product framework/app was created or changed.
- Reproduce: `.venv/bin/python scripts/measure-stadium.py`; `node scripts/compute-pitch.mjs --file docs/ref/stadium/corners.json > docs/ref/stadium/pitch-geometry.json`; `.venv/bin/python scripts/design-shots.py`; `.venv/bin/python scripts/validate-shots.py`; `.venv/bin/python scripts/write-shot-docs.py`; run local server, then `node scripts/capture-previz.cjs`.
- Local measurement dependencies: NumPy, Pillow, SciPy in repo `.venv`; Playwright in `lab/previz/node_modules`. They are dev-only. Screenshot script uses installed Chrome. Raw binaries, virtual environment and browser temporary data should stay untracked.
- Remaining approvals/checks: actual altitude datum and G, FOV axis, press-box identity, real occlusion, rounded-turf tracing, and 80 s fly-in / 60 s town-pan pacing tradeoffs. The global preview is a schematic and the town preview uses labelled geographic points beyond the source imagery; those appearances still need Earth Studio checks. No ESPs generated without a valid original schema. Do not treat these limits as permission to start Phase 1.
