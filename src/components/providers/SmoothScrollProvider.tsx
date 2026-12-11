"use client";

import { ReactLenis, type LenisRef } from "lenis/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { updateTriggers } from "@/lib/scroll/triggers";

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
}

/**
 * Lenis smooth scroll (its own rAF). Every smoothed step updates the scroll triggers
 * synchronously, so the scroll store and the camera rig see the position Lenis just set
 * in the same frame. Disabled with prefers-reduced-motion (native scroll events drive the triggers).
 */
export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const reducedMotion = usePrefersReducedMotion();
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const lenis = lenisRef.current?.lenis;
    lenis?.on("scroll", updateTriggers);
    return () => {
      lenis?.off("scroll", updateTriggers);
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return <>{children}</>;
  }

  return (
    <ReactLenis root ref={lenisRef} options={{ lerp: 0.08, smoothWheel: true, autoRaf: true }}>
      {children}
    </ReactLenis>
  );
}
