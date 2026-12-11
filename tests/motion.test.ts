import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { cubicBezier, easeUi, DURATION_MS } from "@/lib/motion";

/** DESIGN_TOKENS.md section 6 is the only source of curves and durations for DOM motion. */
const ALLOWED_BEZIERS = new Set(["0.25,0.1,0.25,1", "0.65,0,0.35,1"]);
const ALLOWED_MS = new Set([0, 200, 280, 300, 500, 800]);

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(p);
    return /\.(tsx?|css)$/.test(e.name) ? [p] : [];
  });
}
const files = sourceFiles(path.resolve(__dirname, "../src")).map((p) => ({ p, s: fs.readFileSync(p, "utf8") }));

describe("motion: one easing family, token durations", () => {
  it("uses only the two token cubic-beziers", () => {
    for (const { p, s } of files) {
      for (const m of s.matchAll(/cubic-bezier\(([^)]*)\)/g)) {
        expect(ALLOWED_BEZIERS.has(m[1].replace(/\s/g, "")), `${p}: ${m[0]}`).toBe(true);
      }
    }
  });

  it("has no linear or default-curve DOM transitions", () => {
    for (const { p, s } of files) {
      expect(/(transition|animation)\s*:[^;]*\blinear\b/.test(s), `${p}: linear timing`).toBe(false);
      for (const m of s.matchAll(/className=\{?[`"][^`"]*\btransition(-[a-z\[\],]+)?\b[^`"]*[`"]/g)) {
        expect(/ease-\[var\(--ease-(ui|out-expo)\)\]/.test(m[0]), `${p}: transition without a token curve`).toBe(true);
      }
    }
  });

  it("uses only token durations", () => {
    for (const { p, s } of files) {
      for (const m of s.matchAll(/\bduration-(\d+)\b/g)) expect(ALLOWED_MS.has(Number(m[1])), `${p}: duration-${m[1]}`).toBe(true);
      for (const m of s.matchAll(/(?:transition|animation)\s*:[^;]*?(\d+)ms/g)) expect(ALLOWED_MS.has(Number(m[1])), `${p}: ${m[0]}`).toBe(true);
    }
  });

  it("evaluates the token curves like CSS", () => {
    expect(easeUi(0.5)).toBeCloseTo(0.5, 4);
    const expo = cubicBezier(0.25, 0.1, 0.25, 1);
    expect(expo(0.25)).toBeGreaterThan(0.35);
    expect(DURATION_MS.replayWipe).toBe(280);
  });
});
