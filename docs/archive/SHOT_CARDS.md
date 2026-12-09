# Earth Studio shot cards

Render order below: TEST, SLICE (fly-in and team sheet), then remaining views. This is a numerical framing specification **conditional on the three checks in EARTH_STUDIO.md**, not a promise about unverified Earth Studio conventions or mesh quality.

All dates: **Saturday 2026-10-24**. Time-of-Day field uses **GMT/UTC**, not EDT. Enable it before rendering. Attribution ON. For ordinary shots, **360 spherical OFF**. Turn it ON only for PANO-MAIN.

## How to type each keyframe row

- Camera Position → Longitude: first/full-revolution box **0**; second/degrees box = `Lon°` (negative west). Latitude = `Lat°`.
- Camera Position → Altitude: `Alt km`. These literal values assume turf elevation **G = 10 m above sea level**, currently UNCONFIRMED. If the UI is sea-level-relative, replace every local altitude with `Alt km + (G−10)/1000`. If ground-relative, subtract the ground elevation under the camera from the intended camera elevation, as detailed in EARTH_STUDIO.md. Resolve this before bulk entry. The ±10 m framing test covers G between 0 and 20 m, not an arbitrary unknown offset.
- Camera Rotation → Pan: first box **0**, second = `Pan°`; Tilt = `Tilt°`; Roll = **0°**. Camera Target overrides Pan/Tilt when enabled. Keep those columns as a diagnostic, not competing animation channels.
- Add Attributes → Field of View: use **H FOV°** if the UI measures horizontally or **V FOV°** if it measures vertically. Enter the matching value only. The paired values give the same 16:9 composition, with a separate ±5° test for each convention.
- Camera Target, when ON: Longitude first box **0**, second = `Tlon°`; Latitude = `Tlat°`; Altitude = `Talt km`, corrected for G as above. Influence 100% throughout. Right-clicking the actual turf target is an alternative to numeric placement and gives its true mesh elevation.
- Frame numbers are zero-based. Each CSV includes every reference keyframe. Regular sampled MOVING rows use **linear interpolation**; the sampled positions already implement acceleration over the first 10%, constant speed through the middle 80%, and deceleration over the last 10%. Do not apply a second generic ease to every row. For smooth subframe curves, match the analytic trapezoid velocity in `design-shots.py`; verify the result in Earth Studio's curve editor. The fly-in's altitude uses smooth log-altitude curves rather than constant vertical speed.
- ORBIT is the exception: one key per frame, linear, constant 0.1° per frame, target fixed. Its endpoint key exists solely to close the path; never render the duplicate endpoint.

The moving cards show the keys for a practical manual approximation. Start with Linear interpolation across the listed rows and soften the first outgoing and last incoming handles without easing the interior keys. Check the camera path in Top View and timing in the Curve Editor. The complete CSV and lab use the per-frame reference, so the sparse manual path can differ, especially during the globe transfer. Earth Studio has no verified CSV import in this workflow. Use the native Orbit recipe below for a full turn.

