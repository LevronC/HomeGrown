"use client";

import { useSyncExternalStore } from "react";
import { getScrollState, subscribeScroll, type ScrollState } from "./scrollStore";

/**
 * Subscribes a component to one derived value of the scroll store. The
 * component re-renders only when the selected value changes, so select
 * coarse values (a quantised opacity, a revealed-line count) rather than raw
 * progress where possible.
 */
export function useScrollSelector<T>(
  selector: (s: Readonly<ScrollState>) => T,
  serverValue: T
): T {
  return useSyncExternalStore(
    subscribeScroll,
    () => selector(getScrollState()),
    () => serverValue
  );
}

/** Rounds to steps of 1/steps so subscribers re-render at most `steps` times per pass. */
export function quantise(value: number, steps = 40): number {
  return Math.round(value * steps) / steps;
}
