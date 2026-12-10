"use client";

import { useCallback, useRef } from "react";
import { sampleGlobeToStadiumTransition } from "@/lib/globe/geo";
import type { CameraPresetId } from "@/lib/sections/registry";
import { getScrollState } from "@/lib/scroll/scrollStore";
import { sampleHandover, type HandoverState } from "@/lib/stadium/handover";
import { CAMERA_PRESETS } from "@/lib/stadium/presets";

interface GlobeState {
  globeQuaternion: ReturnType<typeof sampleGlobeToStadiumTransition>["globeQuaternion"];
  handover: HandoverState;
}

/** Globe progress for a forced preset: the Elgon still starts at 0, every other preset at 1. */
export function forcedGlobeProgress(forcedPreset: CameraPresetId | null): number | null {
  if (!forcedPreset) return null;
  return forcedPreset === "globe-elgon" ? 0 : 1;
}

/** Section 0 progress for this frame (forced presets pin it). */
export function currentGlobeProgress(forcedPreset: CameraPresetId | null): number {
  return forcedGlobeProgress(forcedPreset) ?? getScrollState().globe;
}

/**
 * Returns a getter for the Section 0 globe rotation and handover state, for
 * use inside `useFrame`. It only resamples when progress changes.
 */
export function useGlobeState(forcedPreset: CameraPresetId | null): () => GlobeState {
  const cache = useRef<{ t: number; value: GlobeState } | null>(null);

  return useCallback(() => {
    const t = currentGlobeProgress(forcedPreset);
    if (!cache.current || cache.current.t !== t) {
      const aerial = CAMERA_PRESETS.aerial;
      const g = sampleGlobeToStadiumTransition(t, aerial.position, aerial.target);
      cache.current = { t, value: { globeQuaternion: g.globeQuaternion, handover: sampleHandover(t) } };
    }
    return cache.current.value;
  }, [forcedPreset]);
}
