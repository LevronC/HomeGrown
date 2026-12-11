# Kween pull-out: district plate, wide plate, globe tiles

Contact sheets: `pullout-1440-contact.jpg`, `pullout-390-contact.jpg`. Numbers: `pullout.json`.
Captured against the production build (`node scripts/capture-pullout.mjs`). In each sheet: 12 frames over the pull-out (t 0 to 0.16), two of them aimed at z 7.5 and z 6 where the wide plate's edges are on screen. Below the frames, each handover is shown one scroll pixel before and after, with 1:1 centre crops. Layer key: D district, W wide, G globe tiles only.

## Handover zooms (computed, not eyeballed)

| | District to wide | Wide to globe |
|---|---|---|
| 1440 | z 8.705 (screen = 187.5 m/px) | z 4.000 (z5 tiles, 4890 m/px) |
| 390 | z 8.097 (screen = 285.7 m/px) | z 2.000 (z3 tiles, 19 562 m/px) |

Mean absolute pixel change across the handover step, compared with the one-pixel scroll step just before it (centre half of the frame):

| | District to wide | Control | Wide to globe | Control |
|---|---|---|---|---|
| 1440 | 14.15 | 14.23 | 9.09 | 9.05 |
| 390 | 9.94 | 10.21 | 11.49 | 11.51 |

By that measure, neither handover changes the frame more than ordinary scrolling does.

## Does a soft moment remain? Yes, a smaller one, and the sheets show two visible defects

1. **A sharp rectangle inside a blurry surround (main remaining soft moment).** Between about z 8.9 and z 5 (desktop t 0.089 to 0.10, mobile t 0.089 to 0.095, roughly 1 to 1.5 % of section 0 scroll), the wide plate no longer fills the frame. Around it are the only globe tiles the manifest has near Kween: z5 on desktop, z3 on mobile. Those are upscaled 10 to 30 times. The centre is now sharp where before the whole frame was soft, but the plate's hard edge makes the change in sharpness easy to see. See frames t=0.093 (1440) and t=0.094 (390).
2. **Aliasing just before each handover.** MapLibre image sources are not mipmapped: in `maplibre-gl` 5.24, `ImageSource.prepare` creates its texture without `useMipmap`, and the min filter is LINEAR. Close to its handover a plate is shrunk 9 times (district) or 26 times (wide), so it sparkles, and the sparkle disappears on the handover step. The diff numbers miss it because the plate is small on screen by then. This also happened before this change, when the district plate stayed visible all the way out.

## Not done (time-box: one iteration)

Ways to fix it, none of them tried:
- Defect 1: add USGS path tiles at z6 to z8 around Kween to the manifest, or a third plate about 1500 km across, so the surround is never coarser than the plate edge. Feathering the wide plate's edge (WebP with alpha) would hide the seam without adding detail.
- Defect 2: pre-filtered levels for each plate, made in the browser from the already-downloaded JPEG by repeated halving (no extra bytes). Each level gets its own image layer with a computed zoom band, so no plate is ever shrunk more than 2 times.
