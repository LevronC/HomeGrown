# Matchday 27: Procedural Pitch & Stadium Geometry

Standard **IFAB Law 1** `105 m x 68 m` pitch centred at `(0, 0, 0)` in a Three.js right-handed metric frame (`1 unit = 1 m`), with the stylised stadium built around it (`BRIEF.md` 2.1, 6.1).

---

## 1. Coordinate Frame

- **Origin `(0, 0, 0)`:** Centre mark on the playing surface (`y = 0`).
- **`+Y`:** Up (sky).
- **`-Z` / `+Z`:** North (`-52.5 m`, away goal line) / South (`+52.5 m`, own goal line). Field runs north-south.
- **`+X` / `-X`:** East (`+34.0 m`, team's right when attacking North) / West (`-34.0 m`, team's left; **WEST main stand & press box side**).

---

## 2. IFAB Law 1 Pitch Dimensions (`105 m x 68 m`)

| Element | Dimension / Coordinate | Law 1 Spec |
|---|---|---|
| Touchlines | `L = 105.0 m` (`z ∈ [-52.5, +52.5]`, `x = ±34.0`) | `100–110 m` international |
| Goal lines | `W = 68.0 m` (`x ∈ [-34.0, +34.0]`, `z = ±52.5`) | `64–75 m` international |
| Line width | `0.12 m` (`12 cm`), uniform | Max `12 cm`; lines belong to areas they bound |
| Halfway line | `z = 0`, `x ∈ [-34.0, +34.0]` | Divides pitch into two halves |
| Centre mark & circle | `(0, 0, 0)`, `r = 9.15 m` | `9.15 m` (`10 yd`) |
| Goals (each end) | Posts at `x = ±3.66 m`, `z = ±52.5`, height `2.44 m`, net depth `2.0 m` | `7.32 m` inside-to-inside × `2.44 m` crossbar |
| Goal area (each end) | `x ∈ [-9.16, +9.16]` (`18.32 m` wide), `5.5 m` deep (`|z| ∈ [47.0, 52.5]`) | `5.5 m` from inside of posts |
| Penalty area (each end) | `x ∈ [-20.16, +20.16]` (`40.32 m` wide), `16.5 m` deep (`|z| ∈ [36.0, 52.5]`) | `16.5 m` from inside of posts |
| Penalty mark (each end) | `(0, 0, ±41.5)` (`11.0 m` from goal line) | `11.0 m` |
| Penalty arc (each end) | `r = 9.15 m` around `(0, 0, ±41.5)`, drawn outside penalty area only (`|z| < 36.0`, `dx = ±7.3125 m`) | `9.15 m` radius outside penalty area |
| Corner arcs | `r = 1.0 m` quarter-circles inside `(±34.0, 0, ±52.5)` | `1.0 m` |

---

## 3. Surrounding Stylised Stadium (Inspired by Spec Martin)

- **Turf & mowing stripes:** `105 x 68 m` playing surface plus `5.0 m` grass/track apron (`115 x 78 m` total turf/apron footprint), with alternating matte mowing bands along `X` (or `Z`, ~`5.83 m` per strip = 18 bands across `105 m`).
- **West main stand & press box (`x < -39 m`):** Tiered main grandstand along the West touchline (`z ∈ [-50, +50]`), Stetson green (`#095540`) seating decks, crisp white fascia/roof canopy (`~14 m` eave height), and elevated central press box (`z ∈ [-14, +14]`, `y ≈ 11–15 m`).
- **East stand (`x > +39 m`):** Opposite lower stand (`z ∈ [-48, +48]`, `~9 m` height) in matching Stetson green and white.
- **North & South ends (`|z| > 58 m`):** Simple perimeter boundary walls / low end terraces and white ad-free fascia so sightlines stay clean from behind-goal cameras.
- **Four floodlight towers:** At the four stadium corners `(±48, 0, ±62)`, `~30 m` tall matte white/steel masts with angled luminaire heads (unlit/subtle in late-afternoon sun; no neon or heavy bloom).

---

## 4. Kickoff Sun Vector (`4:40 p.m. EDT`, Oct 24, 2026)

From NOAA solar calculation (`29.0201° N, 81.3000° W`, `UTC-4`):
- **Kickoff (`16:40 EDT`):** Elevation `24.7°`, Azimuth `238.9°` (WSW) -> directional light unit vector toward sun: `(-0.778, 0.418, +0.470)` (placed at distance `140 m`: `(-109, 59, 66)`).
- **Full time (`18:35 EDT`):** Elevation `1.8°`, Azimuth `255.4°` (dusk WSW) -> `(-0.967, 0.031, +0.252)`.
