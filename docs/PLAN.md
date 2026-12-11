# Matchday 27: Architecture & Execution Plan

## Section 0 real imagery: checkpoint 1 (2026-12-10, pending approval)

Branch: `section0-real`, based on `phase-3-review` at `406baa7`. No implementation or BRIEF edits at this checkpoint.

### Sources and reuse

- [USGSImageryOnly service metadata](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer): EPSG:3857, 256 px tiles, MIXED encoding. Small scales use NASA Blue Marble and Landsat; CONUS local imagery is predominantly USDA NAIP. The service explicitly describes CONUS downloadable orthoimagery as public domain. [USGS reuse policy](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) distinguishes public-domain USGS data from third-party copyrighted material; do not assume every global tile is unrestricted. Alaska SPOT is expressly restricted. Limit detailed tiles to the Florida path; verify low-zoom provenance before bundling.
- [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/): NASA makes the imagery freely available to the public. Use NASA imagery for global coverage; do not redistribute restricted regional imagery.
- [USDA NAIP public-domain statement](https://www.fsa.usda.gov/Internet/FSA_Notice/ap_26.pdf), page 1; corroborated by the [NAIP dataset public-domain licence](https://catalog.data.gov/dataset/national-agriculture-imagery-program-naip-imagery). Record the local imagery vintage when inspected; do not imply a current live photo.
- [Census TIGER/Line legal documentation](https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2023/TGRSHP2023_TechDoc.pdf), section 1: US Government data have no copyright protection. Simplified outputs must be identified as derived, not official Census products. Use a single release for Florida state, Volusia County and DeLand incorporated-place boundaries, recording release, GEOIDs, source URLs and simplification tolerance alongside the small GeoJSON files.
- Required footer: "Imagery: USGS The National Map (NASA Blue Marble, USDA NAIP). Boundaries: US Census Bureau." Record Landsat's contribution in provenance too.

### Preliminary transfer budget (decimal MB, estimates, not gate results)

Four polite metadata/sample requests returned: z0 `0/0/0`, 24,379 bytes JPEG; z12 `12/1702/1122`, 22,706 bytes JPEG; z16 `16/27243/17967`, 27,138 bytes JPEG; z17 `17/54487/35935`, HTTP 404. No tiles saved. The service advertises maximum useful scale 1:9,028 (z16), even though its tile scheme lists z0 through z23. Plan to overzoom z16 on desktop and z15 on mobile. At latitude 29.0201, z16 is about 2.09 ground metres per source pixel; z15 about 4.18. The final stadium photo will be visibly limited in detail. Do not promise native z18 imagery from this endpoint.

| Breakpoint | Proposed maximum source tile zoom | Estimated unique path tiles | Estimated tile MB at 30 KB/tile | Reserve for section 0 code, boundaries, poster and baked aerial | Estimated section 0 total |
|---|---|---|---|---|---|
| 1440 x 900 | 16 | 300 to 400 | 9.0 to 12.0 | 2.0 MB | 11.0 to 14.0 MB, under 15 MB target |
| 390 x 844 | 15 | 140 to 180 | 4.2 to 5.4 | 2.0 MB | 6.2 to 7.4 MB, under 8 MB target |

Counts are planning allowances, not a computed camera-path manifest. After approval, trace the actual MapLibre tile cover over the entire descent at both widths, include parent tiles and edge coverage, deduplicate, and report actual bytes. Explicitly control raster LOD and DPR to avoid retina multiplying requests. Budget checks must count all cold-cache section 0 transfers, not just tiles. The still-only route loads stage stills instead of map/stadium WebGL code and tiles; measure it separately.

Downloader plan: only manifest tiles into `public/tiles/usgs/{z}/{y}/{x}.jpg`; one request at a time, at least 250 ms spacing, identifying User-Agent, Retry-After/backoff, validated resumable files, and an initial 600-tile union cap. Abort on count/byte overflow or invalid/missing imagery, never silently substitute blank tiles. Inspect MIXED responses and encode valid JPEG where needed. Reconcile the estimate with measured cover before a full download.

### Implementation constraints after approval

MapLibre v5+ globe with scroll-driven jumpTo; Kween, arc, Florida, Volusia County, DeLand, Spec Martin, then assembly. Keep caption reading windows while camera motion continues. Real field centre and bearing must be measured from the photo, not assumed from the approximate BRIEF coordinates. One photo-to-R3F alignment iteration only; if it fails visual and numerical checks, use the authorized hard broadcast cut and report it. Release the map context after handover and handle reverse scrolling without leaking contexts. Preserve all standing and requested new gates. No Phase 4 or push.

## Section 0 final aerial (approved 2026-12-10)

The National Map Access API returned no downloadable HRO or NAIP image at this coordinate, and its NAIP image service timed out. The stadium frame uses the original USDA NAIP scene instead.

| | |
|---|---|
| Scene | `fl_m_2908162_se_17_030_20251030` |
| Acquired | 30 October 2025 |
| Native resolution | 0.30 m |
| CRS | EPSG:26917 (NAD83 / UTM zone 17N), reprojected to Web Mercator for the crop |
| Licence | USDA NAIP, public domain |
| Host | Microsoft Planetary Computer public STAC, anonymous read, no account and no API key |
| Source GeoTIFF | `https://naipeuwest.blob.core.windows.net/naip/v002/fl/2025/fl_030cm_2025/29081/m_2908162_se_17_030_20251030.tif` |
| STAC item | `https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/fl_m_2908162_se_17_030_20251030` |
| Committed file | `public/aerial/spec-martin.jpg` (720 m square, north-up). The source GeoTIFF is gitignored. |

Measured on that crop: field centre `-81.300012, 29.020078` (about 2.7 m from the brief's approximate point). Long-axis bearing `2.61°` clockwise from true north. The larger stand is on the west sideline. At 1x device pixel ratio the final frame is 0.32 m per CSS pixel on a 1440-wide viewport (0.94x the native pixel, a slight downscale) and 0.40 m per CSS pixel at 390 wide (0.75x). Both stay under 1.5x upscaling.

Footer: "Imagery: USGS The National Map (NASA Blue Marble, USDA NAIP). Sentinel-2 cloudless by EOX (contains modified Copernicus Sentinel data). Boundaries: US Census Bureau."

## Section 0 Kween opening (approved 2026-12-10)

District-scale opening over Kween District, then one continuous pull-out to the globe. The frame's shorter side is 18 km at the start and is never closer than 15 km while the camera is over Cheminy. The marker stays on the rounded point `1.41° N, 34.58° E`. No label on a building.

| | |
|---|---|
| Mosaic | EOX Sentinel-2 cloudless 2024 (`s2cloudless-2024_3857`) |
| Tiles | `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg` |
| Licence | CC BY 4.0 |
| Credit | Sentinel-2 cloudless by EOX (contains modified Copernicus Sentinel data 2024) |
| Committed files | Six feathered WebPs with alpha, three per breakpoint: `public/aerial/kween-{1440,390}.webp` (district, z12 source tiles), `kween-wide-{1440,390}.webp` (z10), `kween-ultra-{1440,390}.webp` (z8 desktop, z7 mobile). Same mosaic, licence and credit; metadata in `public/aerial/kween.json`. Source tiles stay in `.cache/eox`. |

Native Sentinel-2 resolution is 10 m. The plates are resampled near the on-screen scale of each opening frame so the first paint is not an upscale. Only the file for the current breakpoint is loaded with the hero. Measured files: 226 KB desktop, 69 KB mobile. Cold-cache section 0 transfer after adding them: 14.11 MB desktop, 7.18 MB mobile.

Pull-out plates (revised 2026-12-10, final iteration). All are centred on the same rounded point. Layer order is district, wide, ultra, then globe tiles.

| | Desktop | Mobile |
|---|---|---|
| District | 20.0 m/px, 223 KB | 46.1 m/px, 65 KB |
| Wide | 240 x 150 km, 187.5 m/px, 192 KB | 160 x 280 km, 285.7 m/px, 96 KB |
| Ultra | 1500 x 937.5 km, 961.5 m/px, 139 KB | 1500 x 2600 km, 2362 m/px, 68 KB |
| Handover zooms | 8.705, 6.347, 4.000 | 8.097, 5.050, 2.000 |

- **Handovers.** A plate hides (MapLibre `minzoom`) at `zoomForMpp(lat, next.sourceMpp)`, where the layer beneath is at least as sharp on screen (`src/lib/descent/plates.ts`, unit-tested). Globe tiles at Kween stop at z5 (desktop) and z3 (mobile).
- **Feather.** It's baked into the alpha (smoothstep over 10% of each dimension; 8% for the district plate, so the opening frame stays opaque). WebP with alpha beat or matched JPEG at equal bytes on five of six plates and carries the feather for free.
- **Copies.** MapLibre image and canvas sources aren't mipmapped. Each plate gets 1/2, 1/4 (and 1/8 where needed) copies made in the browser by canvas halving, with no extra download. Each copy covers a zoom band in which it's shrunk at most 2×.
- **Loading.** Hero first, read by the map from a blob URL with no second request; then the wide plate, then the ultra plate.
- **Transfer.** Cold-cache section 0 transfer: 14.52 MB desktop, 7.37 MB mobile.
- **Status.** The result is not clean: see `docs/slice/v4/PULLOUT.md` for the remaining colour mismatch between the ultra plate and Blue Marble.
- **Tile script.** It retries transient failures with backoff, writes its cache atomically so an interrupted run resumes, fetches only tiles inside the frames, and sends a generic user agent with no personal contact details.

### Transition checks: readPixels vs screenshots

`npm run check:transitions` reads WebGL pixels with `readPixels`. That only works for a context created with `preserveDrawingBuffer`, which means the map (always) and the stadium only in the `NEXT_PUBLIC_PRESERVE_BUFFER=1` test build. On the normal production build the stadium reads back 100% black after compositing. Those were the 52 "blank black frame" failures at t >= 0.861. Page screenshots of the same 52 steps on the normal build all show the stadium: black share at most 1.0%, paper share at most 20.5% (`docs/slice/v4/handover-normal-{1440,390}.jpg`).

The check now takes a page screenshot (the composited output) at every step and applies the paper-only and blank checks to it on every build. It also checks that the stadium canvas is the visible full-screen renderer after the handover. The readPixels checks count only when the renderer reports a preserved buffer. Results are written to `transitions.json` for the test-flag build and `transitions-normal.json` for the normal build. Both builds must report 0 failures.

USGS path tiles stay the descent imagery. Tiles whose near-black pixels were checked against the source had no alpha; that darkness is water in the opaque imagery, not a no-data hole. The repair script is idempotent and a second run fetches nothing.

## Conventions (Phase 4 onwards)

- **In-scene labels use the single label layer. No drei `<Html>` per label.** Any text or pill pinned to a point in the stadium scene (formation, passing move, and every Phase 4+ overlay) is built from `src/components/overlays/sceneLabels.tsx`:
  - a `<LabelAnchor id position>` inside `<Canvas>` marks the point;
  - a `<SceneLabel id distanceFactor>` holds the markup, rendered as ordinary DOM in the label layer that `StadiumCanvas` draws over the canvas (`[data-scene-labels]`);
  - the one `<LabelProjector>` inside the Canvas positions every label each frame.

  Share one visibility hook between the scene part and the DOM part so anchor and label appear together (see `InSceneFormation.tsx`). **Why:** drei `<Html>` creates a ReactDOM root per label and unmounts it synchronously inside the R3F commit. Under React 19 this logged "Attempted to synchronously unmount a root while React was already rendering", crashed with `removeChild ... not a child of this node`, and dropped labels (fixed in `8cd2763`). The projection, scale and z-index match drei's `<Html center distanceFactor>` and are unit-tested in `tests/scene-labels.test.ts`.
- **Shadow maps:** request `PCFShadowMap` explicitly (`shadows="percentage"` on the R3F `<Canvas>`). `shadows={true}` asks for `PCFSoftShadowMap`, which three r187 has removed: it swaps in PCF with a console warning. The swap was verified pixel-identical on the aerial handover and the team sheet.

## Phase 4, section 3: First half (2026-12-10)

Branch `phase-4-match` from `main` at `06f27f0`. Systems added, each an extension of an existing one:

- **Section shots** (`registry.ts` `shots`, `cameraShots.ts`): live and replay beats inside a section, each a marker element `#shot-<id>` with the section entry window. The camera rig resolves them in order. Live beats are `main` only; replays use a second preset; the east `reverse` angle appears only in a replay and is labelled "Reverse-angle replay". Tested in `tests/first-half.test.ts`.
- **Replay wipe latch** (`wipeLatch.ts`, `ReplayWipe.tsx`): cuts into and out of replays happen under a 280 ms full-frame wipe. The scroll sets the target shot; the latch moves to it only at full cover, and the camera, telestration and broadcast graphics all read the latch. `check:transitions` logs every cut's coverage.
- **Live pan** (`passingMove.ts`): in live play the main camera pans its look-at with the ball. That keeps the ball in frame at 390 without the 75 degree widened lens. Portrait frames were added for `main` (tighter lens), `high-tactical` and `reverse` (higher, same side), per BRIEF 6.5.
- **Telestration** (`Telestration.tsx`, which replaces `InScenePassingMove`): the moves come from `src/content/firstHalf.ts` (CONTENT.md wording). In replay the frame freezes, the pen draws each pass with eased timing and caps its speed (a jump straight to a finished replay still draws, over 1.6 s), each node's ring pops, and its label rises out of a mask. Labels go through the single label layer: the anchor's `userData.labelState` is mirrored to `data-state`, and anchors in hidden groups hide their labels. Labels are fixed screen size. On phones the pitch shows step numbers and a numbered key names each step as the pen reaches it.
- **Clock keyframes** (`clock.ts` `formatClockFromMarks`, `data-clock-*` in the page): 0:00 at the kickoff; each moment's minute runs from its live cut to its replay cut (12', 31', 39'); 45:00 at the fourth official's board, then 45+1, 45+2, then HT. Measured from the layout on every ScrollTrigger refresh.
- **Still route follows the shot** (`ShotStill.tsx`): with reduced motion or no WebGL, the still for the shot on screen crossfades in. Replays use pre-rendered telestration stills (`public/stills/moves/`, lines only) with DOM labels placed through `projectOntoCoverStill`. Previously the still route showed `aerial.png` for every section after section 0.
- **[CONFIRM] handling:** `<Confirm note>` renders a visible dashed placeholder (dev and production alike). `npm run check:content` renders a production build at both widths, with and without reduced motion, and fails if any [CONFIRM] renders. Section 3 has none.
- **Fixed on the way:** the section 0 caption scrim was `position: fixed` and darkened the bottom 40% of every later section. It is now scoped to section 0.

Gate additions: `npm run check:transitions` now runs `scripts/check-match-transitions.mjs` after the descent check. It covers the section 3 step-through (frames, camera grammar, graphics, wipe coverage, clock), settled replay labels (count, in viewport, no overlap, phone key in sync), jump safety (scorebug links, reload mid-replay, resizing across 768 px, no console errors) and the reduced-motion still route. Captures: `node scripts/capture-match.mjs first-half` writes to `docs/match/`.

## Phase 4, section 3 review fixes and sections 4 to 8 (2026-12-11)

Review fixes:
1. Floor-Level Localization moved to 39'. The clock never freezes: it runs through every replay and copy beat into 45:00, then +2 on the board, 45+1, 45+2, HT.
2. Near-side foreground: plain pitch-side boards (Stetson green and white, no logos) 2.6 m beyond each touchline, with a walkway behind them (`StandsAndLights`). `main` moved to a gantry under the west roof, `(-50.5, 10.4, 0)` to `(-13.3, 0, 0)` at FOV 40, so the frame's bottom edge cuts the near-side boards just beyond the touchline. Raising it further brings the roof's underside into the frame; that is the limit. The live pan now turns toward the ball's bearing (`panTargetTo`) and is 50% on wide screens.
3. Portrait replays: shots take a `portraitPreset`. All three replays use `behind-goal-south` on portrait screens; 1440 keeps `high-tactical`, `reverse` (Mukwano) and `behind-goal-south`. The replay bug names the preset on screen (`REPLAY_LABELS`). `currentShot` now resolves at the real viewport aspect.
4. Simulator embed shield: "Click to interact". Pointer events reach the frame only after a click, tap, Enter or Space on the shield. Moving the pointer out of the panel, Esc (while focus is on the page), tapping elsewhere, focus leaving, or "Done" hands control back. Esc pressed while focus is inside the cross-origin frame never reaches the page, so "Done" is the keyboard way out.
5. Mukwano fact check: verified. `refs/Mukwano-/packages/api/prisma/migrations/20261206120000_ledger_append_only_trigger/migration.sql` installs BEFORE UPDATE and BEFORE DELETE triggers on `ledger_entries` that raise an exception. The result line stays.
6. The first telestration label waits for the pen (`FIRST_NODE_AT`), so it rises in like the others. Stills were re-rendered, plus portrait stills per preset (`<preset>-390.webp`), which the still route uses on portrait screens.

Sections 4 to 8, built from the existing systems: registry sections, presets, scrub transitions, page clock keyframes, panels, reveals, the board, the still route.
- **4 Half-time:** new `half-time` preset, high and still over the empty pitch (portrait from behind the south goal). One quiet editorial panel. HT throughout. Copy `[CONFIRM]`.
- **5 Second half:** the clock restarts at 45:00 (keyframe at the section top) and runs to 68:00. Transfer graphics over `aerial`: first club (Airtel Uganda), the transfer to Stetson, the first team (Honors), and loans (The Salvation Army, AdventHealth). Impact lines only. Compact blocks follow: Also played for, Honours, Armband, with a back-view No. 27 shirt and the armband on the left arm (`ArmbandShirt`, tested).
- **6 Home end:** new `home-end` preset (east touchline, looking at the home stand; replayOnly). The supporters are a card display in Stetson green and white (`Supporters.tsx`: one alpha-tested quad on the tier line, no figures). It goes up row by row with the section and stays up. HHI with `hhi2001.org`, RAAO, and Bonner `[CONFIRM]`; tone line `[CONFIRM]`. The clock runs 68:00 to 90:00.
- **7 Stoppage time:** the board reads 2H +3; clock 90:00, then 90+1 to 90+3 (`data-clock-base=90`). Content `[CONFIRM]`.
- **8 Full time:** dusk. `MatchLighting` moves the sun to `DUSK_SUN_POSITION` and warms it, dims the sky light and the paper. The four floodlights are spot lights that come up tower by tower, with emissive lamp faces and no bloom. FT on the scorebug. The copy line, email with a copy button, LinkedIn, GitHub, resume PDF, Quick view. The footer credits USGS (Blue Marble, Landsat, NAIP), EOX Sentinel-2 cloudless with Copernicus, and Census TIGER/Line, and says "Built by Levi Cheptoyek."
- **Jump safety fix:** loading or reloading straight into a section left the scorebug on "Pre-match" until the first scroll. The section trigger now takes the viewport centre on every refresh.

Gates: `check-match-transitions.mjs` part 5 covers sections 4 to 8 at 1440 and 390:
- frames, and the clock order (HT, 45:00 restart, monotonic to 90:00, 90+1 to 90+3, FT)
- the settled camera per section, and dusk only at full time with part-way floodlight levels
- the email copy button and the footer credits
- jumps between sections, reload mid-section, and resizing across 768 px at full time
- the embed shield, and the reduced-motion stills

`check:content` credits each `[CONFIRM]` to its section. Captures: `node scripts/capture-match.mjs <section>` for `first-half`, `half-time`, `second-half`, `home-end`, `stoppage-time` and `full-time`.

## Phase 4: final copy and weak-spot fixes (2026-12-11)

- **Final copy** (Levi, stated 2026-12-11; recorded in CONTENT.md): half-time paragraph (family heritage included), home end subline, HHI lead line, RAAO line, Bonner line, stoppage-time items and closing line, "Transfer history." Zero `[CONFIRM]`; `check:content` passes.
- **Pitch-side boards** have their own material with a modest emissive lift (lit panels, as real boards are). Near-side white panels measure about (210, 208, 206), the same as the far side, down from about 168 grey; nothing else in the scene changed.
- **Section 5 portrait:** new `second-half` preset. Its landscape frame equals `aerial`; the portrait frame is high over the south end with the top edge on the north end wall, so the pitch fills the phone. `aerial` itself is unchanged because the section 0 handover depends on it.
- **Portrait stills:** `PORTRAIT_STILL_PRESETS` (`src/lib/stadium/stills.ts`) lists the presets a phone can show. Only those have `-390.webp` stills; any other preset falls back to its landscape still. The broken or unreachable ones (globe-elgon, both 18yd, high-tactical, behind-goal-north, reverse) are deleted. A test checks the list covers every reachable preset and matches the files.
- **Dusk paper:** `--paper` (globals.css) sits behind the canvas and the still route. `DuskPaper` drives it from the full-time entry with the same sRGB mix the scene's background and fog use (`src/lib/stadium/paper.ts`). Panels stay white; a test checks black, muted and green text hold AA on the paper at every step. `check:transitions` checks the paper at each section.
- **`npm run check:copy`** (`scripts/check-copy.mjs`): BRIEF 3.3 over all rendered copy (text nodes including screen-reader text, aria-label, alt, title, page title and description) at 1440 and 390, with and without reduced motion. It flags dashes, banned words, emoji, and "→" outside figures. `CHECK_COPY_SELFTEST=1` plants banned copy to prove the check catches it.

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
│       ├── overlays/            # InSceneFormation, Telestration, LineupCard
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
   - One directional sun at the kickoff angle (`elev 24.7°`, `az 238.9°`, WSW) with PCF shadows (`shadow-radius` 3, desktop only) and subtle matte ambient/hemisphere fill (`BRIEF.md` 3.5).
3. **In-scene overlays** (labels through the single label layer; see Conventions):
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

## Phase 5: polish and final checks (2026-12-11)

Branch `phase-5-polish` from `phase-4-match` (1ad3b0e). v1 complete.

1. **Notes.** No device notes were supplied. Stand-in: headless Chromium (Metal ANGLE) at `?debug=1`, scrolling steadily for 4 s through each moment (`npm run measure:fps`, `docs/final/fps.json`). These are not real devices. Globe, Gripper replay and full time: 60 fps at 1440, and 60 fps at 390 under 4x CPU throttling, p95 frame 16.8 ms, no frame over 50 ms.
2. **Kween ultra plate colour-matched to Blue Marble.** Ultra-to-globe step vs control went from +17.3% to +1.0% (1440) and from +13.3% to -0.3% (390). See `docs/slice/v4/PULLOUT.md` (v3).
3. **Portrait.** `capture/photo/levi.jpg` is still the suit headshot; not re-run. The alt text now says "Portrait of Levi Cheptoyek" instead of claiming a kit photo.
4. **Half-time drift.** `src/lib/stadium/drift.ts`: yaw ±1.5° over 48 s plus a ±0.6% dolly over 37 s, easing in and out with the preset, applied to the rendered camera only. Parked at half-time the frame changes by 0.3 to 2.5 grey levels per 2 s; the second-half control is 0.
5. **Motion.** See DESIGN_TOKENS 6. Two curves only, token durations, enforced by `tests/motion.test.ts`. Removed: the lineup and transfer wipes (wipes are for replays) and the telestration ring pop.
6. **Performance** (`npm run measure:transfer`, `docs/final/transfer.json`). Initial JS before the 3D: 174 KB gzipped (was 490 KB). Fixes: three.js no longer reaches the first-load bundle (`DuskPaper` imported `MatchLighting`; the DOM chrome now reads `shotDescriptor.ts` and the three-free `coverStill.ts`), and GSAP ScrollTrigger is replaced by `src/lib/scroll/triggers.ts` (same position syntax, no pinning was used), with Lenis on its own rAF. Section 0, measured as when its budgets were set: 14.51 MB desktop (budget 15), 7.35 MB mobile (budget 8). Full cold mobile scroll: 8.37 MB (budget 25). Per section (mobile): pre-match 8.24 MB (includes the 3D bundle, which loads during the handover), team news 0.01, first half 0.12, all later sections 0 (the stadium is procedural and already loaded).
7. **Accessibility.** Fixed: the scorebug is in the tab order from the top of the page (shown while it holds focus) inside a `nav "Matchday sections"` landmark; keyboard activation of the embed shield can no longer drop focus to the body (Done takes it when the frame cannot); team-sheet line columns no longer create four region landmarks; stat units read with a space ("12 min"); portrait alt text corrected. Found by the final captures and now asserted by `check:transitions`: at the end of the page on a phone the full-time card sat under the scorebug (pre-existing).
8. **Football audit (BRIEF 6).** All pass; see the Phase 5 report. Notes: the home-end crowd shot is from the East side but carries no play; the tight preset has no ball carrier to follow in stoppage time.
9. **Attribution and privacy.** Footer now also names the EOX licence (CC BY 4.0) and s2maps.eu, and the NAIP stadium aerial separately. Cheminy is `[34.58, 1.41]` in code and history; the only finer coordinates nearby are archived Earth Studio camera-path samples around Mount Elgon. `X-Robots-Tag: noindex, nofollow, noarchive` on every path, meta robots `noindex, nofollow`, `robots.txt` disallows all, no sitemap, no analytics, no keys or local paths in `.next/static`; `/lab/*` returns 404 in production.
10. **Finishing touches.** `src/app/icon.svg`, `favicon.ico` and `apple-icon.png` (`npm run icons`): "27" in white on Stetson green, drawn as paths. Title "Matchday 27 · Levi Cheptoyek". No social preview. `README.md`.
11. **Final captures** (`node scripts/capture-final.mjs`): `docs/final/stills/` (every section at 1440 and 390), `contact-1440.jpg`, `contact-390.jpg`, `full-scroll-1440.mp4`, `full-scroll-390.mp4` (61.5 s each, 60 s of scroll).
