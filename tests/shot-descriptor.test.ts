import { describe, expect, it } from "vitest";
import { MATCH_SECTIONS } from "@/lib/sections/registry";
import { resolveCameraShot } from "@/lib/stadium/cameraShots";
import { resolveShotDescriptor } from "@/lib/stadium/shotDescriptor";

/** Every section and shot id in registry order, to sweep the page as one scroll. */
const ids = MATCH_SECTIONS.flatMap((s) => [s.id, ...(s.shots ?? []).map((x) => x.id)]).filter(
  (id) => MATCH_SECTIONS.find((s) => s.id === id)?.cameraTransition !== "globe"
);

function enterAt(u: number): Record<string, number> {
  // Each id enters over its own slot of u, in order, so the sweep passes every state.
  const enter: Record<string, number> = {};
  ids.forEach((id, i) => {
    enter[id] = Math.max(0, Math.min(1, u * ids.length - i));
  });
  return enter;
}

describe("shot descriptor (DOM) agrees with the camera resolver", () => {
  it("matches presetId, shotId, replay and moveId at every sampled scroll state", () => {
    for (const aspect of [1440 / 900, 390 / 844]) {
      for (const globe of [0.5, 0.9, 1]) {
        for (let k = 0; k <= 2000; k++) {
          const enter = enterAt(k / 2000);
          for (const latched of [undefined, 0, 1, 2, 3]) {
            const a = resolveCameraShot(MATCH_SECTIONS, globe, enter, aspect, latched);
            const b = resolveShotDescriptor(MATCH_SECTIONS, globe, enter, aspect, latched);
            expect({ presetId: a.presetId, shotId: a.shotId, replay: a.replay, moveId: a.moveId }).toEqual(b);
          }
        }
      }
    }
  });
});
