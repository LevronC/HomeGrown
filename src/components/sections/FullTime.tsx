"use client";

import { useEffect, useState } from "react";
import { QUICK_VIEW_URL } from "@/components/chrome/QuickViewLink";
import { Eyebrow, Panel, Reveal, RevealItem } from "@/components/overlays/primitives";
import { CONTACT, FULL_TIME_LINE } from "@/content/secondHalf";

const PILL =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 text-sm font-medium text-black transition-colors duration-200 ease-[var(--ease-ui)] hover:border-stetson hover:bg-stetson hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stetson";

/**
 * Section 8, Full time. Dusk: the sun drops and the floodlights come on (components/stadium/
 * MatchLighting.tsx). The scorebug reads FT (no score). Contact, then the credits footer.
 */
export function FullTime() {
  return (
    <section
      id="full-time"
      tabIndex={-1}
      aria-labelledby="full-time-heading"
      className="relative focus:outline-none"
    >
      {/* The lights come up over this stretch before the card arrives. */}
      <div className="flex h-[105svh] items-end pb-[20svh]"><p className="closing-line">Cheminy, Uganda.<br />DeLand, Florida.<br /><strong>Two places I call home.</strong></p></div>
      {/* On phones the card sits at the bottom of its block, so at the very end of the page, with the
          footer in view, it still clears the fixed scorebug and Quick view (check:transitions asserts it). */}
      <div className="mx-auto flex min-h-svh max-w-7xl items-end px-4 pt-24 pb-8 sm:items-center sm:px-6 sm:pb-24">
        <Reveal className="w-full max-w-xl">
          <Panel className="p-6 sm:p-8">
            <RevealItem index={0}>
              <Eyebrow>08 · Full time</Eyebrow>
            </RevealItem>
            <RevealItem index={1}>
              <h2 id="full-time-heading" className="mt-2 text-2xl font-medium leading-tight text-black sm:text-4xl">
                {FULL_TIME_LINE}
              </h2>
            </RevealItem>
            <RevealItem index={2}>
              <div className="mt-6">
                <EmailCopy />
              </div>
            </RevealItem>
            <RevealItem index={3}>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Links">
                {[CONTACT.linkedin, CONTACT.github, CONTACT.resume, { label: "Quick view", href: QUICK_VIEW_URL }].map((l) => (
                  <li key={l.label}>
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className={PILL}>
                      {l.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 12 12 4M6 4h6v6" />
                      </svg>
                    </a>
                  </li>
                ))}
              </ul>
            </RevealItem>
          </Panel>
        </Reveal>
      </div>
    </section>
  );
}

/** The address as a mailto link, with a copy button (status announced politely). */
function EmailCopy() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (status === "idle") return;
    const t = window.setTimeout(() => setStatus("idle"), 2400);
    return () => window.clearTimeout(t);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={`mailto:${CONTACT.email}`} className="text-lg font-medium text-stetson underline underline-offset-4 sm:text-xl">
        {CONTACT.email}
      </a>
      <button type="button" onClick={copy} data-copy-email className={PILL}>
        {status === "copied" ? "Copied" : "Copy email"}
      </button>
      <span role="status" aria-live="polite" className="text-sm text-muted">
        {status === "copied" ? "Email address copied." : status === "failed" ? "Copy did not work; select the address instead." : ""}
      </span>
    </div>
  );
}

/** Credits for every image and boundary source, and the build line. */
export function MatchFooter() {
  return (
    <footer className="relative z-10 border-t border-black/10 bg-white px-4 py-8 text-xs leading-relaxed text-black sm:px-6">
      <div className="mx-auto max-w-7xl space-y-2">
        <p>
          Imagery: USGS The National Map (NASA Blue Marble, Landsat, USDA NAIP), public domain. Stadium aerial: USDA
          NAIP, October 2025, public domain. Kween: Sentinel-2 cloudless 2024 (s2maps.eu) by EOX IT Services GmbH
          (contains modified Copernicus Sentinel data 2024), CC BY 4.0, colour-matched to the globe. Boundaries: US Census
          Bureau TIGER/Line (Florida, Volusia County, DeLand; simplified, not an official Census product). Uganda outline: Natural Earth via world-atlas.
        </p>
        <p className="font-medium">Built by Levi Cheptoyek.</p>
      </div>
    </footer>
  );
}
