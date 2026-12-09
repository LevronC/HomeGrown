import json,math,csv
from pathlib import Path
P=Path(__file__).resolve().parents[1];d=json.loads((P/'lab/previz/shots.json').read_text());m=d['measurement'];v=json.loads((P/'docs/previz/validation.json').read_text());g=d['pitch'];shots=d['shots']
fmt=lambda x:f'{x:.7f}'
text=f'''# Spec Martin: measured turf and fitted pitch

Shot-design pass, 9 December 2026. **{m['pitch'][0]} × {m['pitch'][1]} m**, within [IFAB Law 1’s general dimensions](https://www.theifab.com/laws/latest/the-field-of-play/#dimensions). The international minimum width is 64 m. Nominal runoff is at least **3 m** inside the traced turf. All numbers below are image-derived estimates, not a survey.

## Source and calibration

Searched Downloads, Desktop and Movies recursively for TEST-main-camera names. Downloads contained three MP4s and one JPEG snapshot, no matching ZIP or ESP. Newest MP4 `(2)` is a distorted panoramic baseball-ground view and is retained but rejected for measurement. `(1)` is the newer valid top-down football render; the original is byte identical to `(1)`. The JPEG snapshot is not needed for measurement. Copied all three without moving originals. Frame 0 of `(1)` was decoded to `footage/raw/TOPDOWN/still.png`, **3840 × 2160**, original clip 30 fps / 15.033333 s. PNG preserves the decoded pixels; it cannot undo MP4 compression.

`measure-stadium.py` samples every one of the 21 transverse lines from north goal line to south goal line (5 yd = 4.572 m), at 12 columns each: 252 observations. It fits y = a + b·x + c·distance by least squares. Independently fits both sidelines with 35 observations each, using 48.77 m separation. Seeds and all observations are stored in `ref/stadium/measurements.json`. Brightness peaks within narrow manually selected line windows supply line centres. No guessed field size sets the scale.

| Measurement | Result |
|---|---:|
| Across-field scale | {m['pixelsPerMetre'][0]:.5f} px/m |
| Along-field scale | {m['pixelsPerMetre'][1]:.5f} px/m |
| Yard-line RMS residual | {m['lineFitRmsPx']:.3f} px / {m['lineFitRmsM']:.3f} m |
| Sideline RMS residual | {m['sidelineFitRmsPx']:.3f} px / {m['sidelineFitRmsPx']/m['pixelsPerMetre'][0]:.3f} m |
| Axis scale discrepancy | {m['axisScaleDifferencePercent']:.3f}% |
| Field bearing, north-going long axis | {m['bearingDeg']:.3f}° clockwise from north |
| Full turf envelope, length × width | {m['envelopeDimensionsM'][1]:.2f} × {m['envelopeDimensionsM'][0]:.2f} m |
| OSM envelope, length × width | {m['osmEnvelopeDimensionsM'][1]:.2f} × {m['osmEnvelopeDimensionsM'][0]:.2f} m |
| Usable inscribed turf rectangle | {m['usableTurfRectangle'][0]} × {m['usableTurfRectangle'][1]} m |
| Fitted pitch | {m['pitch'][0]} × {m['pitch'][1]} m |
| Pitch centre shift from midfield | {-m['pitchOffsetNorthM']:.2f} m south, {m['pitchOffsetEastM']:.2f} m east |
| Turf outline centroid | {fmt(m['turfCentroidLatLon'][0])}, {fmt(m['turfCentroidLatLon'][1])} |
| Gridiron midfield reference | {fmt(m['origin'][0])}, {fmt(m['origin'][1])} |
| Pitch centre | {fmt(g['center']['lat'])}, {fmt(g['center']['lon'])} |

The 0.14% axis discrepancy is small, but retained as separate X/Y scales rather than silently forced to equality. A line-fit residual describes internal consistency, not geographic accuracy. Manual turf tracing is estimated ±0.5 m; blurred fence/stand edges ±1 m. Use at least ±0.3 m dimensional uncertainty from scale/line selection, plus the boundary tracing uncertainty. Bearing is approximately ±0.1°. These are practical error allowances, not statistically established confidence intervals.

## Rounded turf and largest fit

There is no literal four-corner turf rectangle: the northern end is rounded, and the southern edge is slightly irregular. The cyan polygon follows the grass/hardscape boundary, excluding the apron. Its bounding envelope includes non-grass at the curved corners. The orange **{m['usableTurfRectangle'][0]} × {m['usableTurfRectangle'][1]} m** rectangle is the inscribed runoff envelope; it must not be mistaken for the entire turf boundary.

The fit searches all whole-metre Law 1 lengths and shifts the rectangle along the field axis in 5 cm steps. At each position it finds the widest rectangle that stays inside the polygon along its whole length, reserves 3 m on all sides and rounds down to whole metres. It selects the largest area, then the largest spare width. The result is **{m['pitch'][0]} × {m['pitch'][1]} m**. Uncertainty in tracing is greater than the spare width: a fit with 3.5 m of modeled runoff is **{m['bufferedPitch']['length']} × {m['bufferedPitch']['width']} m**, if the boundary check calls for more tolerance. The reported fit aligns to the gridiron bearing. Rotated pitches are outside the design.

`node scripts/compute-pitch.mjs --file docs/ref/stadium/corners.json` was rerun. Defaults now reserve 3 m, round down to whole metres with a 1 mm numerical tolerance, and use the general Law 1 maxima 120 × 90 m. Output: `ref/stadium/pitch-geometry.json`; compliant general Law 1, not international.

## Georeference and source disagreement

Camera longitude/latitude/altitude were blank and no ESP accompanied these renders. Thus **camera-based reference is unavailable**; there are not two independent georeferences to compare.

Overpass query around (29.0201, −81.3000), radius 300 m, was rejected by the endpoint. The public [OSM map API](https://api.openstreetmap.org/api/0.6/map?bbox=-81.3031,29.0174,-81.2969,29.0228) returned the source geometry instead, archived in `osm-map.xml`. Matched [way 171896208](https://www.openstreetmap.org/way/171896208), named Spec Martin Stadium, sport american_football, with the same rounded north end and long sides. Way 171896209 is the broader stadium, not the turf.

Align the image turf-envelope centre to the OSM turf-envelope centre; preserve painted-line scale and image north-up orientation. OSM is used for translation only, not stretching the measured turf. Widths differ by {abs(m['osmEnvelopeDimensionsM'][0]-m['envelopeDimensionsM'][0]):.2f} m; north–south extents differ by {abs(m['osmEnvelopeDimensionsM'][1]-m['envelopeDimensionsM'][1]):.2f} m. Envelope matching is an approximate registration; allow at least ±4 m absolute position uncertainty, and potentially more because OSM is not surveyed here.

The turf outline centroid is **{m['wikipediaTurfCentroidDifferenceM']:.2f} m** from [Wikipedia's stadium point](https://en.wikipedia.org/wiki/Spec_Martin_Stadium), 29.020124, −81.300010. That point is a stadium label, not an independently surveyed centre mark. We do not translate the painted geometry merely to force agreement. No camera-versus-OSM arbitration is possible.

## Coordinates and track points

The following are the **inscribed runoff rectangle** corners, not painted or physical corners of the full rounded turf. For GRAPHIC tracking these four points lie on grass and can be placed numerically if supported, but they are not uniquely identifiable image features. Save their 3D tracking coordinates, or use identifiable yard-line intersections and recompute the homography. Do not click rounded turf corners while using these rectangle coordinates.

| Point | Latitude | Longitude |
|---|---:|---:|
'''
for name,p in m['corners'].items():text+=f'| {name.upper()} | {fmt(p[0])} | {fmt(p[1])} |\n'
text+='\nFull-turf **virtual bounding-envelope** coordinates (not physical corner landmarks):\n\n| Point | Latitude | Longitude |\n|---|---:|---:|\n'
for name,xy in m['fullTurfEnvelopeCorners'].items():text+=f'| {name.upper()} | {xy[0]:.7f} | {xy[1]:.7f} |\n'
text+='''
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
'''
for s in d['stands']:
 pts=s['footprint'];dist=lambda a,b:math.dist(a,b);text+=f"| {s['name']} | {dist(pts[0],pts[1]):.1f} × {dist(pts[1],pts[2]):.1f} m | {s['height']} m, **assumed** |\n"
