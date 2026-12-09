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
