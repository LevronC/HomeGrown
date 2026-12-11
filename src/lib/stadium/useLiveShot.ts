"use client";

import { useSyncExternalStore } from "react";
import { MATCH_SECTIONS } from "@/lib/sections/registry";
import { getScrollState, subscribeScroll, type ScrollState } from "@/lib/scroll/scrollStore";
import { passedWipeCount, resolveCameraShot, type ResolvedShot } from "./cameraShots";
import { shownWipes, subscribeLatch } from "./wipeLatch";

function subscribeBoth(onChange: () => void) {
  const a = subscribeScroll(onChange);
  const b = subscribeLatch(onChange);
  return () => {
    a();
    b();
  };
}

/** The shot on screen (wipe latch applied). Aspect does not change which shot it is. */
export function currentShot(s: Readonly<ScrollState> = getScrollState()): ResolvedShot {
  return resolveCameraShot(MATCH_SECTIONS, s.globe, s.enter, 16 / 10, shownWipes(passedWipeCount(s.enter, MATCH_SECTIONS)));
}

/**
 * Subscribes a DOM component to a coarse value derived from the shot on screen and the scroll state.
 * Re-renders only when the selected value changes, and switches under the replay wipe with the camera.
 */
export function useLiveShot<T>(select: (shot: ResolvedShot, s: Readonly<ScrollState>) => T, serverValue: T): T {
  return useSyncExternalStore(
    subscribeBoth,
    () => {
      const s = getScrollState();
      return select(currentShot(s), s);
    },
    () => serverValue
  );
}