Choose **Local Rendering** for image sequences. The Snapshot button downloads a JPEG. If Local Rendering offers only JPEG in your account, preserve the source JPEG and convert a copy to PNG for the requested still filename. Conversion preserves the decoded image without recovering detail lost in JPEG encoding. Check the format picker before rendering TEST and PANO. [Google Earth Studio rendering documentation](https://earth.google.com/studio/docs/making-animations/rendering/).

## TEST

Project name: **TEST**. Dimensions: **3840 × 2160**. FPS **30**. Rendered frames **1**, range **0–0**. Date **2026-10-24**, Time of Day **20:40:00 GMT** (16:40 EDT). Camera Target **OFF**. Roll **0°**.

Render **one PNG frame, 3840 × 2160**, attribution visible, texture quality High. Save under **`footage/raw/TEST/`** as `still.png`.

Worst tested turf-envelope margin **6.15%**. First-key sun azimuth **239.22°**, elevation **24.94°**. Closest optical-axis separation **151.1°**. The direct sun disk stays outside the modeled view when above the horizon.

Track points: **NW, NE, SE, SW** of the inscribed turf/runoff rectangle below; all target altitudes G (provisional `0.010 km`). These are virtual grass points; keep them distinct from the outer envelope markers used to test framing. If numerical placement is unavailable, use identifiable gridiron intersections and record their actual metre coordinates.

| Track | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0204551 | -81.3003133 |
| NE | 29.0204490 | -81.2996666 |
| SE | 29.0194927 | -81.2996782 |
| SW | 29.0194988 | -81.3003249 |

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/TEST.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0199840 | -81.3010742 | 0.070000 | 90.61172 | 54.75000 | 91.00000 | 59.57400 | 29.0199758 | -81.3002028 | 0.010000 | hold |

## shot-0-prematch

80 s from first to last key, frames 0–2400 inclusive. Longer than original 6 s to avoid an abrupt intercontinental move. Global Earth cannot be validated by a flat local plane. Camera Target OFF; keyed rotation.

Project name: **shot-0-prematch**. Dimensions: **1920 × 1080**. FPS **30**. Rendered frames **2401**, range **0–2400**. Date **2026-10-24**, Time of Day **20:35:00 GMT** (16:35 EDT). Camera Target **OFF**. Roll **0°**.

Render **JPEG image sequence, maximum available quality, 1920 × 1080**, attribution visible, texture quality High. Save under **`footage/raw/shot-0-prematch/`** as `frame-00000.jpg onward`.

Reference peak pan/tilt rate **3.042°/s**. Peak travel rate about Earth's centre **2.071°/s**. First-key sun azimuth **229.78°**, elevation **-73.61°**. Closest optical-axis separation **16.4°**. The direct sun disk stays outside the modeled view when above the horizon. Florida endpoint solar elevation **25.87°**. Mount Elgon starts at night at the requested time. A separate daylight insert at 13:00 GMT, then a cut to Florida at 20:35 GMT, is the alternate treatment.

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/shot-0-prematch.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 1.1377800 | 34.5602800 | 900.010000 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 1.1377800 | 34.5602800 | 0.010000 | linear sampled ease |
| 90 | 1.9614955 | 33.2431408 | 939.678567 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 1.9614955 | 33.2431408 | 0.010000 | linear sampled ease |
| 180 | 4.4246711 | 29.2817670 | 1056.387676 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 4.4246711 | 29.2817670 | 0.010000 | linear sampled ease |
| 270 | 7.6738515 | 23.9564697 | 1255.311287 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 7.6738515 | 23.9564697 | 0.010000 | linear sampled ease |
| 360 | 10.8565761 | 18.5500434 | 1547.874345 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 10.8565761 | 18.5500434 | 0.010000 | linear sampled ease |
| 450 | 13.9429904 | 13.0290232 | 1944.232210 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 13.9429904 | 13.0290232 | 0.010000 | linear sampled ease |
| 540 | 16.9017578 | 7.3615604 | 2442.084470 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 16.9017578 | 7.3615604 | 0.010000 | linear sampled ease |
| 630 | 19.6998165 | 1.5185366 | 3011.239287 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 19.6998165 | 1.5185366 | 0.010000 | linear sampled ease |
| 720 | 22.3023389 | -4.5248529 | 3578.275698 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 22.3023389 | -4.5248529 | 0.010000 | linear sampled ease |
| 810 | 24.6729815 | -10.7870140 | 4022.704952 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 24.6729815 | -10.7870140 | 0.010000 | linear sampled ease |
| 900 | 26.7745257 | -17.2774509 | 4200.010000 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 26.7745257 | -17.2774509 | 0.010000 | linear sampled ease |
| 990 | 28.5699924 | -23.9941023 | 3390.224290 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 28.5699924 | -23.9941023 | 0.010000 | linear sampled ease |
| 1080 | 30.0242600 | -30.9210064 | 1895.574138 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 30.0242600 | -30.9210064 | 0.010000 | linear sampled ease |
| 1170 | 31.1061155 | -38.0269766 | 804.739501 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 31.1061155 | -38.0269766 | 0.010000 | linear sampled ease |
| 1260 | 31.7905255 | -45.2660222 | 284.343544 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 31.7905255 | -45.2660222 | 0.010000 | linear sampled ease |
| 1350 | 32.0607773 | -52.5800128 | 91.661514 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 32.0607773 | -52.5800128 | 0.010000 | linear sampled ease |
| 1440 | 31.9100737 | -59.9035420 | 29.552768 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 31.9100737 | -59.9035420 | 0.010000 | linear sampled ease |
| 1530 | 31.3422193 | -67.1702548 | 10.448290 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 31.3422193 | -67.1702548 | 0.010000 | linear sampled ease |
| 1620 | 30.3712334 | -74.3193717 | 4.441398 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 30.3712334 | -74.3193717 | 0.010000 | linear sampled ease |
| 1710 | 29.3919178 | -79.5735485 | 2.487719 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 29.3919178 | -79.5735485 | 0.010000 | linear sampled ease |
| 1800 | 29.0199840 | -81.3010742 | 2.010000 | 90.61172 | 0.00000 | 55.00000 | 32.64206 | 29.0199840 | -81.3010742 | 0.010000 | linear sampled ease |
| 1860 | 29.0199840 | -81.3010742 | 1.655984 | 90.61172 | 3.04167 | 57.00000 | 33.96666 | 29.0199756 | -81.3001765 | 0.010000 | linear sampled ease |
| 1920 | 29.0199840 | -81.3010742 | 1.124851 | 90.61172 | 9.12500 | 61.00000 | 36.66397 | 29.0199668 | -81.2992362 | 0.010000 | linear sampled ease |
| 1980 | 29.0199840 | -81.3010742 | 0.765106 | 90.61172 | 15.20833 | 65.00000 | 39.43049 | 29.0199642 | -81.2989672 | 0.010000 | linear sampled ease |
| 2040 | 29.0199840 | -81.3010742 | 0.521446 | 90.61172 | 21.29167 | 69.00000 | 42.27256 | 29.0199648 | -81.2990284 | 0.010000 | linear sampled ease |
| 2100 | 29.0199840 | -81.3010742 | 0.356410 | 90.61172 | 27.37500 | 73.00000 | 45.19690 | 29.0199667 | -81.2992331 | 0.010000 | linear sampled ease |
| 2160 | 29.0199840 | -81.3010742 | 0.244629 | 90.61172 | 33.45833 | 77.00000 | 48.21061 | 29.0199691 | -81.2994827 | 0.010000 | linear sampled ease |
| 2220 | 29.0199840 | -81.3010742 | 0.168918 | 90.61172 | 39.54167 | 81.00000 | 51.32116 | 29.0199714 | -81.2997276 | 0.010000 | linear sampled ease |
| 2280 | 29.0199840 | -81.3010742 | 0.117638 | 90.61172 | 45.62500 | 85.00000 | 54.53644 | 29.0199734 | -81.2999450 | 0.010000 | linear sampled ease |
| 2340 | 29.0199840 | -81.3010742 | 0.082905 | 90.61172 | 51.70833 | 89.00000 | 57.86476 | 29.0199751 | -81.3001264 | 0.010000 | linear sampled ease |
| 2400 | 29.0199840 | -81.3010742 | 0.070000 | 90.61172 | 54.75000 | 91.00000 | 59.57400 | 29.0199758 | -81.3002028 | 0.010000 | linear sampled ease |

## shot-2-teamsheet

Project name: **shot-2-teamsheet**. Dimensions: **3840 × 2160**. FPS **30**. Rendered frames **1**, range **0–0**. Date **2026-10-24**, Time of Day **20:40:00 GMT** (16:40 EDT). Camera Target **OFF**. Roll **0°**.

Render **one PNG frame, 3840 × 2160**, attribution visible, texture quality High. Save under **`footage/raw/shot-2-teamsheet/`** as `still.png`.

Worst tested turf-envelope margin **6.15%**. First-key sun azimuth **239.22°**, elevation **24.94°**. Closest optical-axis separation **151.1°**. The direct sun disk stays outside the modeled view when above the horizon.

Track points: **NW, NE, SE, SW** of the inscribed turf/runoff rectangle below; all target altitudes G (provisional `0.010 km`). These are virtual grass points; keep them distinct from the outer envelope markers used to test framing. If numerical placement is unavailable, use identifiable gridiron intersections and record their actual metre coordinates.

| Track | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0204551 | -81.3003133 |
| NE | 29.0204490 | -81.2996666 |
| SE | 29.0194927 | -81.2996782 |
| SW | 29.0194988 | -81.3003249 |

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/shot-2-teamsheet.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0199840 | -81.3010742 | 0.070000 | 90.61172 | 54.75000 | 91.00000 | 59.57400 | 29.0199758 | -81.3002028 | 0.010000 | hold |

## shot-3a-gripper

High tactical, west.

Project name: **shot-3a-gripper**. Dimensions: **3840 × 2160**. FPS **30**. Rendered frames **1**, range **0–0**. Date **2026-10-24**, Time of Day **20:52:00 GMT** (16:52 EDT). Camera Target **OFF**. Roll **0°**.

Render **one PNG frame, 3840 × 2160**, attribution visible, texture quality High. Save under **`footage/raw/shot-3a-gripper/`** as `still.png`.

Worst tested turf-envelope margin **11.27%**. First-key sun azimuth **241.25°**, elevation **22.66°**. Closest optical-axis separation **149.1°**. The direct sun disk stays outside the modeled view when above the horizon.

Track points: **NW, NE, SE, SW** of the inscribed turf/runoff rectangle below; all target altitudes G (provisional `0.010 km`). These are virtual grass points; keep them distinct from the outer envelope markers used to test framing. If numerical placement is unavailable, use identifiable gridiron intersections and record their actual metre coordinates.

| Track | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0204551 | -81.3003133 |
| NE | 29.0204490 | -81.2996666 |
| SE | 29.0194927 | -81.2996782 |
| SW | 29.0194988 | -81.3003249 |

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/shot-3a-gripper.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0199864 | -81.3013308 | 0.125000 | 90.61172 | 48.51883 | 72.00000 | 44.45772 | 29.0199739 | -81.2999958 | 0.010000 | hold |

## shot-3b-mukwano

East reverse, REPLAY ONLY; west-facing backlight.

Project name: **shot-3b-mukwano**. Dimensions: **3840 × 2160**. FPS **30**. Rendered frames **1**, range **0–0**. Date **2026-10-24**, Time of Day **21:11:00 GMT** (17:11 EDT). Camera Target **OFF**. Roll **0°**.

Render **one PNG frame, 3840 × 2160**, attribution visible, texture quality High. Save under **`footage/raw/shot-3b-mukwano/`** as `still.png`.

Worst tested turf-envelope margin **7.53%**. First-key sun azimuth **244.27°**, elevation **18.96°**. Closest optical-axis separation **58.3°**. The direct sun disk stays outside the modeled view when above the horizon.

If the backlit reverse is unreadable, use the west high tactical geometry at 21:11 GMT for the replay.

Track points: **NW, NE, SE, SW** of the inscribed turf/runoff rectangle below; all target altitudes G (provisional `0.010 km`). These are virtual grass points; keep them distinct from the outer envelope markers used to test framing. If numerical placement is unavailable, use identifiable gridiron intersections and record their actual metre coordinates.

| Track | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0204551 | -81.3003133 |
| NE | 29.0204490 | -81.2996666 |
| SE | 29.0194927 | -81.2996782 |
| SW | 29.0194988 | -81.3003249 |

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/shot-3b-mukwano.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0199623 | -81.2987648 | 0.090000 | 270.61172 | 56.29451 | 80.00000 | 50.53402 | 29.0199739 | -81.2999958 | 0.010000 | hold |

## shot-3c-localization

South behind goal.

Project name: **shot-3c-localization**. Dimensions: **3840 × 2160**. FPS **30**. Rendered frames **1**, range **0–0**. Date **2026-10-24**, Time of Day **21:24:00 GMT** (17:24 EDT). Camera Target **OFF**. Roll **0°**.

Render **one PNG frame, 3840 × 2160**, attribution visible, texture quality High. Save under **`footage/raw/shot-3c-localization/`** as `still.png`.

Worst tested turf-envelope margin **14.99%**. First-key sun azimuth **246.23°**, elevation **16.38°**. Closest optical-axis separation **119.0°**. The direct sun disk stays outside the modeled view when above the horizon.

Track points: **NW, NE, SE, SW** of the inscribed turf/runoff rectangle below; all target altitudes G (provisional `0.010 km`). These are virtual grass points; keep them distinct from the outer envelope markers used to test framing. If numerical placement is unavailable, use identifiable gridiron intersections and record their actual metre coordinates.

| Track | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0204551 | -81.3003133 |
| NE | 29.0204490 | -81.2996666 |
| SE | 29.0194927 | -81.2996782 |
| SW | 29.0194988 | -81.3003249 |

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/shot-3c-localization.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0186893 | -81.3000114 | 0.095000 | 0.61172 | 59.16369 | 80.00000 | 50.53402 | 29.0199739 | -81.2999958 | 0.010000 | hold |

## 18-yard-north

West, aligned with northern penalty-area line; wide graphic angle.

Project name: **18-yard-north**. Dimensions: **3840 × 2160**. FPS **30**. Rendered frames **1**, range **0–0**. Date **2026-10-24**, Time of Day **20:52:00 GMT** (16:52 EDT). Camera Target **OFF**. Roll **0°**.

Render **one PNG frame, 3840 × 2160**, attribution visible, texture quality High. Save under **`footage/raw/18-yard-north/`** as `still.png`.

Worst tested turf-envelope margin **13.12%**. First-key sun azimuth **241.25°**, elevation **22.66°**. Closest optical-axis separation **139.3°**. The direct sun disk stays outside the modeled view when above the horizon.

Track points: **NW, NE, SE, SW** of the inscribed turf/runoff rectangle below; all target altitudes G (provisional `0.010 km`). These are virtual grass points; keep them distinct from the outer envelope markers used to test framing. If numerical placement is unavailable, use identifiable gridiron intersections and record their actual metre coordinates.

| Track | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0204551 | -81.3003133 |
| NE | 29.0204490 | -81.2996666 |
| SE | 29.0194927 | -81.2996782 |
| SW | 29.0194988 | -81.3003249 |

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/18-yard-north.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0202877 | -81.3012245 | 0.085000 | 106.20103 | 58.96648 | 85.00000 | 54.53644 | 29.0199739 | -81.2999958 | 0.010000 | hold |

## 18-yard-south

West, aligned with southern penalty-area line; wide graphic angle.

Project name: **18-yard-south**. Dimensions: **3840 × 2160**. FPS **30**. Rendered frames **1**, range **0–0**. Date **2026-10-24**, Time of Day **20:52:00 GMT** (16:52 EDT). Camera Target **OFF**. Roll **0°**.

Render **one PNG frame, 3840 × 2160**, attribution visible, texture quality High. Save under **`footage/raw/18-yard-south/`** as `still.png`.

Worst tested turf-envelope margin **13.69%**. First-key sun azimuth **241.25°**, elevation **22.66°**. Closest optical-axis separation **165.1°**. The direct sun disk stays outside the modeled view when above the horizon.

Track points: **NW, NE, SE, SW** of the inscribed turf/runoff rectangle below; all target altitudes G (provisional `0.010 km`). These are virtual grass points; keep them distinct from the outer envelope markers used to test framing. If numerical placement is unavailable, use identifiable gridiron intersections and record their actual metre coordinates.

| Track | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0204551 | -81.3003133 |
| NE | 29.0204490 | -81.2996666 |
| SE | 29.0194927 | -81.2996782 |
| SW | 29.0194988 | -81.3003249 |

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/18-yard-south.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0196832 | -81.3012319 | 0.085000 | 75.02240 | 58.96648 | 85.00000 | 54.53644 | 29.0199739 | -81.2999958 | 0.010000 | hold |

## behind-goal-north

North behind goal, replay.

Project name: **behind-goal-north**. Dimensions: **3840 × 2160**. FPS **30**. Rendered frames **1**, range **0–0**. Date **2026-10-24**, Time of Day **21:24:00 GMT** (17:24 EDT). Camera Target **OFF**. Roll **0°**.

Render **one PNG frame, 3840 × 2160**, attribution visible, texture quality High. Save under **`footage/raw/behind-goal-north/`** as `still.png`.

Worst tested turf-envelope margin **8.88%**. First-key sun azimuth **246.23°**, elevation **16.38°**. Closest optical-axis separation **78.8°**. The direct sun disk stays outside the modeled view when above the horizon.

Track points: **NW, NE, SE, SW** of the inscribed turf/runoff rectangle below; all target altitudes G (provisional `0.010 km`). These are virtual grass points; keep them distinct from the outer envelope markers used to test framing. If numerical placement is unavailable, use identifiable gridiron intersections and record their actual metre coordinates.

| Track | Latitude | Longitude |
|---|---:|---:|
| NW | 29.0204551 | -81.3003133 |
| NE | 29.0204490 | -81.2996666 |
| SE | 29.0194927 | -81.2996782 |
| SW | 29.0194988 | -81.3003249 |

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/behind-goal-north.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0213959 | -81.2999785 | 0.105000 | 180.61172 | 58.92140 | 80.00000 | 50.53402 | 29.0199739 | -81.2999958 | 0.010000 | hold |

## shot-5-secondhalf

Target on turf centre. Sampled eased arc; constant speed through middle 80%.

Project name: **shot-5-secondhalf**. Dimensions: **1920 × 1080**. FPS **30**. Rendered frames **241**, range **0–240**. Date **2026-10-24**, Time of Day **21:45:00 GMT** (17:45 EDT). Camera Target **ON**. Roll **0°**.

Render **JPEG image sequence, maximum available quality, 1920 × 1080**, attribution visible, texture quality High. Save under **`footage/raw/shot-5-secondhalf/`** as `frame-00000.jpg onward`.

Reference peak pan/tilt rate **2.222°/s**. First-key sun azimuth **249.21°**, elevation **12.13°**. Closest optical-axis separation **148.0°**. The direct sun disk stays outside the modeled view when above the horizon.

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/shot-5-secondhalf.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0186419 | -81.3016087 | 0.170000 | 45.61172 | 53.97263 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 12 | 29.0186474 | -81.3016148 | 0.170000 | 45.83394 | 53.97263 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 24 | 29.0186640 | -81.3016330 | 0.170000 | 46.50061 | 53.97263 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 72 | 29.0187559 | -81.3017263 | 0.170000 | 50.05616 | 53.97263 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 120 | 29.0188528 | -81.3018129 | 0.170000 | 53.61172 | 53.97263 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 168 | 29.0189541 | -81.3018924 | 0.170000 | 57.16727 | 53.97263 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 216 | 29.0190596 | -81.3019647 | 0.170000 | 60.72283 | 53.97263 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 228 | 29.0190799 | -81.3019774 | 0.170000 | 61.38949 | 53.97263 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 240 | 29.0190866 | -81.3019816 | 0.170000 | 61.61172 | 53.97263 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |

## shot-8-fulltime

Target on turf centre. Sampled eased arc; constant speed through middle 80%.

Project name: **shot-8-fulltime**. Dimensions: **1920 × 1080**. FPS **30**. Rendered frames **181**, range **0–180**. Date **2026-10-24**, Time of Day **22:35:00 GMT** (18:35 EDT). Camera Target **ON**. Roll **0°**.

Render **JPEG image sequence, maximum available quality, 1920 × 1080**, attribution visible, texture quality High. Save under **`footage/raw/shot-8-fulltime/`** as `frame-00000.jpg onward`.

Reference peak pan/tilt rate **1.111°/s**. First-key sun azimuth **255.69°**, elevation **1.70°**. Closest optical-axis separation **147.7°**. The direct sun disk stays outside the modeled view when above the horizon.

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/shot-8-fulltime.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0193115 | -81.3023188 | 0.170000 | 70.61172 | 56.30993 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 9 | 29.0193145 | -81.3023200 | 0.170000 | 70.69505 | 56.30993 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 18 | 29.0193234 | -81.3023235 | 0.170000 | 70.94505 | 56.30993 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 54 | 29.0193712 | -81.3023416 | 0.170000 | 72.27838 | 56.30993 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 90 | 29.0194194 | -81.3023584 | 0.170000 | 73.61172 | 56.30993 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 126 | 29.0194679 | -81.3023739 | 0.170000 | 74.94505 | 56.30993 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 162 | 29.0195167 | -81.3023882 | 0.170000 | 76.27838 | 56.30993 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 171 | 29.0195259 | -81.3023907 | 0.170000 | 76.52838 | 56.30993 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 180 | 29.0195289 | -81.3023915 | 0.170000 | 76.61172 | 56.30993 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |

## ORBIT

Target on turf centre. 360° in 120 s, omit endpoint frame 3600; 3°/s constant orbital speed.

Project name: **ORBIT**. Dimensions: **1920 × 1080**. FPS **30**. Rendered frames **3600**, range **0–3599**. Set timeline end at **3600** for the closing key. Date **2026-10-24**, Time of Day **20:35:00 GMT** (16:35 EDT). Camera Target **ON**. Roll **0°**.

Render **JPEG image sequence, maximum available quality, 1920 × 1080**, attribution visible, texture quality High. Save under **`footage/raw/ORBIT/`** as `frame-00000.jpg onward`.

Reference peak pan/tilt rate **3.000°/s**. First-key sun azimuth **238.34°**, elevation **25.88°**. Closest optical-axis separation **64.0°**. The direct sun disk stays outside the modeled view when above the horizon.

In **File → New → Quick Start → Orbit**, choose target **29.0200303, -81.2999949**, radius **280 m**, constant height **220 m above turf**, clockwise and **120 s** at 30 fps. Align frame 0 to its coordinates below on the west field axis. Camera Target influence stays 100%. Inspect the generated timeline for uniform progress, checking the 900, 1800 and 2700 reference positions. Set the turn to finish on frame 3600 and render **0–3599**. If the template finishes on 3599 or eases at the seam, correct the timeline before rendering. The Quick Start's actual radius and timing in your editor require verification. Full stadium margin in the model **9.17%**. [Google Earth Studio Orbit template](https://earth.google.com/studio/docs/the-basics/quick-starts/).

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/ORBIT.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0200573 | -81.3028689 | 0.230000 | 90.61172 | 51.84277 | 73.00000 | 45.19690 | 29.0200303 | -81.2999949 | 0.010000 | linear |
| 900 | 29.0225564 | -81.2999642 | 0.230000 | 180.61172 | 51.84277 | 73.00000 | 45.19690 | 29.0200303 | -81.2999949 | 0.010000 | linear |
| 1800 | 29.0200034 | -81.2971209 | 0.230000 | 270.61172 | 51.84277 | 73.00000 | 45.19690 | 29.0200303 | -81.2999949 | 0.010000 | linear |
| 2700 | 29.0175042 | -81.3000256 | 0.230000 | 0.61172 | 51.84277 | 73.00000 | 45.19690 | 29.0200303 | -81.2999949 | 0.010000 | linear |
| 3599 | 29.0200529 | -81.3028690 | 0.230000 | 90.51172 | 51.84277 | 73.00000 | 45.19690 | 29.0200303 | -81.2999949 | 0.010000 | linear |
| 3600 | 29.0200573 | -81.3028689 | 0.230000 | 90.61172 | 51.84277 | 73.00000 | 45.19690 | 29.0200303 | -81.2999949 | 0.010000 | linear |

## shot-6-homeend

Fixed 220 m AGL aerial pan to Elizabeth Hall; Woodland Boulevard lies to its west. Target travels north; do not translate camera over town. Outside supplied texture is blank in previz.

Project name: **shot-6-homeend**. Dimensions: **1920 × 1080**. FPS **30**. Rendered frames **1801**, range **0–1800**. Date **2026-10-24**, Time of Day **22:15:00 GMT** (18:15 EDT). Camera Target **ON**. Roll **0°**.

Render **JPEG image sequence, maximum available quality, 1920 × 1080**, attribution visible, texture quality High. Save under **`footage/raw/shot-6-homeend/`** as `frame-00000.jpg onward`.

Reference peak pan/tilt rate **3.863°/s**. First-key sun azimuth **253.19°**, elevation **5.92°**. Closest optical-axis separation **97.3°**. The direct sun disk stays outside the modeled view when above the horizon.

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/shot-6-homeend.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0186030 | -81.3004237 | 0.230000 | 14.79231 | 36.64003 | 65.00000 | 39.43049 | 29.0200303 | -81.2999949 | 0.010000 | linear sampled ease |
| 90 | 29.0186030 | -81.3004237 | 0.230000 | 11.63140 | 39.81519 | 65.00000 | 39.43049 | 29.0202237 | -81.3000442 | 0.010000 | linear sampled ease |
| 180 | 29.0186030 | -81.3004237 | 0.230000 | 5.28741 | 48.07229 | 65.00000 | 39.43049 | 29.0208037 | -81.3001920 | 0.010000 | linear sampled ease |
| 300 | 29.0186030 | -81.3004237 | 0.230000 | 359.51520 | 58.44305 | 65.00000 | 39.43049 | 29.0218347 | -81.3004549 | 0.010000 | linear sampled ease |
| 450 | 29.0186030 | -81.3004237 | 0.230000 | 356.00008 | 66.34604 | 65.00000 | 39.43049 | 29.0231236 | -81.3007834 | 0.010000 | linear sampled ease |
| 600 | 29.0186030 | -81.3004237 | 0.230000 | 354.05595 | 71.23062 | 65.00000 | 39.43049 | 29.0244125 | -81.3011119 | 0.010000 | linear sampled ease |
| 900 | 29.0186030 | -81.3004237 | 0.230000 | 351.97560 | 76.81113 | 65.00000 | 39.43049 | 29.0269902 | -81.3017690 | 0.010000 | linear sampled ease |
| 1200 | 29.0186030 | -81.3004237 | 0.230000 | 350.88160 | 79.86615 | 65.00000 | 39.43049 | 29.0295679 | -81.3024260 | 0.010000 | linear sampled ease |
| 1500 | 29.0186030 | -81.3004237 | 0.230000 | 350.20737 | 81.78147 | 65.00000 | 39.43049 | 29.0321456 | -81.3030831 | 0.010000 | linear sampled ease |
| 1620 | 29.0186030 | -81.3004237 | 0.230000 | 350.00498 | 82.36045 | 65.00000 | 39.43049 | 29.0331767 | -81.3033459 | 0.010000 | linear sampled ease |
| 1710 | 29.0186030 | -81.3004237 | 0.230000 | 349.90334 | 82.65186 | 65.00000 | 39.43049 | 29.0337567 | -81.3034937 | 0.010000 | linear sampled ease |
| 1800 | 29.0186030 | -81.3004237 | 0.230000 | 349.87118 | 82.74416 | 65.00000 | 39.43049 | 29.0339500 | -81.3035430 | 0.010000 | linear sampled ease |

## PANO-MAIN

360 spherical, largest offered 2:1 PNG. Previz shows a rectilinear inspection direction only.

Project name: **PANO-MAIN**. Dimensions: **largest available 2:1 size (read UI maximum)**. FPS **30**. Rendered frames **1**, range **0–0**. Date **2026-10-24**, Time of Day **20:35:00 GMT** (16:35 EDT). Camera Target **OFF**. Roll **0°**.

Render **one 360 spherical PNG, largest offered 2:1 dimensions**, attribution visible, texture quality High. Save under **`footage/raw/PANO-MAIN/`** as `pano.png`.

First-key sun azimuth **238.35°**, elevation **25.87°**. Closest optical-axis separation **147.4°**.

30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.

Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/PANO-MAIN.csv).

| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 0 | 29.0200240 | -81.3006331 | 0.050000 | 95.10847 | 57.31256 | 85.00000 | 54.53644 | 29.0199739 | -81.2999958 | 0.010000 | hold |

