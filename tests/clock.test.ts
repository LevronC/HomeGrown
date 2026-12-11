import { describe, expect, it } from "vitest";
import { formatMatchClock, KICKOFF_LABEL } from "@/lib/sections/clock";
import { MATCH_SECTIONS } from "@/lib/sections/registry";

describe("Match clock formatting (BRIEF.md 6.2)", () => {
  it("shows kickoff time during sections 0 to 2 (pre_match)", () => {
    for (const id of ["pre-match", "team-news", "team-sheet"]) {
      const sec = MATCH_SECTIONS.find((s) => s.id === id);
      expect(sec?.phase).toBe("pre_match");
      expect(formatMatchClock({ phase: "pre_match", phaseProgress: 0 })).toBe(KICKOFF_LABEL);
      expect(formatMatchClock({ phase: "pre_match", phaseProgress: 0.99 })).toBe(KICKOFF_LABEL);
    }
  });

  it("starts first half at 0:00, reaches 45:00, and shows 45+n in stoppage", () => {
    expect(formatMatchClock({ phase: "first_half", phaseProgress: 0 })).toBe("0:00");
    expect(formatMatchClock({ phase: "first_half", phaseProgress: 0.45 })).toBe("22:30");
    expect(formatMatchClock({ phase: "first_half", phaseProgress: 0.9001, firstHalfStoppage: 2 })).toBe("45+1");
    expect(formatMatchClock({ phase: "first_half", phaseProgress: 1.0, firstHalfStoppage: 2 })).toBe("45+2");
  });

  it("shows HT during half-time", () => {
    expect(formatMatchClock({ phase: "half_time", phaseProgress: 0.5 })).toBe("HT");
  });

  it("restarts second half at 45:00 and reaches 90:00", () => {
    expect(formatMatchClock({ phase: "second_half", phaseProgress: 0 })).toBe("45:00");
    expect(formatMatchClock({ phase: "second_half", phaseProgress: 0.5 })).toBe("67:30");
    expect(formatMatchClock({ phase: "second_half", phaseProgress: 1 })).toBe("90:00");
  });

  it("shows 90+n in stoppage and FT at full time", () => {
    expect(formatMatchClock({ phase: "stoppage", phaseProgress: 0.2, secondHalfStoppage: 3 })).toBe("90+1");
    expect(formatMatchClock({ phase: "stoppage", phaseProgress: 1.0, secondHalfStoppage: 3 })).toBe("90+3");
    expect(formatMatchClock({ phase: "full_time", phaseProgress: 0.5 })).toBe("FT");
  });
});

describe("First-half clock from page keyframes (section 3)", () => {
  // Kickoff, the three moments, the fourth official's board, two added minutes, then the whistle.
  const marks = [
    { p: 0, seconds: 0 },
    { p: 0.2, seconds: 12 * 60 },
    { p: 0.45, seconds: 31 * 60 },
    { p: 0.7, seconds: 39 * 60 },
    { p: 0.85, seconds: 45 * 60 },
    { p: 0.89, added: 1 },
    { p: 0.93, added: 2 },
    { p: 0.97, halfTime: true },
  ];
  const at = (p: number) => formatMatchClock({ phase: "first_half", phaseProgress: p, marks });

  it("starts at 0:00 and reads each moment's minute at its live shot", () => {
    expect(at(0)).toBe("0:00");
    expect(at(0.1)).toBe("6:00");
    expect(at(0.2)).toBe("12:00");
    expect(at(0.45)).toBe("31:00");
    expect(at(0.7)).toBe("39:00");
  });

  it("holds 45:00, then runs 45+1 and 45+2 (never 46:00) and ends on HT", () => {
    expect(at(0.85)).toBe("45:00");
    expect(at(0.88)).toBe("45:00");
    expect(at(0.9)).toBe("45+1");
    expect(at(0.95)).toBe("45+2");
    expect(at(0.97)).toBe("HT");
    expect(at(1)).toBe("HT");
    for (let i = 0; i <= 100; i++) expect(at(i / 100)).not.toMatch(/^4[6-9]:|^[5-9]\d:/);
  });

  it("is monotonic: the clock never runs backwards as the page scrolls down", () => {
    const toSeconds = (label: string) =>
      label === "HT" ? 1e9 : label.includes("+") ? 2700 + Number(label.split("+")[1]) * 60 : label.split(":").reduce((m, s) => Number(m) * 60 + Number(s), 0);
    let prev = -1;
    for (let i = 0; i <= 400; i++) {
      const s = toSeconds(at(i / 400));
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });

  it("restarts at 45:00 for the second half, then 90+n and FT", () => {
    expect(formatMatchClock({ phase: "half_time", phaseProgress: 0 })).toBe("HT");
    expect(formatMatchClock({ phase: "second_half", phaseProgress: 0 })).toBe("45:00");
    expect(formatMatchClock({ phase: "second_half", phaseProgress: 1 })).toBe("90:00");
    expect(formatMatchClock({ phase: "stoppage", phaseProgress: 0.01, secondHalfStoppage: 4 })).toBe("90+1");
    expect(formatMatchClock({ phase: "stoppage", phaseProgress: 1, secondHalfStoppage: 4 })).toBe("90+4");
    expect(formatMatchClock({ phase: "full_time", phaseProgress: 0 })).toBe("FT");
  });
});

describe("second half and stoppage clock from page keyframes", () => {
  const second = [
    { p: 0, seconds: 45 * 60 },
    { p: 1, seconds: 68 * 60 },
  ];
  const home = [
    { p: 0, seconds: 68 * 60 },
    { p: 1, seconds: 90 * 60 },
  ];
  const stoppage = [
    { p: 0, seconds: 90 * 60 },
    { p: 0.25, added: 1, base: 90 },
    { p: 0.45, added: 2, base: 90 },
    { p: 0.65, added: 3, base: 90 },
  ];
  it("restarts at 45:00, not 0:00, and runs to 90:00 across second half and home end", () => {
    expect(formatMatchClock({ phase: "second_half", phaseProgress: 0, marks: second })).toBe("45:00");
    expect(formatMatchClock({ phase: "second_half", phaseProgress: 0.5, marks: second })).toBe("56:30");
    expect(formatMatchClock({ phase: "second_half", phaseProgress: 1, marks: home })).toBe("90:00");
  });
  it("shows 90+n in stoppage, then FT", () => {
    expect(formatMatchClock({ phase: "stoppage", phaseProgress: 0.1, marks: stoppage })).toBe("90:00");
    expect(formatMatchClock({ phase: "stoppage", phaseProgress: 0.3, marks: stoppage })).toBe("90+1");
    expect(formatMatchClock({ phase: "stoppage", phaseProgress: 0.9, marks: stoppage })).toBe("90+3");
    expect(formatMatchClock({ phase: "full_time", phaseProgress: 0.5, marks: stoppage })).toBe("FT");
  });
  it("keeps HT through half-time even with keyframes on the page", () => {
    expect(formatMatchClock({ phase: "half_time", phaseProgress: 0.5, marks: second })).toBe("HT");
  });
});
