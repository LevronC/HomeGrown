# Matchday 27

[Live portfolio](https://homegrown-levi-33fe.vercel.app/) · [Recruiter Quick View](https://homegrown-levi-33fe.vercel.app/#quick) · [Résumé (PDF)](https://homegrown-levi-33fe.vercel.app/resume.pdf)

The default view opens at midfield with Levi Cheptoyek, No. 27. Explore six zones or take the guided tour. Keys 1–6 open zones, Esc returns to the pitch, K shoots, C opens the local coach, M opens the menu, N changes lighting and Q opens the one-page programme. Try `/#projects/mukwano` for the substitution replay. Run `node scripts/check-explore.mjs` against the dev server to test desktop and phone navigation.

From Explore pitch, choose DeLand view to see the surrounding streets. Use ← and → to cycle between the aerial (`/#field/deland`), west gate (`/#field/west`) and south gate (`/#field/south`). Zoom in with the wheel, pinch or + to see the parking bays or ticket windows. Drag to orbit and press Esc to return to the pitch.

Anyone with the live link can visit without signing in. The site still requests exclusion from search results through robots.txt, page metadata and the X-Robots-Tag header.

The standing brief is `docs/BRIEF.md`. The build plan and conventions are in `docs/PLAN.md`, the camera presets in `docs/SHOTLIST.md`, the copy and its sources in `docs/CONTENT.md`, and the design tokens in `docs/DESIGN_TOKENS.md`.

## Stack

Next.js 16 (App Router), TypeScript strict, Tailwind CSS 4, React Three Fiber 9 with drei and three.js 0.187 for the stadium, MapLibre GL 5 for the section 0 globe, Lenis for smooth scroll, Spark for the splat harness, and Vitest and Playwright for tests and checks. The stadium is procedural. The player uses a local GLB and retargeted motion data, with credits in [the media notes](docs/matchday-media.md).

## Run it

Node 22 or later (developed on Node 26).

```sh
npm install
npx playwright install chromium   # for the checks and capture scripts
npm run dev                        # http://localhost:3000
```

Production build:

```sh
npm run build
npx next start -p 3111
```

Useful URL parameters: `?debug=1` (frame-rate overlay), `?preset=<id>` (hold one camera preset, for stills), `?tonemap=aces`.

The stadium respects reduced motion. Browsers without WebGL 2 open Quick View automatically.

For the current stadium and Quick View, run `node scripts/check-explore.mjs`, `node scripts/check-quick.mjs` and `node scripts/check-navigation.mjs`. Set `BASE_URL` to test a different host.

## Gates

Run these before every commit. The checks run against a production server on port 3111 (`npx next start -p 3111` after `npm run build`); lint, types, tests and the build don't need it.

| Gate | Command | Passes when |
|---|---|---|
| Lint | `npm run lint` | No errors |
| Types | `npx tsc --noEmit` | No errors |
| Unit tests | `npm test` | All pass |
| Build | `npm run build` | Builds |
| Transitions | `npm run check:transitions` | 0 failures, on the normal build and on a build with `NEXT_PUBLIC_PRESERVE_BUFFER=1` |
| Content | `npm run check:content` | Every on-screen fact traces to a source; no `[CONFIRM]` left |
| Copy | `npm run check:copy` | No banned words, dashes, emoji or decorative arrows (BRIEF 3.3) |
| Accessibility | `npx lighthouse http://127.0.0.1:3111/ --only-categories=accessibility` (mobile, and again with `--preset=desktop`) | 100 on both |

`check:transitions` covers the section 0 descent and handover (no globe and stadium in one frame, no transparent geometry), then sections 3 to 8: live hard cuts, replay wipes, the match clock, jumps, reload, resize, the embed shield, the copy button, the footer credits and the reduced-motion stills.

Measurements (not pass/fail gates; the budgets are in BRIEF 5):

- `npm run measure:transfer`: cold-cache transfer for a full scroll, per section (mobile budget 25 MB); section 0 against its 15 MB desktop and 8 MB mobile budgets; and the initial JS before the 3D loads (budget 200 KB gzipped). Writes `docs/final/transfer.json`.
- `npm run measure:fps`: headless frame rate at the globe, the Gripper replay and full time. A regression signal only, not a substitute for real devices. Writes `docs/final/fps.json`.

After running the checks, restore the files they regenerate: `git checkout -- docs/slice/v4 tsconfig.tsbuildinfo`.

## Data sources and licences

| Used for | Source | Licence |
|---|---|---|
| Globe and Florida descent tiles (`public/tiles/usgs`) | USGS The National Map, USGSImageryOnly basemap: NASA Blue Marble and Landsat at small scales, USDA NAIP in the US | Public domain (US Government works) |
| Stadium aerial (`public/aerial/spec-martin.jpg`) | USDA NAIP, acquisition `m_2908162_se_17_030_20251030` (2025-10-30), read from the Microsoft Planetary Computer public mirror | Public domain |
| DeLand surroundings (`public/aerial/deland.webp`) | USGS The National Map, composed from the bundled zoom-16 tiles with `node scripts/prepare-deland.mjs` | Public domain |
| Paving and ground (`public/surfaces`) | [Asphalt 02](https://polyhaven.com/a/asphalt_02) by Rob Tuytel, [Rough Concrete](https://polyhaven.com/a/rough_concrete) by Dimitrios Savva and [Leafy Grass](https://polyhaven.com/a/leafy_grass) by Charlotte Baglioni | [CC0](https://polyhaven.com/license) |
| Exterior lighting and reflections (`public/surfaces`) | [Park Parking](https://polyhaven.com/a/park_parking) by Andreas Mischok and [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal and Jarod Guest | [CC0](https://polyhaven.com/license) |
| Kween plates (`public/aerial/kween-*.webp`) | Sentinel-2 cloudless 2024 (s2maps.eu) by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2024. The widest plate is colour-matched to the Blue Marble tiles at build time | CC BY 4.0 (credited in the footer) |
| Florida, Volusia County and DeLand outlines (`public/geo`) | US Census Bureau TIGER/Line 2025, simplified; not an official Census product | Public domain |
| Fonts | Hanken Grotesk and Barlow Condensed (via Fontsource), self-hosted | SIL Open Font License 1.1 |
| Portrait | The site owner's own photo | Not for reuse |

The gates, crowds and traffic are artistic interpretations. The outdoor lighting maps supply reflections and sky color. For the geographic imagery and outlines, see `docs/PLAN.md`, `public/aerial/metadata.json`, `public/aerial/kween.json` and `public/tiles/path-manifest.json`.

The exterior loads six rigged people from Renderpeople and ddd and four vehicles based on Artec 3D scans. [Stadium credits](public/scans/credits.html) lists the artists, source links, Creative Commons licences and modifications, including the Parallel World adaptations. Keep these credits with the models. The roadster and VW bus are fixed, textured scans. The two touring models have separate wheels and lights for animation. Distant traffic and pedestrians use the lighter procedural models, which also stand in while the GLBs load.

The home location in Kween is stored at two decimal places only (1.41 N, 34.58 E), and the opening never zooms closer than district scale over it.

## Match appearance, sound and replay

Match settings is available throughout the route and through the matchday programme. System follows the device appearance. Day match and Night match are saved locally. Crowd sound starts with a visitor gesture and is synthesised in the browser. The supporters are procedural figures. The Mukwano substitution board uses fictional match state local to the portfolio.

With the local server running, run `BASE_URL=http://localhost:3000 node scripts/check-match-atmosphere.mjs` to exercise both rules, playback, appearance and audio in Chromium and WebKit. Install the matching Playwright browser binaries first. Run `BASE_URL=http://localhost:3000 node scripts/render-match-atmosphere.mjs` to regenerate the route images and both sets of stadium stills. The Uganda boundary in `public/geo/uganda.json` comes from the Natural Earth 1:110m country geometry distributed by world-atlas.

## Regenerating assets

Run `node scripts/prepare-street-materials.mjs` to rebuild the five street textures from the Poly Haven downloads. The script caches its sources in `.cache/realism`. Run `node scripts/prepare-facade.mjs` to rebuild the packed masonry map from Red Brick and Rough Concrete. The site serves optimized WebP textures and the GLBs locally.

- `node scripts/prepare-kween.mjs`: Kween plates (needs the network on first run; source tiles are cached in `.cache/eox`).
- `node scripts/fetch-path-tiles.mjs`, `node scripts/prepare-aerial.mjs`, `node scripts/prepare-boundaries.mjs`: section 0 tiles, the stadium aerial and the outlines.
- `npm run render:stills`: preset stills for the reduced-motion and no-WebGL route.
- `node scripts/prep-portrait.mjs`: portrait from `capture/photo/levi.jpg`.
- `npm run icons`: favicon and touch icon.

## Code

No open-source licence: all rights reserved.
