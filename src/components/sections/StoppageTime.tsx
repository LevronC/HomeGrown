"use client";

import { Reveal, RevealItem } from "@/components/overlays/primitives";
import { SECOND_HALF_ADDED_MINUTES, STOPPAGE_COPY } from "@/content/secondHalf";
import { FourthOfficialBoard } from "./FirstHalf";

/**
 * Section 7, Stoppage time. The fourth official's board goes up (+3, Barlow Condensed) and the clock
 * runs 90+1 to 90+3 as the added minutes pass, over what Levi is working on now.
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
            <div className="mx-auto mt-4 max-w-md rounded-xl bg-white/95 px-5 py-4 shadow-sm">
              <p className="text-center text-base font-medium text-black sm:text-lg">{STOPPAGE_COPY.intro}</p>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-black sm:text-base">
                {STOPPAGE_COPY.items.map((item) => {
                  const [lead, ...rest] = item.split(": ");
                  return (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-stetson" />
                      <span>
                        <span className="font-medium">{lead}:</span> {rest.join(": ")}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 border-t border-black/10 pt-3 text-center text-sm font-medium text-stetson sm:text-base">{STOPPAGE_COPY.closing}</p>
            </div>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}
