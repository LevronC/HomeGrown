# Earth Studio conventions and TEST calibration

The source is a 3840 × 2160 nadir MP4. Downloads, Desktop and Movies contained no matching ZIP or ESP. The MP4 does not expose project settings, so the render cards use the following calibration and the ESP files are omitted.

| Convention | Status |
|---|---|
| Pan and tilt | User supplied Pan 0° north, clockwise positive. Tilt 0° nadir, 90° horizon. Enter Roll 0° for all shots. |
| Longitude and Pan inputs | User supplied two boxes. Enter 0 in the revolution box. Enter the signed longitude or listed pan angle in the degrees box. West longitude is negative. |
| Altitude | User supplied native display in kilometres. Camera and target height reference are unconfirmed. The listed local values use a provisional 10 m turf elevation. |
| FOV | Google documents a default of 20°. The actual source FOV, axis and accepted limits in the active editor are unconfirmed. The cards give equivalent horizontal and vertical entries for each 16:9 shot. Set the explicit value. |
| Camera Target | Google documents the position and influence controls. At 100% influence the target determines the viewing direction. Leave the keyed diagnostic Pan/Tilt columns alone when target tracking is enabled. |
| Time of Day | The editor uses GMT. October 24, 2026 is on EDT in DeLand. Add four hours to the local times in the brief. |
| Spherical export | Enable 360° Spherical only on PANO-MAIN. Use Time of Day to mitigate visible seams. |
| Track points | Google documents ground elevation at the clicked point. Use the turf centre for the elevation check. |

[Google Special Attributes](https://earth.google.com/studio/docs/advanced-features/special-attributes/), [Camera Target](https://earth.google.com/studio/docs/advanced-features/camera-target/), [3D Camera Export](https://earth.google.com/studio/docs/advanced-features/3d-camera-export/), [Rendering](https://earth.google.com/studio/docs/making-animations/rendering/).

## Three steps before bulk rendering

1. **Read the ground altitude.** In a new ordinary 16:9 project with spherical OFF, go to the painted midfield reference at 29.0200426, −81.2999956. Set Pan 0°, Tilt 0° and Roll 0°. Click the middle of the turf in the camera view and add a Camera Target or track point. Record its location and altitude, plus any absolute or ground-relative setting. Call the turf elevation **G** in metres. If a 3D tracking export is available, compare the exported track-point altitude to the editor display. Send the settings and a screenshot if the reference remains unclear.
2. **Measure the FOV footprint.** Turn off Camera Target and set explicit FOV **60°**. Start at a nominal height of 100 m over turf. For the sea-level hypothesis enter `(G+100)/1000 km`. For the ground-relative hypothesis enter `0.100000 km` while directly above the turf. In the resulting 1920 × 1080 nadir frame, the screen width should span **115.47 m** for a horizontal 60° FOV or **205.28 m** for a vertical 60° FOV. Scale from the goal-to-goal 100 yd and 5 yd gridiron spacing. If needed, repeat at 200 m above turf to check that the span doubles. Record the entered altitude and observed span. Also confirm the editor accepts the matching TEST FOV from the card. If neither footprint fits or the field clamps the TEST value, send the screenshot and the maximum value the editor accepts.
3. **Render TEST.** Using the confirmed datum, use the TEST FOV column for the measured axis and apply the corrected altitude. In an absolute altitude UI add `(G−10)/1000 km` to the card's local camera and target values. In a ground-relative UI the main camera height above its local ground is `(G + 60 m) − local ground elevation`. Apply the same rule using each card's height over turf and the ground under that camera. Click on the turf to set a terrain target if that avoids a reference ambiguity. Set `2026-10-24 20:40:00 GMT`. Render frame 0 at 3840 × 2160. Compare the four envelope markers to the preview, check the whole near touchline and halfway line, then inspect roof and mast occlusion, aerial mesh detail, and attribution. Check the PANO press-box identity and roof clearance in the 3D viewport before the 360° export.

The model assumes camera height within 10 m of the intended height over turf. A separate horizontal and vertical 5° FOV perturbation starts from each axis's equivalent angle. An altitude discrepancy outside that range or a different projection requires recomputing framing. The graphic checks perturbed height and FOV together while holding the keyed rotation fixed. The full report in [validation.json](previz/validation.json) gives a minimum margin per shot.

The imagery supports approximate stand footprints. The 9 m stand and 18 m press-box heights are proxy values. The corner rays clear those boxes in the graphic model, but there is a near-touchline risk at the west stand in TEST. In that case use the west tactical configuration to check whether the upper viewpoint clears it. Tall lights and trees require the live viewport check. Solar direction uses approximate position at each sample. [NOAA solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF).

## Motion entry

The cards show manual controls for the finite moves. Full per-frame positions, target and orientation are provided as reference CSVs. The lab plays the reference path. Linear interpolation between widely spaced manual keys approximates the path and speed. Use the Curve Editor to soften the starts and stops without adding a stop at each intermediate key. Verify curve and motion in Earth Studio's viewport. For ORBIT use the documented Quick Start, verify the cardinal positions and linear timing, and omit duplicate frame 3600. No project schema or verified CSV import route was available to encode the exact reference paths in Earth Studio.
