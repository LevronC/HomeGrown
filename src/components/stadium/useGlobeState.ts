"use client";

import { useCallback, useRef } from "react";
import { sampleGlobeToStadiumTransition } from "@/lib/globe/geo";
import type { CameraPresetId } from "@/lib/sections/registry";
import { getScrollState } from "@/lib/scroll/scrollStore";
import { CAMERA_PRESETS } from "@/lib/stadium/presets";

type GlobeState = ReturnType<typeof sampleGlobeToStadiumTransition>;

/** Globe progress for a forced preset: the Elgon still starts at 0, every other preset at 1. */
export function forcedGlobeProgress(forcedPreset: CameraPresetId | null): number | null {
  if (!forcedPreset) return null;
  return forcedPreset === "globe-elgon" ? 0 : 1;
}

/**
 * Returns a getter for the Section 0 globe/stadium state, for use inside
 * `useFrame`. It reads the scroll store and only resamples when progress changes.
 */
export function useGlobeState(forcedPreset: CameraPresetId | null): () => GlobeState {
  const cache = useRef<{ t: number; value: GlobeState } | null>(null);

  return useCallback(() => {
    const t = forcedGlobeProgress(forcedPreset) ?? getScrollState().globe;
    if (!cache.current || cache.current.t !== t) {
      const aerial = CAMERA_PRESETS.aerial;
      cache.current = {
        t,
        value: sampleGlobeToStadiumTransition(t, aerial.position, aerial.target),
      };
    }
    return cache.current.value;
  }, [forcedPreset]);
}
