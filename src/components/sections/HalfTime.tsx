"use client";

import { Confirm } from "@/components/overlays/Confirm";
import { Eyebrow, Panel, Reveal, RevealItem } from "@/components/overlays/primitives";
import { HALF_TIME } from "@/content/secondHalf";

/**
 * Section 4, Half-time. The quietest section: the camera rests high over the empty pitch and the
 * page is one editorial column, no broadcast graphics. The clock holds on HT (phase `half_time`).
 */
export function HalfTime() {
  return (
    <section
      id="half-time"
      tabIndex={-1}
      aria-labelledby="half-time-heading"
      className="relative mx-auto flex min-h-[170svh] max-w-7xl flex-col justify-center px-4 py-[30svh] focus:outline-none sm:px-6"
    >
      <Reveal className="max-w-xl">
        <Panel variant="quiet" className="p-5 sm:p-8">
          <RevealItem index={0}>
            <Eyebrow>04 · Half-time</Eyebrow>
          </RevealItem>
          <RevealItem index={1}>
            <h2 id="half-time-heading" className="mt-2 text-2xl font-medium leading-tight text-black sm:text-4xl">
              In the dressing room.
            </h2>
          </RevealItem>
          <RevealItem index={2}>
            <p className="mt-4 text-base leading-relaxed text-black sm:text-lg">{HALF_TIME.facts.join(" ")}</p>
          </RevealItem>
          <RevealItem index={3}>
            <div className="mt-4 space-y-3 text-sm leading-relaxed sm:text-base">
              <p>
                <Confirm note={HALF_TIME.confirm.why} />
              </p>
              <p>
                <Confirm note={HALF_TIME.confirm.heritage} />
              </p>
            </div>
          </RevealItem>
        </Panel>
      </Reveal>
    </section>
  );
}
