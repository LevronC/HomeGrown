#!/usr/bin/env node
/**
 * Spec Martin Stadium -> IFAB Law 1 Pitch Geometry Calculator
 *
 * Usage:
 *   node scripts/compute-pitch.mjs --corners '{"nw":[29.0206,-81.3003],"ne":[29.0206,-81.2997],"se":[29.0196,-81.2997],"sw":[29.0196,-81.3003]}'
 *   node scripts/compute-pitch.mjs --file docs/ref/stadium/corners.json
 *   node scripts/compute-pitch.mjs --example
 *
 * Outputs JSON with:
 *   - center (lat, lon)
 *   - bearingDeg (clockwise from true North, along the long axis toward the attack end)
 *   - surfaceDimensionsM ({ lengthM, widthM })
 *   - fittedPitchM ({ lengthM, widthM, runoffLengthM, runoffWidthM, law1Compliant, warnings })
 *   - markings (all Law 1 lines, circles, arcs, and points in local metric frame centred on (0,0), +y = attack)
 */

import fs from 'node:fs';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

// WGS84 ellipsoid constants
const WGS84_A = 6378137.0;
const WGS84_E2 = 0.00669437999014;

function metersPerDegree(latDeg) {
  const phi = latDeg * DEG_TO_RAD;
  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);
  const denom = Math.sqrt(1 - WGS84_E2 * sinPhi * sinPhi);
  const meridional = (WGS84_A * (1 - WGS84_E2)) / (denom * denom * denom);
  const primeVertical = WGS84_A / denom;
  return {
    mPerDegLat: meridional * DEG_TO_RAD,
    mPerDegLon: primeVertical * cosPhi * DEG_TO_RAD,
  };
}

function toLocalEN(point, origin) {
  const { mPerDegLat, mPerDegLon } = metersPerDegree(origin.lat);
  return {
    east: (point.lon - origin.lon) * mPerDegLon,
    north: (point.lat - origin.lat) * mPerDegLat,
  };
}

function dist(a, b) {
  return Math.hypot(b.east - a.east, b.north - a.north);
}

function normalizeCorner(val) {
  if (Array.isArray(val)) return { lat: Number(val[0]), lon: Number(val[1]) };
  return { lat: Number(val.lat), lon: Number(val.lon) };
}

