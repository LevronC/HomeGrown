# Kween pull-out: district, wide and ultra plates, then globe tiles

## v3 (Phase 5, 2026-12-11): ultra plate colour-matched to the globe

**Verdict: clean.** The ultra plates are now colour-matched to the Blue Marble globe tiles at build time (`scripts/prepare-kween.mjs`, `matchToGlobe`). The script builds the same Mercator crop from the exact globe tiles the map draws there (z5 desktop, z3 mobile, from `public/tiles/usgs`). It keeps EOX's detail and takes Blue Marble's low-frequency colour: `out = blur(BM) + (EOX - blur(EOX))`, with sigma equal to one globe pixel. Over water (dark in Blue Marble), it uses Blue Marble outright, so Lake Victoria is the globe's black lake on both sides of the handover. The correction ramps in outside the wide plate's footprint, so the wide-to-ultra step (EOX to EOX) is unchanged. The district and wide plates are byte-identical to v2. Ultra plate sizes: 147 KB desktop (cap 150), 68 KB mobile (cap 70).

Same capture script, same build, before (`pullout-v3-before.json`, plates as v2) and after (`pullout-v3.json`). Mean absolute pixel change over the centre half of the frame, handover step vs the one-pixel scroll step just before it (control):

| | District to wide | control | Wide to ultra | control | Ultra to globe | control | Ultra to globe vs control |
|---|---|---|---|---|---|---|---|
| 1440 before | 14.63 | 14.46 | 14.50 | 14.19 | 10.89 | 9.28 | +17.3% |
| 1440 after | 14.63 | 14.46 | 13.45 | 13.19 | **9.11** | 9.02 | **+1.0%** |
| 390 before | 10.01 | 9.91 | 11.73 | 11.60 | 13.23 | 11.68 | +13.3% |
| 390 after | 10.01 | 9.91 | 11.79 | 11.66 | **11.59** | 11.62 | **-0.3%** |

Every handover now changes the frame within about 2% of ordinary scrolling. Contact sheets: `pullout-v3-1440-contact.jpg`, `pullout-v3-390-contact.jpg` (before: `pullout-v3-before-*`). Remaining item 2 below (softer surround while a plate is smaller than the frame) is unchanged.

## v2

**Verdict (v2, last iteration): not clean.** The sharpness problems are fixed: there's no soft moment, no hard-edged rectangle and no sparkle, and the district→wide and wide→ultra handovers can't be seen. One defect remains, and it's about **colour**, not sharpness: the EOX ultra plate doesn't match the NASA Blue Marble globe tiles. Between z 5.5 and z 2 it shows as a softly feathered patch of a different tone, and on the ultra→globe step Lake Victoria pops from EOX's striped grey to Blue Marble's black.

Contact sheets: `pullout-v2-1440-contact.jpg`, `pullout-v2-390-contact.jpg`. Numbers: `pullout-v2.json`. The v1 sheets (`pullout-1440-contact.jpg`, `pullout-390-contact.jpg`) are kept for comparison.
Captured against the normal production build with `node scripts/capture-pullout.mjs`. Each sheet has 16 frames: ten uniform over t 0 to 0.16, plus six aimed at zooms where a plate edge is on screen. Below them, each handover is shown one scroll pixel before and after, with 1:1 centre crops. Labels give the plate and copy level: D2 is the district plate at 1/4 size; G is globe tiles only. The script fails if the plate layers are stacked out of order.

## What v2 changed

| | Desktop 1440 | Mobile 390 |
|---|---|---|
| District plate | 35 x 22 km, 20.0 m/px, 223 KB | 22 x 47.5 km, 46.1 m/px, 65 KB |
| Wide plate | 240 x 150 km, 187.5 m/px, 192 KB | 160 x 280 km, 285.7 m/px, 96 KB |
| Ultra plate (new) | 1500 x 937.5 km, 961.5 m/px, 139 KB (cap 150) | 1500 x 2600 km, 2362 m/px, 68 KB (cap 70) |
| First globe tiles at Kween | z5, 4890 m/px | z3, 19 562 m/px |
| Handover zooms | 8.705, 6.347, 4.000 | 8.097, 5.050, 2.000 |
| Copies per plate (district/wide/ultra) | 4 / 3 / 3 | 3 / 4 / 4 |

- **Feather.** It's baked into the image as WebP with lossless alpha: a smoothstep fade over 10% of each dimension for the wide and ultra plates, and 8% for the district plate, so its fade stays outside the opening frame (whose margin is 9%). JPEG can't carry alpha. At equal bytes the WebP scored +0.4 to +1.4 dB PSNR better than JPEG on five plates and 0.9 dB worse on the desktop district plate (37.0 vs 38.0 dB), with the feather included at no extra cost. The district WebPs are smaller than the JPEGs they replace.
- **Copies.** Each plate gets 1/2 and 1/4 size copies, plus 1/8 where the gap to the next layer needs it, made in the browser by repeated canvas halving with no extra download. Copy k is shown while the screen m/px is in [s·2^k, s·2^(k+1)), so no copy is drawn shrunk more than 2×. That stops the aliasing, because MapLibre image and canvas sources aren't mipmapped.
- **Loading.** The hero district plate is fetched first, and the map reads it from a blob URL, so there's no second request. Then the wide plate, then the ultra plate, one after the other.

## Handover steps

Mean absolute pixel change across the handover step, compared with the one-pixel scroll step just before it (control), over the centre half of the frame:

| | District→wide | control | Wide→ultra | control | Ultra→globe | control |
|---|---|---|---|---|---|---|
| 1440 | 14.63 | 14.46 | 14.50 | 14.19 | **10.89** | 9.28 |
| 390 | 10.01 | 9.91 | 11.73 | 11.60 | **13.23** | 11.68 |

The first two match ordinary scrolling. Ultra→globe is about 15% above its control, which is the colour pop described above.

## What remains

1. **Colour mismatch, ultra plate vs Blue Marble** (z 5.5 to z 2, about 1% of section 0 scroll). The sheets show a tonal patch with a soft edge (desktop t=0.098 and 0.103, mobile t=0.099 and 0.102), and Lake Victoria changing on the handover step. Possible fixes, none tried: colour-match the ultra plate to Blue Marble at build time, hand over to the globe earlier so the patch is smaller, or crossfade the ultra plate's opacity across its last band. The last one goes beyond "a single scroll step".
2. **The surround is still softer than the centre** while a plate is smaller than the frame (up to about 6×, between consecutive plates). It's feathered, so there's a gradient but no edge. Fixing it would need more plates or more pixels.
3. The district crop shows Mount Elgon's forest at high contrast against the coarser wide plate. That's the source data, not a seam.
