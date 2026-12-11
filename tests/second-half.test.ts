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

import fs from "node:fs";
import path from "node:path";
import { PORTRAIT_STILL_PRESETS, stillSrc } from "@/lib/stadium/stills";
import { DUSK_PAPER_HEX, PAPER_HEX, contrastRatio, paperAt } from "@/lib/stadium/paper";
import { HALF_TIME, HOME_END_COPY, SECOND_HALF_ADDED_MINUTES, STOPPAGE_COPY } from "@/content/secondHalf";
import { getPresetFrame } from "@/lib/stadium/presets";

describe("portrait stills", () => {
  const stills = path.join(process.cwd(), "public/stills");
  it("every preset a phone can show has a portrait still, and only those exist", () => {
    const reachable = new Set<string>();
    for (const s of MATCH_SECTIONS) {
      if (s.cameraTransition !== "globe") reachable.add(s.defaultPreset);
      for (const shot of s.shots ?? []) reachable.add(shot.portraitPreset ?? shot.preset);
    }
    reachable.add("aerial"); // section 0 arrival
    for (const id of reachable) expect(PORTRAIT_STILL_PRESETS.has(id as never), id).toBe(true);
    const files = fs.readdirSync(stills).filter((f) => f.endsWith("-390.webp")).map((f) => f.replace("-390.webp", ""));
    expect(files.sort()).toEqual([...PORTRAIT_STILL_PRESETS].sort());
  });
  it("other presets fall back to their landscape still on a phone", () => {
    expect(stillSrc("globe-elgon", true)).toBe("/stills/globe-elgon.png");
    expect(stillSrc("high-tactical", true)).toBe("/stills/high-tactical.png");
    expect(stillSrc("main", true)).toBe("/stills/main-390.webp");
  });
});

describe("section 5 portrait frame", () => {
  it("keeps aerial's landscape frame and has its own portrait frame (aerial is unchanged for the handover)", () => {
    expect(getPresetFrame("second-half", 1.6)).toEqual(getPresetFrame("aerial", 1.6));
    expect(CAMERA_PRESETS["second-half"].portrait).toBeDefined();
    expect(CAMERA_PRESETS.aerial.portrait).toBeUndefined();
  });
});

describe("dusk paper", () => {
  it("runs from paper to dusk paper", () => {
    expect(paperAt(0)).toBe(PAPER_HEX);
    expect(paperAt(1)).toBe(DUSK_PAPER_HEX);
  });
  it("holds WCAG AA for body, muted and green text at every step", () => {
    for (let d = 0; d <= 1; d += 0.1) {
      const bg = paperAt(d);
      for (const fg of ["#000000", "#454545", "#095540"]) expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("final copy (Levi, stated 2026-12-11)", () => {
  it("has no [CONFIRM] left and the stoppage line matches the board", () => {
    const all = JSON.stringify({ HALF_TIME, HOME_END_COPY, STOPPAGE_COPY });
    expect(all).not.toMatch(/CONFIRM/);
    expect(STOPPAGE_COPY.intro.startsWith(`${SECOND_HALF_ADDED_MINUTES} minutes added.`)).toBe(true);
  });
});
