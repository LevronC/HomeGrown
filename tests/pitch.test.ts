import { describe, expect, it } from "vitest";
import { buildLaw1Markings, PITCH_DIMENSIONS } from "@/lib/pitch/law1";

describe("IFAB Law 1 pitch dimensions (BRIEF.md 6.1)", () => {
  const markings = buildLaw1Markings();

  it("uses a standard 105 x 68 m pitch within Law 1 bounds", () => {
    expect(PITCH_DIMENSIONS.lengthM).toBe(105);
    expect(PITCH_DIMENSIONS.widthM).toBe(68);
    expect(PITCH_DIMENSIONS.lengthM).toBeGreaterThanOrEqual(100);
    expect(PITCH_DIMENSIONS.lengthM).toBeLessThanOrEqual(110);
    expect(PITCH_DIMENSIONS.widthM).toBeGreaterThanOrEqual(64);
    expect(PITCH_DIMENSIONS.widthM).toBeLessThanOrEqual(75);
  });

  it("uses uniform 12 cm line width (Law 1 max)", () => {
    expect(PITCH_DIMENSIONS.lineWidthM).toBeLessThanOrEqual(0.12);
    expect(PITCH_DIMENSIONS.lineWidthM).toBe(0.12);
  });

  it("defines 7.32 m x 2.44 m goals at both goal lines", () => {
    expect(PITCH_DIMENSIONS.goalWidthM).toBe(7.32);
    expect(PITCH_DIMENSIONS.goalHeightM).toBe(2.44);
    expect(markings.goals).toHaveLength(2);
    for (const g of markings.goals) {
      expect(g.rightPostX - g.leftPostX).toBeCloseTo(7.32, 4);
      expect(g.heightM).toBe(2.44);
    }
  });

  it("defines 5.5 m goal areas (18.32 m wide) and 16.5 m penalty areas (40.32 m wide)", () => {
    expect(PITCH_DIMENSIONS.goalAreaDepthM).toBe(5.5);
    expect(PITCH_DIMENSIONS.goalAreaWidthM).toBeCloseTo(18.32, 4);
    expect(PITCH_DIMENSIONS.penaltyAreaDepthM).toBe(16.5);
    expect(PITCH_DIMENSIONS.penaltyAreaWidthM).toBeCloseTo(40.32, 4);
  });

  it("places penalty marks at 11 m and penalty/centre arcs at 9.15 m", () => {
    expect(PITCH_DIMENSIONS.penaltyMarkDistanceM).toBe(11.0);
    expect(PITCH_DIMENSIONS.centreCircleRadiusM).toBe(9.15);
    expect(PITCH_DIMENSIONS.penaltyArcRadiusM).toBe(9.15);
    expect(PITCH_DIMENSIONS.cornerArcRadiusM).toBe(1.0);

    const northSpot = markings.spots[1];
    const southSpot = markings.spots[2];
    expect(northSpot.cz).toBeCloseTo(-52.5 + 11.0, 4);
    expect(southSpot.cz).toBeCloseTo(52.5 - 11.0, 4);

    // Penalty arcs lie strictly outside the 16.5 m penalty areas
    const northArc = markings.arcs[0];
    const southArc = markings.arcs[1];
    expect(northArc.radius).toBe(9.15);
    expect(southArc.radius).toBe(9.15);
    expect(northArc.cz + Math.sin(northArc.startAngle) * northArc.radius).toBeCloseTo(-36.0, 4);
    expect(southArc.cz + Math.sin(southArc.startAngle) * southArc.radius).toBeCloseTo(36.0, 4);
  });
});
