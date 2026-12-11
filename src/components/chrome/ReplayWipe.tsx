"use client";

import { useEffect, useRef } from "react";
import { MATCH_SECTIONS } from "@/lib/sections/registry";
import { getScrollState, subscribeScroll } from "@/lib/scroll/scrollStore";
import { passedWipeCount } from "@/lib/stadium/shotDescriptor";
import { activateLatch, commitLatch, deactivateLatch, shownWipes } from "@/lib/stadium/wipeLatch";
import { DURATION_MS, EASE_UI } from "@/lib/motion";

/** Wipe timing (SHOTLIST rule 3: 280 ms): in, cut under full cover, out. */
const IN_MS = DURATION_MS.replayWipe / 2;
const HOLD_FRAMES = 2;
const OUT_MS = DURATION_MS.replayWipe / 2;
/** Arriving on the page mid-section (reload, restored scroll): no wipe for this long after mount. */
const SETTLE_MS = 900;

type WipeLog = { t: number; covered: boolean; from: number; to: number }[];

/**
 * The replay wipe (BRIEF 6.5: "a short wipe into and out of replays"). When the scroll passes a wipe
 * shot, a full-frame panel sweeps in left to right; at full cover the latch moves to the scroll's
 * latest target (camera, telestration and graphics switch together, unseen); then the panel sweeps
 * out. Shots crossed while a wipe runs fold into it, so a fast jump plays one wipe, not many.
 */
export function ReplayWipe() {
  const panel = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const mountedAt = performance.now();
    const target = () => passedWipeCount(getScrollState().enter, MATCH_SECTIONS);
    activateLatch(target());
    const log: WipeLog = [];
    (window as unknown as { __wipeLog?: WipeLog }).__wipeLog = log;
    // For the transition gate: whether the shot on screen is waiting on a wipe.
    (window as unknown as { __wipeState?: () => unknown }).__wipeState = () => ({ shown: shownWipes(target()), target: target() });
    let running = false;
    let cancelled = false;
    const frames = (n: number) => new Promise<void>((r) => {
      const step = (k: number) => (k <= 0 ? r() : requestAnimationFrame(() => step(k - 1)));
      step(n);
    });

    const run = async () => {
      running = true;
      try {
        while (!cancelled && shownWipes(target()) !== target()) {
          if (label.current) label.current.textContent = isReplayAt(target()) ? "Replay" : "Live";
          el.style.visibility = "visible";
          await el.animate([{ transform: "translateX(-101%)" }, { transform: "translateX(0)" }], { duration: IN_MS, easing: EASE_UI, fill: "forwards" }).finished;
          if (cancelled) return;
          const from = shownWipes(target());
          const to = target();
          // Coverage check for the transition gate: the panel spans the viewport when the cut lands.
          const r = el.getBoundingClientRect();
          log.push({ t: performance.now(), covered: r.left <= 0.5 && r.right >= window.innerWidth - 0.5, from, to });
          commitLatch(to);
          await frames(HOLD_FRAMES);
          if (cancelled) return;
          await el.animate([{ transform: "translateX(0)" }, { transform: "translateX(101%)" }], { duration: OUT_MS, easing: EASE_UI, fill: "forwards" }).finished;
          el.style.visibility = "hidden";
        }
      } catch {
        // Animation cancelled (unmount): nothing to do.
      } finally {
        running = false;
      }
    };

    const onScroll = () => {
      const t = target();
      if (shownWipes(t) === t || running) return;
      if (performance.now() - mountedAt < SETTLE_MS) {
        commitLatch(t);
        return;
      }
      void run();
    };
    const unsubscribe = subscribeScroll(onScroll);
    return () => {
      cancelled = true;
      unsubscribe();
      el.getAnimations().forEach((a) => a.cancel());
      deactivateLatch();
    };
  }, []);

  return (
    <div ref={panel} className="replay-wipe" aria-hidden="true">
      <div className="absolute inset-0 bg-stetson" />
      <div className="absolute inset-y-0 right-0 w-3 bg-white" />
      <div className="absolute inset-y-0 right-5 w-1 bg-hatter" />
      <div className="absolute inset-0 flex items-center justify-center">
        <span ref={label} className="font-broadcast text-5xl font-bold uppercase tracking-[0.12em] text-white sm:text-7xl">
          Replay
        </span>
      </div>
    </div>
  );
}

/** Whether the shot reached after `wipes` wipe shots is a replay. */
function isReplayAt(wipes: number): boolean {
  let n = 0;
  for (const section of MATCH_SECTIONS) {
    for (const shot of section.shots ?? []) {
      if (shot.transition !== "wipe") continue;
      n++;
      if (n === wipes) return Boolean(shot.replay);
    }
  }
  return false;
}
