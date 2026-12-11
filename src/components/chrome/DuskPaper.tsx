"use client";

import { useEffect } from "react";
import { duskProgress } from "@/components/stadium/MatchLighting";
import { getScrollState, subscribeScroll } from "@/lib/scroll/scrollStore";
import { paperAt } from "@/lib/stadium/paper";

/**
 * Scroll-driven page paper: sets `--paper` on the root from the full-time entry (the same dusk
 * progress the scene uses), so the paper behind the canvas and the still route warms with the sky.
 * Text never sits on the bare paper (panels are white); tests/second-half.test.ts checks the dusk
 * paper still holds AA for body, muted and green text in case it ever does.
 */
export function DuskPaper() {
  useEffect(() => {
    const root = document.documentElement;
    let last = "";
    const apply = () => {
      const paper = paperAt(duskProgress(getScrollState().enter["full-time"] ?? 0));
      if (paper === last) return;
      last = paper;
      root.style.setProperty("--paper", paper);
      root.dataset.dusk = paper === paperAt(0) ? "off" : "on";
    };
    apply();
    const off = subscribeScroll(apply);
    return () => {
      off();
      root.style.removeProperty("--paper");
    };
  }, []);
  return null;
}