text+='''
West/east stands are open bleachers in this imagery; their uniform box heights deliberately overstate front-row mass. The white structure west of the main stand is the provisional press-box footprint; verify its identification and roof height in Earth Studio before PANO-MAIN. Floodlight clusters appear near the west and east touchline ends (inspection pixels approximately (232,140), (230,473), (862,165), (858,478), in the 1280×720 inspection image). Trees are outside the east stadium edge and around the perimeter. Thin masts, roof details and tree heights cannot be excluded from a single nadir image.

## Reproduction and annotation

Run `.venv/bin/python scripts/measure-stadium.py`, then the compute-pitch command above. The annotated output is [topdown-annotated.png](ref/stadium/topdown-annotated.png). Local coordinate frame: x right/east across pitch; y north along pitch; metres. Centre mark uses the fitted east and north offsets from gridiron midfield. `pitch-geometry.json` uses this soccer centre as (0,0). The previz applies the offset once.
'''
(P/'docs/PITCH.md').write_text(text)
# Cards with exact full key tables, including per-frame orbit keys.
header='''# Earth Studio shot cards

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

'''
card=header;summary='''# Earth Studio shot list — measured design pass

Source geometry: [PITCH.md](PITCH.md). [SHOT_CARDS.md](SHOT_CARDS.md) gives the values to type and links to every reference keyframe. Conventions and required checks: [EARTH_STUDIO.md](EARTH_STUDIO.md). All shots 30 fps, roll 0. Geographic positions are OSM-registered estimates, not surveyed placements. Local camera height is above turf; literal altitude assumes G=10 m AMSL until checked.

Kickoff: Saturday 24 October 2026, 16:40 EDT = 20:40 UTC. Pre-match: 16:35 EDT. Full time: 18:35 EDT. Main/live cameras stay west; east reverse is replay-only. No Earth Studio shot for player portrait, half-time or stoppage-time board.

| Render order / ID | Type | Frames | Start lat, lon | Height above turf | Pan / tilt / H FOV / V FOV | UTC | Worst tested margin |
|---|---|---:|---|---:|---|---|---|
'''
(P/'docs/keyframes').mkdir(exist_ok=True)
for s in shots:
 k=s['keyframes'][0];kind=s['type'];id=s['id'];margin='—' if s['worstMargin'] is None else f"{100*s['worstMargin']:.2f}%";pano=kind=='PANO';target=kind=='MOVING' and id!='shot-0-prematch'
 summary+=f"| {id} | {kind} | {s['frames']} | {k['latitude']:.7f}, {k['longitude']:.7f} | {k['position'][2]:.1f} m | {k['pan']:.4f} / {k['tilt']:.4f} / {k['fov']:.1f} / {k['verticalFov']:.2f}° | {s['timeUTC']} | {margin} |\n"
 card+=f"## {id}\n\n"
 if s['note']:card+=s['note']+'\n\n'
 card+=f"Project name: **{id}**. Dimensions: **{'largest available 2:1 size (read UI maximum)' if pano else '3840 × 2160' if kind=='GRAPHIC' else '1920 × 1080'}**. FPS **30**. Rendered frames **{s['frames']}**, range **0–{s['frames']-1}**. "
 if id=='ORBIT':
  card+=f"Set timeline end at **{s['frames']}** for the closing key. "
 hour,minute=s['timeUTC'].split(':')
 card+=f"Date **2026-10-24**, Time of Day **{hour}:{minute}:00 GMT** ({int(hour)-4}:{minute} EDT). Camera Target **{'ON' if target else 'OFF'}**. Roll **0°**.\n\n"
 outputs={
  'PANO': ('one 360 spherical PNG, largest offered 2:1 dimensions','pano.png'),
  'GRAPHIC': ('one PNG frame, 3840 × 2160','still.png'),
  'MOVING': ('JPEG image sequence, maximum available quality, 1920 × 1080','frame-00000.jpg onward'),
 }
 format_notes,filename=outputs[kind]
 card+=f"Render **{format_notes}**, attribution visible, texture quality High. Save under **`footage/raw/{id}/`** as `{filename}`.\n\n"
 if kind=='GRAPHIC':
  card+=f"Worst tested turf-envelope margin **{margin}**. "
 if kind=='MOVING':
  card+=f"Reference peak pan/tilt rate **{s['peakAngularSpeedDegSec']:.3f}°/s**. "
 if 'greatCirclePeakDegSec' in s:
  card+=f"Peak travel rate about Earth's centre **{s['greatCirclePeakDegSec']:.3f}°/s**. "
 sun=s['sun']
 card+=f"First-key sun azimuth **{sun['azimuth']:.2f}°**, elevation **{sun['elevation']:.2f}°**. Closest optical-axis separation **{sun['minimumOpticalAxisSeparation']:.1f}°**. "
 if not pano:
  card+=f"The direct sun disk {'enters' if sun['diskInRectilinearFrame'] else 'stays outside'} the modeled view when above the horizon. "
 if id=='shot-0-prematch':
  card+=f"Florida endpoint solar elevation **{sun['endElevation']:.2f}°**. Mount Elgon starts at night at the requested time. A separate daylight insert at 13:00 GMT, then a cut to Florida at 20:35 GMT, is the alternate treatment. "
 card=card.rstrip()+'\n\n'
 if id=='shot-3b-mukwano':
  card+='If the backlit reverse is unreadable, use the west high tactical geometry at 21:11 GMT for the replay.\n\n'
 if id=='ORBIT':
  lat,lon,_=k['targetGeo']
  card+=f"""In **File → New → Quick Start → Orbit**, choose target **{lat:.7f}, {lon:.7f}**, radius **280 m**, constant height **220 m above turf**, clockwise and **120 s** at 30 fps. Align frame 0 to its coordinates below on the west field axis. Camera Target influence stays 100%. Inspect the generated timeline for uniform progress, checking the 900, 1800 and 2700 reference positions. Set the turn to finish on frame 3600 and render **0–3599**. If the template finishes on 3599 or eases at the seam, correct the timeline before rendering. The Quick Start's actual radius and timing in your editor require verification. Full stadium margin in the model **{100*v['orbitFullStadiumWorstMargin']:.2f}%**. [Google Earth Studio Orbit template](https://earth.google.com/studio/docs/the-basics/quick-starts/).

"""
 if kind=='GRAPHIC':
  card+='Track points: **NW, NE, SE, SW** of the inscribed turf/runoff rectangle below; all target altitudes G (provisional `0.010 km`). These are virtual grass points; keep them distinct from the outer envelope markers used to test framing. If numerical placement is unavailable, use identifiable gridiron intersections and record their actual metre coordinates.\n\n| Track | Latitude | Longitude |\n|---|---:|---:|\n'
  for name,xy in m['corners'].items():card+=f'| {name.upper()} | {xy[0]:.7f} | {xy[1]:.7f} |\n'
  card+='\n'
 card+='30-second check: correct stadium and west/east side; four outer turf-envelope corners visible for GRAPHIC views; no roof, mast or tree across those corners; camera clear of structures; horizon level/roll 0; projection mode correct; attribution legible; preview beginning/middle/end for motion. PANO: check all directions and seams with Time of Day enabled.\n\n'
 card+='Manual keyframes or Orbit checkpoints. Altitude corrections apply to both camera and target. [Complete reference keyframes CSV](keyframes/'+id+'.csv).\n\n| Frame | Lat° | Lon° | Alt km | Pan° | Tilt° | H FOV° | V FOV° | Tlat° | Tlon° | Talt km | Interpolation |\n|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|\n'
 rows=[]
 anchors={
  'shot-0-prematch': set(range(0,1801,90)) | set(range(1860,2401,60)) | {1980,2340},
  'shot-5-secondhalf': {0,12,24,72,120,168,216,228,240},
  'shot-8-fulltime': {0,9,18,54,90,126,162,171,180},
  'ORBIT': {0,900,1800,2700,3599,3600},
  'shot-6-homeend': {0,90,180,300,450,600,900,1200,1500,1620,1710,1800},
 }.get(id,{0})
 for k in s['keyframes']:
  row=[k['frame'],f"{k['latitude']:.7f}",f"{k['longitude']:.7f}",f"{k['altitudeKm']:.6f}",f"{k['pan']:.5f}",f"{k['tilt']:.5f}",f"{k['fov']:.5f}",f"{k['verticalFov']:.5f}",f"{k['targetGeo'][0]:.7f}",f"{k['targetGeo'][1]:.7f}",f"{k['targetGeo'][2]:.6f}",'hold' if kind!='MOVING' else 'linear sampled ease' if id!='ORBIT' else 'linear']
  rows.append(row)
  if k['frame'] in anchors:card+='| '+' | '.join(map(str,row))+' |\n'
 card+='\n'
 with (P/f'docs/keyframes/{id}.csv').open('w') as f:
  w=csv.writer(f);w.writerow(['frame','latitude_deg','longitude_deg','altitude_km','pan_deg','tilt_deg','horizontal_fov_deg','vertical_fov_deg','target_latitude_deg','target_longitude_deg','target_altitude_km','interpolation']);w.writerows(rows)
