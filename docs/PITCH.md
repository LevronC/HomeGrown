# Spec Martin: measured turf and fitted pitch

Shot-design pass, 9 December 2026. **100 × 57 m**, within [IFAB Law 1’s general dimensions](https://www.theifab.com/laws/latest/the-field-of-play/#dimensions). The international minimum width is 64 m. Nominal runoff is at least **3 m** inside the traced turf. All numbers below are image-derived estimates, not a survey.

## Source and calibration

Searched Downloads, Desktop and Movies recursively for TEST-main-camera names. Downloads contained three MP4s and one JPEG snapshot, no matching ZIP or ESP. Newest MP4 `(2)` is a distorted panoramic baseball-ground view and is retained but rejected for measurement. `(1)` is the newer valid top-down football render; the original is byte identical to `(1)`. The JPEG snapshot is not needed for measurement. Copied all three without moving originals. Frame 0 of `(1)` was decoded to `footage/raw/TOPDOWN/still.png`, **3840 × 2160**, original clip 30 fps / 15.033333 s. PNG preserves the decoded pixels; it cannot undo MP4 compression.

`measure-stadium.py` samples every one of the 21 transverse lines from north goal line to south goal line (5 yd = 4.572 m), at 12 columns each: 252 observations. It fits y = a + b·x + c·distance by least squares. Independently fits both sidelines with 35 observations each, using 48.77 m separation. Seeds and all observations are stored in `ref/stadium/measurements.json`. Brightness peaks within narrow manually selected line windows supply line centres. No guessed field size sets the scale.

| Measurement | Result |
|---|---:|
| Across-field scale | 14.73424 px/m |
| Along-field scale | 14.75491 px/m |
| Yard-line RMS residual | 1.454 px / 0.099 m |
| Sideline RMS residual | 1.835 px / 0.125 m |
| Axis scale discrepancy | -0.140% |
| Field bearing, north-going long axis | 0.612° clockwise from north |
| Full turf envelope, length × width | 124.64 × 67.39 m |
| OSM envelope, length × width | 128.45 × 67.36 m |
| Usable inscribed turf rectangle | 106 × 63 m |
| Fitted pitch | 100 × 57 m |
| Pitch centre shift from midfield | 7.62 m south, 0.07 m east |
| Turf outline centroid | 29.0200303, -81.2999949 |
| Gridiron midfield reference | 29.0200426, -81.2999956 |
| Pitch centre | 29.0199739, -81.2999958 |

The 0.14% axis discrepancy is small, but retained as separate X/Y scales rather than silently forced to equality. A line-fit residual describes internal consistency, not geographic accuracy. Manual turf tracing is estimated ±0.5 m; blurred fence/stand edges ±1 m. Use at least ±0.3 m dimensional uncertainty from scale/line selection, plus the boundary tracing uncertainty. Bearing is approximately ±0.1°. These are practical error allowances, not statistically established confidence intervals.

## Rounded turf and largest fit

There is no literal four-corner turf rectangle: the northern end is rounded, and the southern edge is slightly irregular. The cyan polygon follows the grass/hardscape boundary, excluding the apron. Its bounding envelope includes non-grass at the curved corners. The orange **106 × 63 m** rectangle is the inscribed runoff envelope; it must not be mistaken for the entire turf boundary.

The fit searches all whole-metre Law 1 lengths and shifts the rectangle along the field axis in 5 cm steps. At each position it finds the widest rectangle that stays inside the polygon along its whole length, reserves 3 m on all sides and rounds down to whole metres. It selects the largest area, then the largest spare width. The result is **100 × 57 m**. Uncertainty in tracing is greater than the spare width: a fit with 3.5 m of modeled runoff is **99 × 56 m**, if the boundary check calls for more tolerance. The reported fit aligns to the gridiron bearing. Rotated pitches are outside the design.

`node scripts/compute-pitch.mjs --file docs/ref/stadium/corners.json` was rerun. Defaults now reserve 3 m, round down to whole metres with a 1 mm numerical tolerance, and use the general Law 1 maxima 120 × 90 m. Output: `ref/stadium/pitch-geometry.json`; compliant general Law 1, not international.

## Georeference and source disagreement

Camera longitude/latitude/altitude were blank and no ESP accompanied these renders. Thus **camera-based reference is unavailable**; there are not two independent georeferences to compare.

Overpass query around (29.0201, −81.3000), radius 300 m, was rejected by the endpoint. The public [OSM map API](https://api.openstreetmap.org/api/0.6/map?bbox=-81.3031,29.0174,-81.2969,29.0228) returned the source geometry instead, archived in `osm-map.xml`. Matched [way 171896208](https://www.openstreetmap.org/way/171896208), named Spec Martin Stadium, sport american_football, with the same rounded north end and long sides. Way 171896209 is the broader stadium, not the turf.

Align the image turf-envelope centre to the OSM turf-envelope centre; preserve painted-line scale and image north-up orientation. OSM is used for translation only, not stretching the measured turf. Widths differ by 0.04 m; north–south extents differ by 3.81 m. Envelope matching is an approximate registration; allow at least ±4 m absolute position uncertainty, and potentially more because OSM is not surveyed here.

The turf outline centroid is **10.48 m** from [Wikipedia's stadium point](https://en.wikipedia.org/wiki/Spec_Martin_Stadium), 29.020124, −81.300010. That point is a stadium label, not an independently surveyed centre mark. We do not translate the painted geometry merely to force agreement. No camera-versus-OSM arbitration is possible.

## Coordinates and track points

The following are the **inscribed runoff rectangle** corners, not painted or physical corners of the full rounded turf. For GRAPHIC tracking these four points lie on grass and can be placed numerically if supported, but they are not uniquely identifiable image features. Save their 3D tracking coordinates, or use identifiable yard-line intersections and recompute the homography. Do not click rounded turf corners while using these rectangle coordinates.

| Point | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0204551 | -81.3003133 |
| NE | 29.0204490 | -81.2996666 |
| SE | 29.0194927 | -81.2996782 |
| SW | 29.0194988 | -81.3003249 |

Full-turf **virtual bounding-envelope** coordinates (not physical corner landmarks):

| Point | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0206076 | -81.3003373 |
| NE | 29.0206011 | -81.2996383 |
| SE | 29.0194794 | -81.2996519 |
| SW | 29.0194859 | -81.3003509 |

All camera framing tests include the **larger full-turf bounding envelope**, so the irregular grass boundary is covered. Its four virtual corners are orange markers in previz; some lie on hardscape. This distinction is essential for later homography work.

## Clearances and footprints

Manual readings from the still, measured perpendicular to the central straight turf edges:

| Side | Turf to nearest stand/fence | Interpretation |
|---|---:|---|
| West | approximately 1.8 m to stand front | Fence/curb is at turf boundary; no additional grass runoff beyond cyan line |
| East | approximately 3.9 m to stand front | Hardscape gap, not counted as turf |
| North | approximately 0–1 m to perimeter fence/curb | Curved edge; varies along cap |
| South | approximately 1.2 m to fence/curb | Not included in pitch runoff |

These clearances have approximately ±1 m image-reading uncertainty. They are not a venue safety certification. Stand and press-box footprints below are projected roof/structure outlines, not surveyed ground foundations; leaning mesh can displace edges.

| Structure | Footprint width × length | Height in previz |
|---|---:|---:|
| West stand | 18.1 × 80.9 m | 9 m, **assumed** |
| East stand | 15.7 × 79.7 m | 9 m, **assumed** |
| Press box | 15.5 × 20.9 m | 18 m, **assumed** |

West/east stands are open bleachers in this imagery; their uniform box heights deliberately overstate front-row mass. The white structure west of the main stand is the provisional press-box footprint; verify its identification and roof height in Earth Studio before PANO-MAIN. Floodlight clusters appear near the west and east touchline ends (inspection pixels approximately (232,140), (230,473), (862,165), (858,478), in the 1280×720 inspection image). Trees are outside the east stadium edge and around the perimeter. Thin masts, roof details and tree heights cannot be excluded from a single nadir image.

## Reproduction and annotation

Run `.venv/bin/python scripts/measure-stadium.py`, then the compute-pitch command above. The annotated output is [topdown-annotated.png](ref/stadium/topdown-annotated.png). Local coordinate frame: x right/east across pitch; y north along pitch; metres. Centre mark uses the fitted east and north offsets from gridiron midfield. `pitch-geometry.json` uses this soccer centre as (0,0). The previz applies the offset once.
