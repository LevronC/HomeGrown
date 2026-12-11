"use client";

import { Eyebrow, Panel, Reveal, RevealItem } from "@/components/overlays/primitives";
import { HOME_END, HOME_END_COPY } from "@/content/secondHalf";
import { SECOND_HALF_HANDOFF_MINUTE } from "./SecondHalf";

/**
 * Section 6, Home end. The camera turns to the home (west) stand, where the supporters' card display
 * goes up in Stetson green and white (components/stadium/Supporters.tsx: pattern only, no figures).
 * Community work in DeLand. The clock runs on to 90:00.
 */
export function HomeEnd() {
  return (
    <section
      id="home-end"
      tabIndex={-1}
      aria-labelledby="home-end-heading"
      className="relative focus:outline-none"
    >
      <div data-clock-seconds={SECOND_HALF_HANDOFF_MINUTE * 60} className="absolute left-0 top-0 h-px w-px" aria-hidden="true" />
      <div data-clock-seconds={90 * 60} className="absolute bottom-0 left-0 h-px w-px" aria-hidden="true" />

      {/* Open view of the stand as the camera turns. */}
      <div className="h-[70svh]" aria-hidden="true" />

      <div className="mx-auto flex max-w-7xl justify-end px-4 pb-[45svh] sm:px-6">
        <Reveal className="w-full max-w-lg">
          <Panel className="p-5 sm:p-7">
            <RevealItem index={0}>
              <Eyebrow>06 · Home end · DeLand</Eyebrow>
            </RevealItem>
            <RevealItem index={1}>
              <h2 id="home-end-heading" className="mt-2 text-2xl font-medium leading-tight text-black sm:text-3xl">
                The home end.
              </h2>
              <p className="mt-2 text-base leading-relaxed text-muted">{HOME_END_COPY.subline}</p>
            </RevealItem>
            <RevealItem index={2}>
              <ul className="mt-4 space-y-4 border-t border-black/10 pt-4">
                {HOME_END.map((c) => (
                  <li key={c.id}>
                    <h3 className="text-lg font-medium text-black">{c.club}</h3>
                    <p className="text-sm text-muted">
                      {c.role} · <span className="font-broadcast tabular-nums-broadcast">{c.dates}</span>
                    </p>
                    {c.lead ? <p className="mt-1.5 text-sm font-medium leading-relaxed text-black sm:text-base">{c.lead}</p> : null}
                    <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed text-black sm:text-base">
                      {c.impact.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                    {c.link ? (
                      <a
                        href={c.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex min-h-11 items-center rounded-full border border-black/15 px-4 text-sm font-medium text-stetson transition-colors duration-200 ease-[var(--ease-ui)] hover:border-stetson hover:bg-stetson hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stetson"
                      >
                        {c.link.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : null}
                  </li>
                ))}
                <li>
                  <h3 className="text-lg font-medium text-black">Bonner Program at Stetson</h3>
                  <p className="text-sm text-muted">Community service</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-black sm:text-base">{HOME_END_COPY.bonner}</p>
                </li>
              </ul>
            </RevealItem>
          </Panel>
        </Reveal>
      </div>
    </section>
  );
}
