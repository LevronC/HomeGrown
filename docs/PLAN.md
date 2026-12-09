# Matchday 27: Architecture & Execution Plan

## 1. Library Check (Verified via npm on 2026-12-09)

| Package | Verified Version | Peer / Compatibility Notes | Role |
|---|---|---|---|
| `next` | `16.5.1` | React 19 (`^19.0.0`), App Router | Framework & static/ISR deploy on Vercel |
| `react` / `react-dom` | `19.3.1` | — | UI runtime |
| `@react-three/fiber` | `9.8.2` | `react >=19 <19.4`, `three >=0.156` | Shared procedural stadium scene & splat portrait host |
| `@react-three/drei` | `10.7.9` | `react ^19`, `@react-three/fiber ^9`, `three >=0.159` | Camera/text/environment helpers |
| `three` | `0.187.0` | — | Core WebGL engine |
| `gsap` | `3.15.1` | Includes `gsap/ScrollTrigger` | Scroll-driven camera preset transitions & replay wipes |
| `lenis` | `1.3.30` | `lenis/react` (`ReactLenis`) | Smooth scroll, disabled on `prefers-reduced-motion` |

*(Per `BRIEF.md` section 5 as amended: no Earth Studio pipeline, no four-point homography, and no `3d-tiles-renderer` in v1.)*

### Gaussian-Splat Renderer Evaluation & Choice

| Candidate | Latest Version | Last Modified | Formats | Decision |
|---|---|---|---|---|
| **`@sparkjsdev/spark`** | `2.4.0` | `2026-10-20` | `.spz`, `.splat`, `.ply` | **Recommended.** Actively maintained Three.js splat renderer (`three >=0.180.0`), native `.spz` compressed format (~10x smaller than `.ply`), integrates directly into R3F scenes. |
| `@mkkellogg/gaussian-splats-3d` | `0.4.7` | `2025-01-25` | `.ksplat`, `.splat`, `.ply` | Rejected: stale maintenance and no native `.spz`. |
| `gsplat` | `1.2.9` | `2025-07-12` | `.splat`, `.ply` | Rejected: standalone WebGL engine, not Three.js/R3F native. |
| `@react-three/drei` `<Splat>` | `10.7.9` | `2026-12-03` | `.splat` | Backup only if Spark hits a bundler edge case in Next.js 16. |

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
│   ├── archive/                 # Archived Earth Studio, homography, and georef docs/scripts
│   └── ref/                     # MoConsulting reference screenshots & /lab/type screenshots
├── scripts/
│   └── render-preset-stills.mjs # Renders static fallback still per camera preset from the 3D scene
├── public/
│   ├── robots.txt               # Disallow: /
│   ├── stills/                  # Pre-rendered camera preset stills for reduced motion & no-WebGL
│   └── capture/                 # Compressed .spz splat + alpha video clips
├── src/
│   ├── app/
│   │   ├── layout.tsx           # noindex/nofollow, tokens, Lenis, Scorebug, QuickView
│   │   ├── page.tsx             # Matchday scroll driven by section registry
│   │   ├── globals.css          # Tailwind v4 @theme + CSS vars from DESIGN_TOKENS.md
│   │   ├── lab/type/page.tsx    # Phase 1 step 1 dev-only typography comparison
│   │   └── lab/splat/page.tsx   # Phase 1 dev-only splat renderer harness
│   ├── content/
│   │   └── matchday.ts          # Typed content module mirroring docs/CONTENT.md
│   ├── lib/
│   │   ├── sections/registry.ts # Ordered insertable section registry + clock calculator
│   │   ├── pitch/
│   │   │   ├── law1.ts          # Parametric 105 x 68 m Law 1 model in centre-mark metres
│   │   │   └── formation.ts     # 4-3-3 team-perspective coordinates & role mapping
│   │   ├── stadium/
│   │   │   └── presets.ts       # Broadcast camera presets (position, target, fov, replayOnly)
│   │   └── motion/tokens.ts     # Easing curves & ScrollTrigger helpers
│   └── components/
│       ├── chrome/              # Scorebug, ScorebugNav, QuickViewLink, AttributionFooter
│       ├── stadium/             # StadiumScene, PitchMesh, Stands, Floodlights, CameraRig, StillFallback
│       ├── overlays/            # InSceneFormation, InScenePassingMove, LineupCard
│       ├── splat/               # SplatPortrait (lazy R3F + Spark)
│       └── sections/            # Section renderers 0..8
└── tests/
    ├── clock.test.ts
    ├── pitch.test.ts
    ├── formation.test.ts
    └── presets.test.ts
