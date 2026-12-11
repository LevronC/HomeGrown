import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ArmbandShirt, SHIRT_CENTER_X, sleeveSide } from "@/components/overlays/ArmbandShirt";
import { ARMBAND_ARM, SPELLS } from "@/content/secondHalf";
import { duskProgress, towerLevel } from "@/components/stadium/MatchLighting";
import { supporterCard } from "@/components/stadium/Supporters";
import { MATCH_SECTIONS } from "@/lib/sections/registry";
import { CAMERA_PRESETS, canUsePresetInLivePlay } from "@/lib/stadium/presets";

describe("armband", () => {
  it("is worn on the left arm", () => {
    expect(ARMBAND_ARM).toBe("left");
  });

  it("seen from the back, the left arm is on the viewer's left (from the front, the viewer's right)", () => {
    expect(sleeveSide("left", "back")).toBe("viewer-left");
    expect(sleeveSide("left", "front")).toBe("viewer-right");
    expect(sleeveSide("right", "back")).toBe("viewer-right");
  });

  it("the shirt graphic (back view) draws the band left of centre, labelled left arm", () => {
    const svg = renderToStaticMarkup(createElement(ArmbandShirt));
    expect(svg).toContain('data-view="back"');
    expect(svg).toContain('data-armband-arm="left"');
    expect(svg).toContain("left arm");
    const band = svg.match(/<g data-armband="([a-z-]+)"[^>]*>\s*<rect x="(\d+)" y="\d+" width="(\d+)"/);
    expect(band).not.toBeNull();
    const [, side, x, w] = band!;
    expect(side).toBe("viewer-left");
    expect(Number(x) + Number(w)).toBeLessThan(SHIRT_CENTER_X);
  });
});

describe("second-half career as transfers", () => {
  it("runs first club, transfer to Stetson, first team, then two loans, in date order", () => {
    expect(SPELLS.map((s) => s.kind)).toEqual(["first-club", "transfer", "first-team", "loan", "loan"]);
    expect(SPELLS[0].club).toBe("Airtel Uganda");
    expect(SPELLS[1].to).toBe("Stetson University");
    expect(SPELLS.filter((s) => s.kind === "loan").map((s) => s.club)).toEqual(["The Salvation Army", "AdventHealth"]);
  });
  it("shows impact only: no schedules or hours", () => {
    for (const s of SPELLS) for (const line of s.impact) expect(line).not.toMatch(/hrs\/week|hours per week|hours\/week|\/week/i);
  });
});

describe("sections 4 to 8 cameras and light", () => {
  it("every section is implemented and settles on its own preset", () => {
    const ids = MATCH_SECTIONS.map((s) => [s.id, s.defaultPreset]);
    expect(ids).toContainEqual(["half-time", "half-time"]);
    expect(ids).toContainEqual(["home-end", "home-end"]);
    expect(ids).toContainEqual(["full-time", "dusk"]);
    expect(MATCH_SECTIONS.every((s) => s.implementedInSlice)).toBe(true);
  });
  it("the home-end crowd shot is from the east side and never used for live play", () => {
    expect(CAMERA_PRESETS["home-end"].position[0]).toBeGreaterThan(0);
    expect(canUsePresetInLivePlay("home-end")).toBe(false);
  });
  it("floodlights start off and come up gradually, one tower after another, by full time", () => {
    expect(duskProgress(0)).toBe(0);
    expect(duskProgress(1)).toBe(1);
    for (let i = 0; i < 4; i++) {
      expect(towerLevel(0, i)).toBe(0);
      expect(towerLevel(1, i)).toBe(1);
    }
    expect(towerLevel(0.5, 0)).toBeGreaterThan(towerLevel(0.5, 3));
    expect(towerLevel(0.5, 0)).toBeGreaterThan(0);
    expect(towerLevel(0.5, 0)).toBeLessThan(1);
  });
  it("the supporters' display uses only Stetson green and white", () => {
    const colours = new Set<string>();
    for (let c = 0; c < 168; c++) for (let r = 0; r < 12; r++) colours.add(supporterCard(c, r));
    expect([...colours].sort()).toEqual(["green", "white"]);
  });
});