graphic_margin=min(item['worstMargin'] for item in v['graphicFraming'])
fly=next(s for s in shots if s['id']=='shot-0-prematch')
summary+=f"""
## Motion, lighting and exceptions

- TEST and team sheet use the same west camera, centred across the fitted halfway line. The position is about 43 m behind the estimated press box centre to meet the 5% margin under the specified errors. For each GRAPHIC shot the model perturbs height by ±10 m and FOV by ±5° using either calibrated axis. Worst margin **{100*graphic_margin:.2f}%**. See [the framing results](previz/validation.json).
- Pre-match follows a **{fly['greatCircleDistanceKm']:.0f} km** great circle in a 60 s globe transfer, then settles into TEST over 20 s. The camera rises from about 900 to 4200 km, descends to 2 km, then settles 60 m above the turf. The reference samples the arc every frame. The manual table uses fewer controls and approximates it between keys.
- The 80 s master exceeds the original 6 s and the brief's first 15 s pacing priority. For the edit, take a short Uganda establishing excerpt and cut to the last few seconds of the Florida landing. At 20:35 GMT Uganda is at night (sun **{fly['sun']['elevation']:.1f}°**). A daylight excerpt requires lighting that insert separately, for example at 13:00 GMT on the same date, while keeping 20:35 GMT for Florida.
- Second half moves on an 8 s arc and full time drifts for 6 s from the west, both easing through the first and last 10% in the reference. These are finite moves. The full-time camera faces east with the dusk light behind it. The reverse is replay only and faces the light in azimuth. If the reverse mesh is unreadable, use the west high tactical geometry at 21:11 GMT.
- ORBIT follows a **280 m radius** at **220 m above turf**, advancing 0.1° per frame around a fixed target. Render **0–3599** so frame 3600 does not duplicate the first frame. The model minimum stadium margin is **{100*v['orbitFullStadiumWorstMargin']:.2f}%**. Use the native orbit setup and compare its cardinal frames to the table before rendering.
- Home end is a fixed viewpoint 220 m above the stadium turf. It turns from turf to Elizabeth Hall with Woodland Boulevard in view over 60 s at a reference peak rate under 4°/s. It avoids a flight over town. A shorter cut can start partway through the move.
- PANO covers every azimuth, including the sun, at 40 m above turf. Confirm the press box roof in 3D before committing.
- The model cleared the four envelope corner rays for GRAPHIC views against the stand proxy boxes. The front of the solid west stand proxy can cross the near touchline in TEST. The actual seating slopes. Inspect the entire touchline and halfway line as well as the corner points in the TEST render. If the real stand hides the line, the west high tactical view is the measured fallback while the main position is adjusted. Masts, trees and mesh detail require Earth Studio inspection.
- There was no source ESP in the specified search, so project files were skipped. The exact sampled moves and the manual approximations are both documented in the cards.

## Coordinate sources

The Mount Elgon target at 1.13778, 34.56028 is near the caldera. Kween District is on the northern slopes at approximately 1.41667, 34.51667. [Uganda Wildlife Authority management plan](https://ugandawildlife.org/wp-content/uploads/2023/03/MT-ELGON-NATIONAL-PARK-GENERAL-MANAGEMENT-PLAN-2022.pdf#page=19), [Kween District overview](https://www.kween.go.ug/lg/overview).

[University of North Florida Elizabeth Hall record](https://digitalcommons.unf.edu/historical_architecture_main/1141/): 29.03395, −81.303543. This archival coordinate is a targeting reference, not a surveyed roof point. [OSM Woodland Boulevard way 1364197541](https://www.openstreetmap.org/way/1364197541): target reference 29.0302208, −81.3034768. Archived local source geometry: `ref/stadium/osm-town.xml`.

## Previz

Run `python3 scripts/serve-previz.py`, open http://127.0.0.1:8765/lab/previz/. Standalone local server, not attached to a production Next app. Choose camera, play motion, compare horizontal/vertical FOV and error offsets. The global leg is explicitly a schematic; town landmarks appear as labelled points beyond the supplied still. This cannot approve the appearance of missing globe/town imagery. Screenshots per shot, plus middle/end frames for moves, are in `docs/previz/`.
"""
(P/'docs/SHOT_CARDS.md').write_text(card);(P/'docs/SHOTLIST.md').write_text(summary)
print('Wrote pitch, shot list, 14 cards and 14 CSV keyframe tables.')
