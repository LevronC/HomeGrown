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

- **Visual:** Stylised matte globe (paper `#FFFFFF` / `#F5F1EC` land, Stetson green `#095540` sea/accents, Natural Earth public-domain country outlines) oriented so DeLand, FL (`29.0201° N, 81.3000° W`) aligns with the stadium's centre-mark origin `(0, 0, 0)`.
- **Arc:** Thin curve drawn from Mount Elgon, Kween District, Uganda (`1.4200° N, 34.5500° E`) to Spec Martin Stadium, DeLand (`29.0201° N, -81.3000° W`).
- **Camera move:** One continuous scroll-driven camera curve starting framed above East Africa (`globe-start`), tracking along the great-circle arc across the Atlantic (`globe-mid`), and descending into the `aerial` stadium preset `(-78, 86, 98)` -> `(0, 0, 0)` on one quintic curve (no speed bumps, level horizon).
- **Handover (no translucency):** schedule in `src/lib/stadium/handover.ts` (Section 0 progress `t`). Globe finishes turning at `0.60`; every globe surface blends its colour into the ground plinth colour over `0.48 to 0.64` and is hidden at `0.64` (exactly ground-coloured, so the swap is invisible). The stadium then assembles, all opaque, all scaled from zero: pitch surface `0.64 to 0.72`, Law 1 lines centre-out `0.70 to 0.82`, stands `0.78 to 0.90`, goals `0.79 to 0.85`, floodlights `0.88 to 0.97`. Globe and stadium are never on screen together (`npm run check:transitions` probe).

---

## 3. Broadcast Camera Presets (`BRIEF.md` 6.5)

`src/lib/stadium/presets.ts` is the source of truth; `tests/presets.test.ts` and `tests/camera-shots.test.ts` enforce the rules below. Section assignment lives in `src/lib/sections/registry.ts` (`defaultPreset`, `cameraTransition`).

| Preset ID | Broadcast Role | Position `(x, y, z)` m | Look-At Target `(x, y, z)` m | FOV (`deg`, vertical) | Portrait frame (aspect < 1) | Section(s) |
|---|---|---|---|---|---|---|
| `globe-elgon` | Section 0 start (over Mount Elgon on stylised globe) | Spline start `(0, 290, 165)`, x1.75 on portrait | `(0, -18, 0)` | `42` | Pulled back x1.75 | `0` Pre-match (scroll start) |
| `aerial` | Aerial / blimp establishing | `(-78, 86, 98)` | `(0, 0, 0)` | `42` | FOV widened (`fitFovToAspect`) | `0` Pre-match (arrival), `1` Team news, `5` Second half, `6` Home end |
| `main` | Main camera (West halfway, press box) | `(-70, 27, 0)` | `(0, 0, 0)` | `50` | FOV widened | `3` First half live opening (hard cut) |
| `tight` | Tight camera (beside main, ball-carrier view) | `(-46, 16, 6)` | `(4, 0, -6)` | `34` | FOV widened | `4` Half-time, `7` Stoppage time |
| `high-tactical` | High tactical camera (full outfield shape) | `(-82, 46, 0)` | `(0, 0, 0)` | `48` | FOV widened | `3` First half: `12'` Gripper replay |
| `18yd-south` | 18-yard camera (West side, own penalty area) | `(-56, 18, 36)` | `(0, 0, 36)` | `40` | FOV widened | Available |
| `18yd-north` | 18-yard camera (West side, attack penalty area) | `(-56, 18, -36)` | `(0, 0, -36)` | `40` | FOV widened | Available |
| `behind-goal-south` | High behind-goal, own goal end (looking North, attacking up the screen) | `(0, 64, 94)` | `(0, 0, 4)` | `40` | `(0, 102, 60)` to `(0, 0, 8)`, FOV `60` | `2` Team sheet (4-3-3, own goal at the bottom per BRIEF 6.4); `3` First half: `44'` replay |
| `behind-goal-north` | High behind-goal (North end, looking South) | `(0, 28, -76)` | `(0, 0, 8)` | `50` | FOV widened | Available |
| `reverse` | Reverse angle (East stand, **replays only**) | `(66, 26, 0)` | `(0, 0, 0)` | `46` | FOV widened | `3` First half: `31'` Mukwano replay (never live) |
| `dusk` | Dusk establishing (Full time) | `(34, 18, 66)` | `(-4, 4, -10)` | `46` | FOV widened | `8` Full time |

