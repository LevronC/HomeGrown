import { describe, expect, it } from "vitest";
import {
  CAMERA_PRESETS,
  canUsePresetInLivePlay,
} from "@/lib/stadium/presets";

describe("Broadcast camera presets & 180-degree rule (BRIEF.md 6.5)", () => {
  it("keeps live-play side cameras on the West (x <= 0) press-box side", () => {
    for (const id of ["main", "tight", "high-tactical", "18yd-south", "18yd-north"] as const) {
      expect(CAMERA_PRESETS[id].position[0]).toBeLessThan(0);
      expect(canUsePresetInLivePlay(id)).toBe(true);
    }
  });

  it("flags reverse angle (East stand) as replayOnly", () => {
    expect(CAMERA_PRESETS.reverse.position[0]).toBeGreaterThan(0);
    expect(CAMERA_PRESETS.reverse.replayOnly).toBe(true);
    expect(canUsePresetInLivePlay("reverse")).toBe(false);
  });
});