function round(n, decimals = 3) {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

/**
 * Given corners { nw, ne, se, sw } (ordered around the perimeter),
 * compute surface rectangle, bearing, centre mark, and Law 1 fitted pitch.
 */
export function computePitchGeometry(input, options = {}) {
  const runoffLengthM = options.runoffLengthM ?? 3.0;
  const runoffWidthM = options.runoffWidthM ?? 3.0;
  const attackEnd = options.attackEnd ?? 'north'; // 'north' (NW/NE edge) or 'south' (SW/SE edge)

  const nw = normalizeCorner(input.nw);
  const ne = normalizeCorner(input.ne);
  const se = normalizeCorner(input.se);
  const sw = normalizeCorner(input.sw);

  const center = {
    lat: (nw.lat + ne.lat + se.lat + sw.lat) / 4,
    lon: (nw.lon + ne.lon + se.lon + sw.lon) / 4,
  };

  const pNW = toLocalEN(nw, center);
  const pNE = toLocalEN(ne, center);
  const pSE = toLocalEN(se, center);
  const pSW = toLocalEN(sw, center);

  const northEdge = dist(pNW, pNE);
  const southEdge = dist(pSW, pSE);
  const westEdge = dist(pSW, pNW);
  const eastEdge = dist(pSE, pNE);

  const nsSpan = (westEdge + eastEdge) / 2;
  const ewSpan = (northEdge + southEdge) / 2;

  // Long axis is touchline direction; short axis is goal-line direction
  const longIsNS = nsSpan >= ewSpan;
  const surfaceLengthM = longIsNS ? nsSpan : ewSpan;
  const surfaceWidthM = longIsNS ? ewSpan : nsSpan;

  let vecLong;
  if (longIsNS) {
    const midSouth = { east: (pSW.east + pSE.east) / 2, north: (pSW.north + pSE.north) / 2 };
    const midNorth = { east: (pNW.east + pNE.east) / 2, north: (pNW.north + pNE.north) / 2 };
    vecLong =
      attackEnd === 'south'
        ? { east: midSouth.east - midNorth.east, north: midSouth.north - midNorth.north }
        : { east: midNorth.east - midSouth.east, north: midNorth.north - midSouth.north };
  } else {
    const midWest = { east: (pSW.east + pNW.east) / 2, north: (pSW.north + pNW.north) / 2 };
    const midEast = { east: (pSE.east + pNE.east) / 2, north: (pSE.north + pNE.north) / 2 };
    vecLong = { east: midEast.east - midWest.east, north: midEast.north - midWest.north };
  }

  const bearingDeg = ((Math.atan2(vecLong.east, vecLong.north) * RAD_TO_DEG) + 360) % 360;

  // Law 1 fit: touchline 90..120m (maximum 120m), goal line 45..90m (floor to whole metres)
  const floorWhole = (v) => Math.floor(v + 1e-3);
  const availLength = surfaceLengthM - 2 * runoffLengthM;
  const availWidth = surfaceWidthM - 2 * runoffWidthM;

  const warnings = [];
  let pitchLengthM = Math.min(120.0, floorWhole(availLength));
  if (pitchLengthM < 90.0) {
    warnings.push(
      `Available surface length after runoff (${round(availLength, 2)} m) is below IFAB Law 1 minimum 90.0 m.`
    );
  }
  let pitchWidthM = Math.min(90.0, floorWhole(availWidth));
  if (pitchWidthM < 45.0) {
    warnings.push(
      `Available surface width after runoff (${round(availWidth, 2)} m) is below IFAB Law 1 minimum 45.0 m.`
    );
  }
  if (pitchWidthM < 40.32) {
    warnings.push('Width cannot contain a 40.32 m IFAB Law 1 penalty area.');
  }

  const law1Compliant =
    pitchLengthM >= 90.0 &&
    pitchLengthM <= 120.0 &&
    pitchWidthM >= 45.0 &&
    pitchWidthM <= 90.0 &&
    pitchWidthM > 40.32;

  // Project the 4 measured playing-surface corners into the pitch frame (+x = right, +y = attack)
  const bearingRad = bearingDeg * DEG_TO_RAD;
  const sinB = Math.sin(bearingRad);
  const cosB = Math.cos(bearingRad);
  const toPitchFrame = (p) => [
    round(p.east * cosB - p.north * sinB, 3),
    round(p.east * sinB + p.north * cosB, 3),
  ];

  const markings = buildLaw1Markings(pitchLengthM, pitchWidthM);

  return {
    center: { lat: round(center.lat, 7), lon: round(center.lon, 7) },
    bearingDeg: round(bearingDeg, 2),
    surfaceDimensionsM: {
      lengthM: round(surfaceLengthM, 2),
      widthM: round(surfaceWidthM, 2),
      edgesM: {
        north: round(northEdge, 2),
        south: round(southEdge, 2),
        west: round(westEdge, 2),
        east: round(eastEdge, 2),
      },
      cornersLocalM: {
        nw: toPitchFrame(pNW),
        ne: toPitchFrame(pNE),
        se: toPitchFrame(pSE),
        sw: toPitchFrame(pSW),
      },
    },
    fittedPitchM: {
      lengthM: round(pitchLengthM, 2),
      widthM: round(pitchWidthM, 2),
      runoffLengthM,
      runoffWidthM,
      law1Compliant,
      internationalCompliant:
        pitchLengthM >= 100 && pitchLengthM <= 110 && pitchWidthM >= 64 && pitchWidthM <= 75,
      warnings,
    },
    markings,
  };
}

/**
 * Generates IFAB Law 1 markings in local metric pitch coordinates:
 *   Origin (0, 0) = centre mark
 *   +x = team right (touchline at +W/2)
 *   +y = attack direction (away goal line at +L/2, own goal line at -L/2)
 */
export function buildLaw1Markings(lengthM, widthM) {
  const halfL = lengthM / 2;
  const halfW = widthM / 2;

  const goalHalfW = 7.32 / 2; // 3.66 m
  const goalAreaHalfW = goalHalfW + 5.5; // 9.16 m
  const goalAreaDepth = 5.5;
  const penaltyAreaHalfW = goalHalfW + 16.5; // 20.16 m
  const penaltyAreaDepth = 16.5;
  const penaltySpotDist = 11.0;
  const arcRadius = 9.15;
  const arcHalfChordX = Math.sqrt(arcRadius * arcRadius - (penaltyAreaDepth - penaltySpotDist) ** 2); // ~7.3125 m
  const arcAngleRad = Math.acos((penaltyAreaDepth - penaltySpotDist) / arcRadius);

  return {
    frame: 'Origin (0,0) at centre mark; +x = team right; +y = attack direction (metres)',
    lineWidthMaxM: 0.12,
    corners: {
      attackLeft: [-halfW, halfL],
      attackRight: [halfW, halfL],
      ownRight: [halfW, -halfL],
      ownLeft: [-halfW, -halfL],
    },
    touchlines: [
      { from: [-halfW, -halfL], to: [-halfW, halfL] },
      { from: [halfW, -halfL], to: [halfW, halfL] },
    ],
    goalLines: [
      { from: [-halfW, -halfL], to: [halfW, -halfL] },
      { from: [-halfW, halfL], to: [halfW, halfL] },
    ],
    halfwayLine: { from: [-halfW, 0], to: [halfW, 0] },
    centreMark: [0, 0],
    centreCircle: { center: [0, 0], radiusM: arcRadius },
    goals: {
      own: { posts: [[-goalHalfW, -halfL], [goalHalfW, -halfL]], crossbarHeightM: 2.44 },
      attack: { posts: [[-goalHalfW, halfL], [goalHalfW, halfL]], crossbarHeightM: 2.44 },
    },
    goalAreas: {
      own: { xMin: -goalAreaHalfW, xMax: goalAreaHalfW, yMin: -halfL, yMax: -halfL + goalAreaDepth },
      attack: { xMin: -goalAreaHalfW, xMax: goalAreaHalfW, yMin: halfL - goalAreaDepth, yMax: halfL },
    },
    penaltyAreas: {
      own: { xMin: -penaltyAreaHalfW, xMax: penaltyAreaHalfW, yMin: -halfL, yMax: -halfL + penaltyAreaDepth },
      attack: { xMin: -penaltyAreaHalfW, xMax: penaltyAreaHalfW, yMin: halfL - penaltyAreaDepth, yMax: halfL },
    },
    penaltyMarks: {
      own: [0, -halfL + penaltySpotDist],
      attack: [0, halfL - penaltySpotDist],
    },
    penaltyArcs: {
      own: {
        center: [0, -halfL + penaltySpotDist],
        radiusM: arcRadius,
        startPoint: [-round(arcHalfChordX, 4), -halfL + penaltyAreaDepth],
        endPoint: [round(arcHalfChordX, 4), -halfL + penaltyAreaDepth],
        halfSweepDeg: round(arcAngleRad * RAD_TO_DEG, 2),
      },
      attack: {
        center: [0, halfL - penaltySpotDist],
        radiusM: arcRadius,
        startPoint: [-round(arcHalfChordX, 4), halfL - penaltyAreaDepth],
        endPoint: [round(arcHalfChordX, 4), halfL - penaltyAreaDepth],
        halfSweepDeg: round(arcAngleRad * RAD_TO_DEG, 2),
      },
    },
    cornerArcs: [
      { corner: [-halfW, halfL], radiusM: 1.0 },
      { corner: [halfW, halfL], radiusM: 1.0 },
      { corner: [halfW, -halfL], radiusM: 1.0 },
      { corner: [-halfW, -halfL], radiusM: 1.0 },
    ],
  };
}

// CLI entrypoint
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  let corners = null;

  if (args.includes('--example')) {
    // Approximate gridiron-sized placeholder around Spec Martin (29.0201 N, 81.3000 W) — NOT measured
    corners = {
      nw: [29.02059, -81.30025],
      ne: [29.02059, -81.29975],
      se: [29.01960, -81.29975],
      sw: [29.01960, -81.30025],
    };
  } else {
    const fileIdx = args.indexOf('--file');
    const jsonIdx = args.indexOf('--corners');
    if (fileIdx !== -1 && args[fileIdx + 1]) {
      corners = JSON.parse(fs.readFileSync(args[fileIdx + 1], 'utf8'));
    } else if (jsonIdx !== -1 && args[jsonIdx + 1]) {
      corners = JSON.parse(args[jsonIdx + 1]);
    } else {
      console.error('Usage: node scripts/compute-pitch.mjs (--file path.json | --corners JSON | --example)');
      process.exit(1);
    }
  }

  console.log(JSON.stringify(computePitchGeometry(corners), null, 2));
}
