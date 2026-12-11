# Matchday 27: 3D Camera Presets (`SHOTLIST.md`)

All cameras sit inside one shared React Three Fiber scene (`BRIEF.md` 5, 6.5).
Coordinates are in **metres from the centre mark `(0, 0, 0)`** (`+X` = East, `-X` = West / press-box side, `+Y` = Up, `-Z` = North / away goal, `+Z` = South / own goal).

---

## 1. Sun & Lighting Baseline

- **Match date:** Saturday, October 24, 2026 (`EDT`)
- **Kickoff sun (`4:40 p.m. EDT`):** Elevation `24.7°`, Azimuth `238.9°` (WSW) -> light direction `(-0.778, 0.418, +0.470)`
- **Dusk / Full time (`6:35 p.m. EDT`):** Elevation `1.8°`, Azimuth `255.4°` (WSW) -> light direction `(-0.967, 0.031, +0.252)`

---

## 2. Section 0 Continuous Globe-to-Stadium Move

- **Visual:** MapLibre globe of USGS imagery. The opening is a district-scale Sentinel-2 cloudless image over Kween District (shorter side 18 km, never closer than 15 km), pulling out to the globe in one move. Then the great-circle arc, Florida, Volusia County, DeLand, the north-up Spec Martin aerial, and handover. The final aerial is the USDA NAIP crop in `public/aerial/spec-martin.jpg`.
- **Arc:** Raised great-circle from Cheminy, Kween District (`1.41° N, 34.58° E`, rounded to 2 decimals on purpose) to the measured field centre (`29.020078° N, 81.300012° W`). Do not store a more precise home coordinate, and do not zoom closer than district scale over that point.
- **Field:** Long axis `2.61°` clockwise from true north. The procedural stadium rotates to that bearing. The main stand stays on the west sideline. Centre mark at the scene origin.
- **Handover:** At progress `0.86` the map is replaced by the same crop on the R3F ground, camera still north-up, then the map's WebGL context is released. The camera then tilts toward the `aerial` preset while the pitch grows, lines draw, seat tiers extrude, the west roof follows, and the lights rise (`src/lib/stadium/handover.ts`). Grass and stands match the photo, then ease to the model palette as the photo fades to paper from `0.92` to `0.98`. Globe and stadium geometry are not on screen together.

---

## 3. Broadcast Camera Presets (`BRIEF.md` 6.5)

`src/lib/stadium/presets.ts` is the source of truth; `tests/presets.test.ts` and `tests/camera-shots.test.ts` enforce the rules below. Section assignment lives in `src/lib/sections/registry.ts` (`defaultPreset`, `cameraTransition`).