---|---|---|---|---|---|
| `globe-elgon` | Section 0 start (over Mount Elgon on stylised globe) | Continuous spline start over `(1.42° N, 34.55° E)` | Globe tangent toward DeLand | `42` | `0` Pre-match (scroll start) |
| `aerial` | Aerial / blimp establishing | `(-78, 86, 98)` | `(0, 0, 0)` | `42` | `0` Pre-match (arrival), `5` Second half, `6` Home end (pulls wide) |
| `main` | Main camera (West halfway press box) | `(-64, 24, 0)` | `(0, 0, 0)` | `46` | `2` Team sheet, `3` First half live opening |
| `tight` | Tight camera (beside main, ball-carrier view) | `(-46, 16, 6)` | `(4, 0, -6)` | `34` | Available in camera rig; `7` Stoppage time touchline framing |
| `high-tactical` | High tactical camera (full outfield shape) | `(-82, 46, 0)` | `(0, 0, 0)` | `48` | `3` First half: `12'` Gripper showpiece replay |
| `18yd-south` | 18-yard camera (West side, own penalty area) | `(-56, 18, 36)` | `(0, 0, 36)` | `40` | Available in camera rig (`BRIEF.md` 6.5) |
| `18yd-north` | 18-yard camera (West side, attack penalty area) | `(-56, 18, -36)` | `(0, 0, -36)` | `40` | Available in camera rig (`BRIEF.md` 6.5) |
| `behind-goal-south` | High behind-goal (South end, looking North) | `(0, 28, 76)` | `(0, 0, -8)` | `50` | `3` First half: `44'` Floor-Level Localization replay |
| `behind-goal-north` | High behind-goal (North end, looking South) | `(0, 28, -76)` | `(0, 0, 8)` | `50` | Available in camera rig (`BRIEF.md` 6.5) |
| `reverse` | Reverse angle (East stand, **replays only**) | `(66, 26, 0)` | `(0, 0, 0)` | `46` | `3` First half: `31'` Mukwano replay (never used for live play) |
| `dusk` | Dusk establishing (Full time) | `(34, 18, 66)` | `(-4, 4, -10)` | `46` | `8` Full time |

---

## 3. Rules Enforced by the Camera Rig

1. **180-degree rule (`BRIEF.md` 6.5):** Every live-play camera (`main`, `tight`, `high-tactical`, `18yd-south`, `18yd-north`) stays on the West (`x < 0`) press-box side.
2. **Replays only:** `reverse` (`x > 0`, East stand) is flagged `replayOnly: true` and is only selectable during replay transitions (never live play).
3. **Transitions (registry `cameraTransition`):** the camera pose is a pure function of scroll. Each section's entry window runs from its top at the viewport bottom to its top at 35% from the top. `scrub` sections ease (smootherstep) from the previous pose into their preset across that window; `cut` sections (live play) hard-cut at the window's midpoint. The rig adds only a short damped follow (rate 14/s) to smooth wheel and touch steps, and skips it for cuts. Replay wipes (`280 ms`) are a DOM overlay over a cut.
4. **Still fallbacks:** `scripts/render-preset-stills.mjs` captures one still per preset ID into `public/stills/<preset>.webp` (or `.png`) so `prefers-reduced-motion` and no-WebGL devices crossfade cleanly without running WebGL.
5. **Portrait viewports:** presets with a `portrait` frame use it when the viewport aspect is below 1; others keep their landscape frame and widen the FOV so horizontal coverage never drops below what an aspect of 0.62 shows (`fitFovToAspect`, capped at 75 deg).
