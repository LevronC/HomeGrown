import { describe, expect, it } from "vitest";
import { BENCH_SUBSTITUTES, STARTING_XI } from "@/lib/pitch/formation";

describe("4-3-3 team sheet perspective & assignments (BRIEF.md 6.4)", () => {
  it("contains 11 starters with Levi wearing 27 in RCM", () => {
    expect(STARTING_XI).toHaveLength(11);
    const rcm = STARTING_XI.find((s) => s.id === "RCM");
    expect(rcm?.shirtNumber).toBe(27);
    expect(rcm?.isLevi).toBe(true);
  });

  it("places right-sided positions on +X and left-sided positions on -X (team perspective)", () => {
    const byId = Object.fromEntries(STARTING_XI.map((s) => [s.id, s]));
    expect(byId.RB.x).toBeGreaterThan(0);
    expect(byId.RCB.x).toBeGreaterThan(0);
    expect(byId.RCM.x).toBeGreaterThan(0);
    expect(byId.RW.x).toBeGreaterThan(0);

    expect(byId.LB.x).toBeLessThan(0);
    expect(byId.LCB.x).toBeLessThan(0);
    expect(byId.LCM.x).toBeLessThan(0);
    expect(byId.LW.x).toBeLessThan(0);

    // Attacking upward (-Z), own goal at bottom (+Z)
    expect(byId.GK.z).toBeGreaterThan(byId.DM.z);
    expect(byId.DM.z).toBeGreaterThan(byId.ST.z);
  });

  it("puts React + Next.js at RW and D3.js on the bench", () => {
    const rw = STARTING_XI.find((s) => s.id === "RW");
    expect(rw?.skillsLabel).toContain("React");
    expect(rw?.skillsLabel).toContain("Next.js");
    expect(BENCH_SUBSTITUTES).toContain("D3.js");
    expect(BENCH_SUBSTITUTES.length).toBeGreaterThanOrEqual(7);
  });
});