```

---

## 3. Section Registry Design (Insertable for v2)

`src/lib/sections/registry.ts` exports an ordered array of section definitions with stable string IDs (`pre-match`, `team-news`, `team-sheet`, `first-half`, `half-time`, `second-half`, `home-end`, `stoppage-time`, `full-time`).

Each entry specifies:
- `id`: stable slug for anchor links, scorebug navigation, and scroll triggers.
- `label`: display name shown in the scorebug.
- `phase`: `'pre_match' | 'first_half' | 'half_time' | 'second_half' | 'stoppage' | 'full_time'`.
- `presetId`: default camera preset from `SHOTLIST.md`.
- `clockSpec`:
  - `pre_match`: displays `"KO 4:40 PM"` during sections 0 to 2.
  - `first_half`: maps section scroll progress `[0, 1]` to `0:00`..`45:00`, then `45+1` / `45+2` before half-time.
  - `half_time`: displays `"HT"`.
  - `second_half`: restarts at `45:00` and maps progress across `second-half` + `home-end` to `90:00`.
  - `stoppage`: displays `"90+n"`.
  - `full_time`: displays `"FT"`.

Inserting v2's `tactical-cam` between `home-end` and `stoppage-time` requires adding one entry to the registry array without renumbering any code.

---

## 4. Shared R3F Stadium, Overlays & Fallback Data Flow

1. **One shared R3F `<Canvas>`** sits fixed behind the scroll container (`pointer-events: none` on passive scroll; interactive controls only when explicitly triggered).
2. **Stadium geometry:**
   - `105 x 68 m` Law 1 pitch (`law1.ts`) with `12 cm` crisp white markings, `7.32 x 2.44 m` goals with nets, and procedural mowing-stripe turf + apron (`115 x 78 m`).
   - West main stand with central press box, East stand, clean end walls, and four corner floodlight towers — low draw calls, instanced/merged static geometry, plus a `mobile` detail tier (no shadows / lower geometry density).
   - One directional sun at the kickoff angle (`elev 24.7°`, `az 238.9°`, WSW) with soft shadows and subtle matte ambient/hemisphere fill (`BRIEF.md` 3.5).
3. **In-scene overlays:**
   - **Formation board (`4-3-3`):** 3D markers and crisp HTML/SDF labels directly on the `105 x 68 m` pitch (`own goal` at `+Z`, attacking `-Z`, right-sided players at `+X`), with `27` in `RCM`, `React + Next.js` in `RW`, and `D3.js` on the bench.
   - **Passing-move component:** ordered nodes pinned to pitch coordinates with animated 3D arcs and crisp labels; guaranteed aligned from every camera preset (`main`, `high-tactical`, `reverse`, `behind-goal`).
4. **Camera rig & preset still fallback:**
   - GSAP `ScrollTrigger` interpolates between named presets in `src/lib/stadium/presets.ts`.
   - `scripts/render-preset-stills.mjs` uses Playwright against the live scene to save one still per camera preset into `public/stills/`. When `prefers-reduced-motion` is active or WebGL is unavailable/disabled, the shell crossfades those pre-rendered stills with zero WebGL overhead.

---

## 5. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Mobile FPS < 30 or initial JS > 200 KB before 3D | Fails performance budget | Dynamic `import()` for R3F stadium & `@sparkjsdev/spark`; lower-detail mobile tier (reduced shadow map / DPR cap `1.5`); fallback stills when WebGL/GPU is constrained. |
| Label legibility in perspective 3D views | Hard to read on mobile | Project 3D anchor points cleanly or use crisp high-DPI SDF/DOM labels with `clamp()` sizing and high contrast on dark/green backing pills. |
| `--hatter-green` (`#3B8729`) contrast on white (`4.48:1`) | Fails WCAG AA normal text | Use `--stetson-green` (`#095540`, `8.80:1`) for all text and links on light backgrounds; keep `--hatter-green` for pitch highlights, graphics, and fills behind `#000000` ink (`4.68:1`). |
| Unresolved `[CONFIRM]` copy items | Placeholder text in production | Keep explicit `[CONFIRM]` flags in `CONTENT.md` and `matchday.ts` until Levi resolves them prior to Phase 4. |
