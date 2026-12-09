/**
 * IFAB Law 1 Pitch Model (105 m x 68 m)
 * Coordinate frame:
 *   Origin (0, 0, 0) = centre mark on pitch surface
 *   +X = team right (East, +34 m touchline)
 *   -X = team left (West, -34 m touchline, press-box side)
 *   +Z = own goal (South, +52.5 m)
 *   -Z = attack goal (North, -52.5 m)
 */

export const PITCH_DIMENSIONS = {
  lengthM: 105.0,
  widthM: 68.0,
  halfLengthM: 52.5,
  halfWidthM: 34.0,
  apronWidthM: 5.0,
  lineWidthM: 0.12, // Law 1 maximum 12 cm
  goalWidthM: 7.32, // inside of posts
  goalHeightM: 2.44, // bottom of crossbar
  goalDepthM: 2.0,
  goalAreaOffsetFromPostM: 5.5,
  goalAreaDepthM: 5.5,
  goalAreaWidthM: 18.32, // 7.32 + 2 * 5.5
  penaltyAreaOffsetFromPostM: 16.5,
  penaltyAreaDepthM: 16.5,
  penaltyAreaWidthM: 40.32, // 7.32 + 2 * 16.5
  penaltyMarkDistanceM: 11.0,
  centreCircleRadiusM: 9.15,
  penaltyArcRadiusM: 9.15,
  cornerArcRadiusM: 1.0,
} as const;