| Preset ID | Broadcast Role | Position `(x, y, z)` m | Look-At Target `(x, y, z)` m | FOV (`deg`, vertical) | Portrait frame (aspect < 1) | Section(s) |
|---|---|---|---|---|---|---|
| `globe-elgon` | Section 0 start (over Mount Elgon on stylised globe) | Spline start `(0, 290, 165)`, x1.75 on portrait | `(0, -18, 0)` | `42` | Pulled back x1.75 | `0` Pre-match (scroll start) |
| `aerial` | Aerial / blimp establishing | `(-78, 86, 98)` | `(0, 0, 0)` | `42` | FOV widened (`fitFovToAspect`) | `0` Pre-match (arrival), `1` Team news |
| `second-half` | Aerial for the transfer graphics | `(-78, 86, 98)` (as `aerial`) | `(0, 0, 0)` | `42` | `(-6, 112, 44)` to `(0, 0, 8)`, FOV `50` (pitch fills the phone, no paper) | `5` Second half |
| `main` | Main camera (West halfway gantry, under the roof in front of the press box) | `(-50.5, 10.4, 0)` | `(-13.3, 0, 0)` | `40` | Same frame (pans with the ball in live play) | `3` First half: kickoff cut, every live beat, added time. Bottom edge cuts the near-side pitch-side boards just beyond the touchline |
| `tight` | Tight camera (beside main, ball-carrier view) | `(-46, 16, 6)` | `(4, 0, -6)` | `34` | FOV widened | `7` Stoppage time |
| `high-tactical` | High tactical camera (full outfield shape) | `(-82, 46, 0)` | `(0, 0, 0)` | `48` | `(-112, 84, -5)` to `(0, 0, -5)`, FOV `70` | `3` First half: `12'` Gripper replay (landscape; portrait uses `behind-goal-south`) |
| `18yd-south` | 18-yard camera (West side, own penalty area) | `(-56, 18, 36)` | `(0, 0, 36)` | `40` | FOV widened | Available |
| `18yd-north` | 18-yard camera (West side, attack penalty area) | `(-56, 18, -36)` | `(0, 0, -36)` | `40` | FOV widened | Available |
| `behind-goal-south` | High behind-goal, own goal end (looking North, attacking up the screen) | `(0, 64, 94)` | `(0, 0, 4)` | `40` | `(0, 102, 60)` to `(0, 0, 8)`, FOV `60` | `2` Team sheet (4-3-3, own goal at the bottom per BRIEF 6.4); `3` First half: every replay on portrait screens; `39'` replay at every width |
| `behind-goal-north` | High behind-goal (North end, looking South) | `(0, 28, -76)` | `(0, 0, 8)` | `50` | FOV widened | Available |
| `reverse` | Reverse angle (East stand, **replays only**) | `(66, 26, 0)` | `(0, 0, 0)` | `46` | `(112, 84, -5)` to `(0, 0, -5)`, FOV `70` | `3` First half: `31'` Mukwano replay on landscape screens, labelled "Reverse-angle replay" (never live; portrait uses `behind-goal-south`) |
| `half-time` | Half-time, high over the empty pitch (not live play). A very slow drift while it is on screen: yaw ±1.5° about the target over 48 s and a ±0.6% dolly over 37 s, easing in and out with the preset; rendered camera only, the resolved pose stays a function of scroll (`drift.ts`) | `(-74, 92, 18)` | `(0, 0, 2)` | `40` | `(-8, 116, 64)` to `(0, 0, 4)`, FOV `58` (behind the south goal, pitch runs up the screen) | `4` Half-time |
| `home-end` | Home end: the West (home) stand from the East touchline, **crowd shot, replayOnly** | `(24, 9, 30)` | `(-46, 5.5, -2)` | `40` | `(6, 10, 4)` to `(-46, 5.5, -1)`, FOV `52` | `6` Home end (supporters' card display) |
| `dusk` | Dusk establishing (Full time), from the south-east corner | `(16, 21, 74)` | `(-8, 3, -8)` | `46` | FOV widened | `8` Full time (sun drops, floodlights come on) |


---

## 3. Rules Enforced by the Camera Rig

1. **180-degree rule (`BRIEF.md` 6.5):** Every live-play camera (`main`, `tight`, `high-tactical`, `18yd-south`, `18yd-north`) stays on the West (`x < 0`) press-box side, at every width (a live shot's portrait frame too). Live beats are `main` only.
2. **Replays may use any angle:** `reverse` (`x > 0`, East stand) is `replayOnly` and appears only in a replay. On portrait screens every section 3 replay uses `behind-goal-south` (shot `portraitPreset`), so the pitch runs up the screen and fills it; the broadcast bug names the angle on screen. `home-end` is also `replayOnly`: a crowd shot, never live play.
3. **Transitions (registry `cameraTransition`):** the camera pose is a pure function of scroll. Each section's entry window runs from its top at the viewport bottom to its top at 35% from the top. `scrub` sections ease (smootherstep) from the previous pose into their preset across that window; `cut` sections (live play) hard-cut at the window's midpoint. The rig adds only a short damped follow (rate 14/s) to smooth wheel and touch steps, and skips it for cuts. Replay wipes (`280 ms`) are a DOM overlay over a cut.
4. **Section shots (section 3):** a section may declare `shots` (registry): live and replay beats, each with a marker element `#shot-<id>` and the same entry window as a section. First half: kickoff cut to `main`; per moment `<id>-live` (`main`) then `<id>-replay` (second preset); then `board` (`main`). Into and out of every replay is a `wipe`: the cut happens under a 280 ms DOM wipe (130 ms in, cut at full cover, 150 ms out). The **wipe latch** (`src/lib/stadium/wipeLatch.ts`) holds the shot on screen and only moves to the scroll's target while the wipe covers the frame, so the camera, telestration and broadcast graphics switch together and the switch is never seen. Shots crossed during a wipe fold into it. No wipe plays in the first 900 ms on the page (reload mid-section).
5. **Live play pans:** during a live beat the main camera stays where it is and turns its look-at along the touchline toward the ball's bearing (fully on portrait screens, 50% on wide screens). A pure function of scroll (`resolveShotFor`).
6. **Still fallbacks:** `scripts/render-preset-stills.mjs` captures one still per preset ID into `public/stills/<preset>.png` and a portrait still `public/stills/<preset>-390.webp` (the preset's portrait frame), plus each section 3 replay with its telestration drawn (`public/stills/moves/<move>-<1440|390>.webp`, lines only; 390 from behind the goal). The still route follows the shot on screen and crossfades; replay labels are DOM text placed with the frame the still was rendered with.
7. **Portrait viewports:** presets with a `portrait` frame use it when the viewport aspect is below 1; others keep their landscape frame and widen the FOV so horizontal coverage never drops below what an aspect of 0.62 shows (`fitFovToAspect`, capped at 75 deg).
8. **Light (section 8):** `MatchLighting` turns the kickoff sun to the dusk sun (`DUSK_SUN_POSITION`) across the full-time entry window; the four floodlights are real spot lights that come up tower by tower (always mounted at intensity 0). No bloom pass.
