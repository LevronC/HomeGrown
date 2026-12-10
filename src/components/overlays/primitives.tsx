"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { clsx } from "clsx";

/**
 * Shared overlay primitives for every section. Sections 3 to 8 should build
 * from these instead of restyling cards, eyebrows and reveals per section.
 */

type PanelVariant = "hero" | "quiet";

const PANEL_CLASSES: Record<PanelVariant, string> = {
  // Floating overlay over the 3D scene (DESIGN_TOKENS 4: hero card shadow).
  hero: "rounded-2xl border border-black/10 bg-white shadow-hero",
  // Secondary panel that sits on the scene without lifting off it.
  quiet: "rounded-2xl border border-black/10 bg-white shadow-sm",
};

export function Panel({
  variant = "hero",
  className,
  style,
  children,
}: {
  variant?: PanelVariant;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div className={clsx(PANEL_CLASSES[variant], className)} style={style}>
      {children}
    </div>
  );
}

/** Section eyebrow (DESIGN_TOKENS 2: Eyebrow). */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={clsx(
        "text-xs font-semibold uppercase tracking-[0.18em] text-stetson sm:text-sm",
        className
      )}
    >
      {children}
    </p>
  );
}

/**
 * Reveals its content once when it enters the viewport (DESIGN_TOKENS 6:
 * rise 24 px, 0.8 s ease-out-expo, children staggered 100 ms via `RevealItem`).
 * Items rise out of a mask instead of fading, so text never shows at reduced
 * contrast mid-animation.
 * `wipe` adds the broadcast graphic wipe (left to right) to the container.
 * Content stays visible without JavaScript and with reduced motion (see globals.css).
 */
export function Reveal({
  variant = "fade",
  className,
  children,
}: {
  variant?: "fade" | "wipe";
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.revealed = "false";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.revealed = "true";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The observed element is never clipped: IntersectionObserver treats a fully
  // clipped target as not intersecting, so the wipe sits on an inner surface.
  return (
    <div ref={ref} className={clsx("reveal", variant === "wipe" && "reveal-wipe", className)}>
      <div className="reveal-surface">{children}</div>
    </div>
  );
}

/** A staggered child of `Reveal`. `index` sets the 100 ms stagger step. */
export function RevealItem({
  index = 0,
  className,
  children,
}: {
  index?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={clsx("reveal-item", className)} style={{ "--i": index } as CSSProperties}>
      {children}
    </div>
  );
}
