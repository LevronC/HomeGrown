"use client";

import { clsx } from "clsx";
import type { ReactNode } from "react";
import { getScrollState, type ScrollState } from "@/lib/scroll/scrollStore";
import { quantise, useScrollSelector } from "@/lib/scroll/useScrollSelector";

type Range = [start: number, end: number];

interface SceneCaptionProps {
  /** Progress range over which the caption fades in. Omit to start visible. */
  fadeIn?: Range;
  /** Progress range over which the caption fades out. Omit to stay visible. */
  fadeOut?: Range;
  /** Which store value drives the fades. Default: the Section 0 globe progress. */
  source?: (s: Readonly<ScrollState>) => number;
  /** False renders the caption static and fully visible (reduced motion, previews). */
  enabled?: boolean;
  className?: string;
  children: ReactNode;
}

const globeSource = (s: Readonly<ScrollState>) => s.globe;

function ramp(t: number, [a, b]: Range): number {
  return Math.max(0, Math.min(1, (t - a) / Math.max(1e-6, b - a)));
}

export function captionOpacity(t: number, fadeIn?: Range, fadeOut?: Range): number {
  const inV = fadeIn ? ramp(t, fadeIn) : 1;
  const outV = fadeOut ? 1 - ramp(t, fadeOut) : 1;
  return Math.min(inV, outV);
}

/**
 * Caption pinned over a 3D camera move, faded by scroll progress. Lives inside
 * a sticky stage, so it never scrolls under the scorebug or Quick view link.
 * Faded-out captions stop taking pointer events but stay in the accessibility
 * tree: screen reader users read the page in order, not by scroll position.
 */
export function SceneCaption({
  fadeIn,
  fadeOut,
  source = globeSource,
  enabled = true,
  className,
  children,
}: SceneCaptionProps) {
  const opacity = useScrollSelector(
    (s) => (enabled ? quantise(captionOpacity(source(s), fadeIn, fadeOut)) : 1),
    enabled ? captionOpacity(source(getScrollState()), fadeIn, fadeOut) : 1
  );
  const hidden = opacity <= 0.01;

  return (
    <div
      className={clsx(
        "will-change-[opacity,transform]",
        hidden && "pointer-events-none",
        className
      )}
      style={
        enabled
          ? { opacity, transform: `translateY(${((1 - opacity) * 12).toFixed(1)}px)` }
          : undefined
      }
    >
      {children}
    </div>
  );
}
