"use client";

import { useSyncExternalStore } from "react";
import { MATCH_SECTIONS } from "@/lib/sections/registry";
import { getScrollState, subscribeScroll, type ScrollState } from "@/lib/scroll/scrollStore";
import { passedWipeCount, resolveShotDescriptor, type ShotDescriptor } from "./shotDescriptor";
import { shownWipes, subscribeLatch } from "./wipeLatch";

function subscribeBoth(onChange: () => void) {
  const a = subscribeScroll(onChange);
  const b = subscribeLatch(onChange);
  window.addEventListener("resize", onChange);
  return () => {
    a();
    b();
    window.removeEventListener("resize", onChange);
  };
}

function viewportAspect(): number {
  return typeof window === "undefined" ? 16 / 10 : window.innerWidth / Math.max(1, window.innerHeight);
}

/** The shot on screen (wipe latch applied), at the viewport's aspect (portrait screens use other presets). */
export function currentShot(s: Readonly<ScrollState> = getScrollState()): ShotDescriptor {
  return resolveShotDescriptor(MATCH_SECTIONS, s.globe, s.enter, viewportAspect(), shownWipes(passedWipeCount(s.enter, MATCH_SECTIONS)));
}

/**
 * Subscribes a DOM component to a coarse value derived from the shot on screen and the scroll state.
 * Re-renders only when the selected value changes, and switches under the replay wipe with the camera.
 */
export function useLiveShot<T>(select: (shot: ShotDescriptor, s: Readonly<ScrollState>) => T, serverValue: T): T {
  return useSyncExternalStore(
    subscribeBoth,
    () => {
      const s = getScrollState();
      return select(currentShot(s), s);
    },
    () => serverValue
  );
}