export interface PitchSegment2D {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

export interface PitchArc2D {
  cx: number;
  cz: number;
  radius: number;
  /** Start angle in radians (atan2(z, x) convention). */
  startAngle: number;
  /** End angle in radians (counter-clockwise sweep from startAngle). */
  endAngle: number;
}

export interface Law1Markings {
  segments: PitchSegment2D[];
  circles: Array<{ cx: number; cz: number; radius: number }>;
  spots: Array<{ cx: number; cz: number; radius: number }>;
  arcs: PitchArc2D[];
  goals: Array<{
    end: "north" | "south";
    zLine: number;
    zBack: number;
    leftPostX: number;
    rightPostX: number;
    heightM: number;
  }>;
}

/**
 * Computes every IFAB Law 1 marking in metric pitch coordinates.
 * Lines belong to the areas they bound (centrelines offset by half line width
 * where exact outer bounds matter, keeping standard clean geometry).
 */
export function buildLaw1Markings(): Law1Markings {
  const d = PITCH_DIMENSIONS;
  const hL = d.halfLengthM;
  const hW = d.halfWidthM;
  const gaHalfW = d.goalAreaWidthM / 2; // 9.16 m
  const paHalfW = d.penaltyAreaWidthM / 2; // 20.16 m
  const goalHalfW = d.goalWidthM / 2; // 3.66 m

  const segments: PitchSegment2D[] = [
    // Outer boundary: touchlines + goal lines
    { x1: -hW, z1: -hL, x2: -hW, z2: hL },
    { x1: hW, z1: -hL, x2: hW, z2: hL },
    { x1: -hW, z1: -hL, x2: hW, z2: -hL },
    { x1: -hW, z1: hL, x2: hW, z2: hL },

    // Halfway line
    { x1: -hW, z1: 0, x2: hW, z2: 0 },

    // North (attack) goal area
    { x1: -gaHalfW, z1: -hL, x2: -gaHalfW, z2: -hL + d.goalAreaDepthM },
    { x1: gaHalfW, z1: -hL, x2: gaHalfW, z2: -hL + d.goalAreaDepthM },
    { x1: -gaHalfW, z1: -hL + d.goalAreaDepthM, x2: gaHalfW, z2: -hL + d.goalAreaDepthM },

    // South (own) goal area
    { x1: -gaHalfW, z1: hL, x2: -gaHalfW, z2: hL - d.goalAreaDepthM },
    { x1: gaHalfW, z1: hL, x2: gaHalfW, z2: hL - d.goalAreaDepthM },
    { x1: -gaHalfW, z1: hL - d.goalAreaDepthM, x2: gaHalfW, z2: hL - d.goalAreaDepthM },

    // North (attack) penalty area
    { x1: -paHalfW, z1: -hL, x2: -paHalfW, z2: -hL + d.penaltyAreaDepthM },
    { x1: paHalfW, z1: -hL, x2: paHalfW, z2: -hL + d.penaltyAreaDepthM },
    { x1: -paHalfW, z1: -hL + d.penaltyAreaDepthM, x2: paHalfW, z2: -hL + d.penaltyAreaDepthM },

    // South (own) penalty area
    { x1: -paHalfW, z1: hL, x2: -paHalfW, z2: hL - d.penaltyAreaDepthM },
    { x1: paHalfW, z1: hL, x2: paHalfW, z2: hL - d.penaltyAreaDepthM },
    { x1: -paHalfW, z1: hL - d.penaltyAreaDepthM, x2: paHalfW, z2: hL - d.penaltyAreaDepthM },
  ];

  const penaltySpotZNorth = -hL + d.penaltyMarkDistanceM; // -41.5
  const penaltySpotZSouth = hL - d.penaltyMarkDistanceM; // +41.5

  // Angle from penalty spot to penalty-area edge (5.5 m away along Z)
  const dzToAreaEdge = d.penaltyAreaDepthM - d.penaltyMarkDistanceM; // 5.5 m
  const halfSweep = Math.acos(dzToAreaEdge / d.penaltyArcRadiusM);

  const arcs: PitchArc2D[] = [
    // North penalty arc (outside north penalty area, i.e., +Z from spot -> angle around +PI/2)
    {
      cx: 0,
      cz: penaltySpotZNorth,
      radius: d.penaltyArcRadiusM,
      startAngle: Math.PI / 2 - halfSweep,
      endAngle: Math.PI / 2 + halfSweep,
    },
    // South penalty arc (outside south penalty area, i.e., -Z from spot -> angle around -PI/2)
    {
      cx: 0,
      cz: penaltySpotZSouth,
      radius: d.penaltyArcRadiusM,
      startAngle: -Math.PI / 2 - halfSweep,
      endAngle: -Math.PI / 2 + halfSweep,
    },
    // Corner arcs (inside field)
    // North-West (-hW, -hL): +X and +Z -> 0 to PI/2
    { cx: -hW, cz: -hL, radius: d.cornerArcRadiusM, startAngle: 0, endAngle: Math.PI / 2 },
    // North-East (+hW, -hL): -X and +Z -> PI/2 to PI
    { cx: hW, cz: -hL, radius: d.cornerArcRadiusM, startAngle: Math.PI / 2, endAngle: Math.PI },
    // South-East (+hW, +hL): -X and -Z -> PI to 3*PI/2
    { cx: hW, cz: hL, radius: d.cornerArcRadiusM, startAngle: Math.PI, endAngle: (3 * Math.PI) / 2 },
    // South-West (-hW, +hL): +X and -Z -> -PI/2 to 0
    { cx: -hW, cz: hL, radius: d.cornerArcRadiusM, startAngle: -Math.PI / 2, endAngle: 0 },
  ];

  return {
    segments,
    circles: [{ cx: 0, cz: 0, radius: d.centreCircleRadiusM }],
    spots: [
      { cx: 0, cz: 0, radius: 0.22 },
      { cx: 0, cz: penaltySpotZNorth, radius: 0.16 },
      { cx: 0, cz: penaltySpotZSouth, radius: 0.16 },
    ],
    arcs,
    goals: [
      {
        end: "north",
        zLine: -hL,
        zBack: -hL - d.goalDepthM,
        leftPostX: -goalHalfW,
        rightPostX: goalHalfW,
        heightM: d.goalHeightM,
      },
      {
        end: "south",
        zLine: hL,
        zBack: hL + d.goalDepthM,
        leftPostX: -goalHalfW,
        rightPostX: goalHalfW,
        heightM: d.goalHeightM,
      },
    ],
  };
}
