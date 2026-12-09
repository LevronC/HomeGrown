# Earth Studio shot list — measured design pass

Source geometry: [PITCH.md](PITCH.md). [SHOT_CARDS.md](SHOT_CARDS.md) gives the values to type and links to every reference keyframe. Conventions and required checks: [EARTH_STUDIO.md](EARTH_STUDIO.md). All shots 30 fps, roll 0. Geographic positions are OSM-registered estimates, not surveyed placements. Local camera height is above turf; literal altitude assumes G=10 m AMSL until checked.

Kickoff: Saturday 24 October 2026, 16:40 EDT = 20:40 UTC. Pre-match: 16:35 EDT. Full time: 18:35 EDT. Main/live cameras stay west; east reverse is replay-only. No Earth Studio shot for player portrait, half-time or stoppage-time board.

| Render order / ID | Type | Frames | Start lat, lon | Height above turf | Pan / tilt / H FOV / V FOV | UTC | Worst tested margin |
|---|---|---:|---|---:|---|---|---|
| TEST | GRAPHIC | 1 | 29.0199840, -81.3010742 | 60.0 m | 90.6117 / 54.7500 / 91.0 / 59.57° | 20:40 | 6.15% |
| shot-0-prematch | MOVING | 2401 | 1.1377800, 34.5602800 | 900000.0 m | 90.6117 / 0.0000 / 55.0 / 32.64° | 20:35 | — |
| shot-2-teamsheet | GRAPHIC | 1 | 29.0199840, -81.3010742 | 60.0 m | 90.6117 / 54.7500 / 91.0 / 59.57° | 20:40 | 6.15% |
| shot-3a-gripper | GRAPHIC | 1 | 29.0199864, -81.3013308 | 115.0 m | 90.6117 / 48.5188 / 72.0 / 44.46° | 20:52 | 11.27% |
| shot-3b-mukwano | GRAPHIC | 1 | 29.0199623, -81.2987648 | 80.0 m | 270.6117 / 56.2945 / 80.0 / 50.53° | 21:11 | 7.53% |
| shot-3c-localization | GRAPHIC | 1 | 29.0186893, -81.3000114 | 85.0 m | 0.6117 / 59.1637 / 80.0 / 50.53° | 21:24 | 14.99% |
| 18-yard-north | GRAPHIC | 1 | 29.0202877, -81.3012245 | 75.0 m | 106.2010 / 58.9665 / 85.0 / 54.54° | 20:52 | 13.12% |
| 18-yard-south | GRAPHIC | 1 | 29.0196832, -81.3012319 | 75.0 m | 75.0224 / 58.9665 / 85.0 / 54.54° | 20:52 | 13.69% |
| behind-goal-north | GRAPHIC | 1 | 29.0213959, -81.2999785 | 95.0 m | 180.6117 / 58.9214 / 80.0 / 50.53° | 21:24 | 8.88% |
| shot-5-secondhalf | MOVING | 241 | 29.0186419, -81.3016087 | 160.0 m | 45.6117 / 53.9726 / 65.0 / 39.43° | 21:45 | — |
| shot-8-fulltime | MOVING | 181 | 29.0193115, -81.3023188 | 160.0 m | 70.6117 / 56.3099 / 65.0 / 39.43° | 22:35 | — |
| ORBIT | MOVING | 3600 | 29.0200573, -81.3028689 | 220.0 m | 90.6117 / 51.8428 / 73.0 / 45.20° | 20:35 | — |
| shot-6-homeend | MOVING | 1801 | 29.0186030, -81.3004237 | 220.0 m | 14.7923 / 36.6400 / 65.0 / 39.43° | 22:15 | — |
| PANO-MAIN | PANO | 1 | 29.0200240, -81.3006331 | 40.0 m | 95.1085 / 57.3126 / 85.0 / 54.54° | 20:35 | — |

## Motion, lighting and exceptions

- TEST and team sheet use the same west camera, centred across the fitted halfway line. The position is about 43 m behind the estimated press box centre to meet the 5% margin under the specified errors. For each GRAPHIC shot the model perturbs height by ±10 m and FOV by ±5° using either calibrated axis. Worst margin **6.15%**. See [the framing results](previz/validation.json).
- Pre-match follows a **12434 km** great circle in a 60 s globe transfer, then settles into TEST over 20 s. The camera rises from about 900 to 4200 km, descends to 2 km, then settles 60 m above the turf. The reference samples the arc every frame. The manual table uses fewer controls and approximates it between keys.
- The 80 s master exceeds the original 6 s and the brief's first 15 s pacing priority. For the edit, take a short Uganda establishing excerpt and cut to the last few seconds of the Florida landing. At 20:35 GMT Uganda is at night (sun **-73.6°**). A daylight excerpt requires lighting that insert separately, for example at 13:00 GMT on the same date, while keeping 20:35 GMT for Florida.
- Second half moves on an 8 s arc and full time drifts for 6 s from the west, both easing through the first and last 10% in the reference. These are finite moves. The full-time camera faces east with the dusk light behind it. The reverse is replay only and faces the light in azimuth. If the reverse mesh is unreadable, use the west high tactical geometry at 21:11 GMT.
- ORBIT follows a **280 m radius** at **220 m above turf**, advancing 0.1° per frame around a fixed target. Render **0–3599** so frame 3600 does not duplicate the first frame. The model minimum stadium margin is **9.17%**. Use the native orbit setup and compare its cardinal frames to the table before rendering.
- Home end is a fixed viewpoint 220 m above the stadium turf. It turns from turf to Elizabeth Hall with Woodland Boulevard in view over 60 s at a reference peak rate under 4°/s. It avoids a flight over town. A shorter cut can start partway through the move.
- PANO covers every azimuth, including the sun, at 40 m above turf. Confirm the press box roof in 3D before committing.
- The model cleared the four envelope corner rays for GRAPHIC views against the stand proxy boxes. The front of the solid west stand proxy can cross the near touchline in TEST. The actual seating slopes. Inspect the entire touchline and halfway line as well as the corner points in the TEST render. If the real stand hides the line, the west high tactical view is the measured fallback while the main position is adjusted. Masts, trees and mesh detail require Earth Studio inspection.
- There was no source ESP in the specified search, so project files were skipped. The exact sampled moves and the manual approximations are both documented in the cards.

## Coordinate sources

The Mount Elgon target at 1.13778, 34.56028 is near the caldera. Kween District is on the northern slopes at approximately 1.41667, 34.51667. [Uganda Wildlife Authority management plan](https://ugandawildlife.org/wp-content/uploads/2023/03/MT-ELGON-NATIONAL-PARK-GENERAL-MANAGEMENT-PLAN-2022.pdf#page=19), [Kween District overview](https://www.kween.go.ug/lg/overview).

[University of North Florida Elizabeth Hall record](https://digitalcommons.unf.edu/historical_architecture_main/1141/): 29.03395, −81.303543. This archival coordinate is a targeting reference, not a surveyed roof point. [OSM Woodland Boulevard way 1364197541](https://www.openstreetmap.org/way/1364197541): target reference 29.0302208, −81.3034768. Archived local source geometry: `ref/stadium/osm-town.xml`.

## Previz

Run `python3 scripts/serve-previz.py`, open http://127.0.0.1:8765/lab/previz/. Standalone local server, not attached to a production Next app. Choose camera, play motion, compare horizontal/vertical FOV and error offsets. The global leg is explicitly a schematic; town landmarks appear as labelled points beyond the supplied still. This cannot approve the appearance of missing globe/town imagery. Screenshots per shot, plus middle/end frames for moves, are in `docs/previz/`.
