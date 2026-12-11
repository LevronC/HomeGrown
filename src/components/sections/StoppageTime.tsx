"use client";

import { Confirm } from "@/components/overlays/Confirm";
import { Reveal, RevealItem } from "@/components/overlays/primitives";
import { SECOND_HALF_ADDED_MINUTES, STOPPAGE_CONFIRM } from "@/content/secondHalf";
import { FourthOfficialBoard } from "./FirstHalf";

/**
 * Section 7, Stoppage time. The fourth official's board goes up (+3, Barlow Condensed) and the clock
 * runs 90+1 to 90+3 as the added minutes pass. What Levi is working on now is still to be supplied.
 */
export function StoppageTime() {
  const added = Array.from({ length: SECOND_HALF_ADDED_MINUTES }, (_, i) => i + 1);
  return (
    <section
      id="stoppage-time"
      tabIndex={-1}
      aria-labelledby="stoppage-time-heading"
      className="relative h-[210svh] focus:outline-none"
    >
      <div data-clock-seconds={90 * 60} className="absolute left-0 top-0 h-px w-px" aria-hidden="true" />
      {added.map((n) => (
        <div
          key={n}
          data-clock-added={n}
          data-clock-base={90}
          className="absolute left-0 h-px w-px"
          style={{ top: `${18 + (n - 1) * 17}%` }}
          aria-hidden="true"
        />
      ))}
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center px-4">
        <h2 id="stoppage-time-heading" className="sr-only">
          Stoppage time
        </h2>
        <Reveal>
          <RevealItem index={0}>
            <FourthOfficialBoard minutes={SECOND_HALF_ADDED_MINUTES} half="2H" />
          </RevealItem>
          <RevealItem index={1}>
            <div className="mx-auto mt-4 max-w-md rounded-xl bg-white/95 px-4 py-3 text-center shadow-sm">
              <p className="text-base text-black sm:text-lg">{SECOND_HALF_ADDED_MINUTES} minutes added. What I am working on now:</p>
              <p className="mt-2 text-sm">
                <Confirm note={STOPPAGE_CONFIRM} />
              </p>
            </div>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}
