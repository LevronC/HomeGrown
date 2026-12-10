"use client";

import {
  BENCH_SUBSTITUTES,
  FORMATION_LINES,
  LINE_LABELS,
  STARTING_XI,
  type FormationSlot,
} from "@/lib/pitch/formation";
import { clsx } from "clsx";

/**
 * Printed team sheet for Section 2: the starting XI grouped by line, back to
 * front, with hairline rules instead of a grid of identical cards (BRIEF 3.3).
 * It is the readable, no-3D version of the in-scene formation.
 */
export function TeamSheetList() {
  return (
    <div>
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-4">
        {FORMATION_LINES.map((line) => {
          const players = STARTING_XI.filter((s) => s.line === line);
          return (
            <section key={line} aria-labelledby={`line-${line}`}>
              <h3
                id={`line-${line}`}
                className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson"
              >
                {LINE_LABELS[line].title}
              </h3>
              <p className="mt-1 text-sm text-muted">{LINE_LABELS[line].role}</p>
              <ul className="mt-3 border-t border-black/15">
                {players.map((slot) => (
                  <PlayerRow key={slot.id} slot={slot} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <p className="mt-6 border-t border-black/10 pt-4 text-sm text-muted">
        <span className="font-semibold text-black">Bench:</span>{" "}
        {BENCH_SUBSTITUTES.join(" · ")}
      </p>
    </div>
  );
}

function PlayerRow({ slot }: { slot: FormationSlot }) {
  const isLevi = Boolean(slot.isLevi);
  return (
    <li
      className={clsx(
        "flex items-baseline gap-3 border-b border-black/10 py-2.5",
        isLevi && "-mx-2 rounded-lg border-b-transparent bg-surface px-2"
      )}
    >
      <span
        className={clsx(
          "font-broadcast tabular-nums-broadcast inline-flex h-7 min-w-7 shrink-0 translate-y-0.5 items-center justify-center rounded-md px-1.5 text-base font-bold leading-none",
          isLevi ? "bg-hatter text-black" : slot.line === "gk" ? "bg-black text-white" : "bg-stetson text-white"
        )}
      >
        {slot.shirtNumber}
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-black">
          <span className="font-semibold">{slot.id}</span>
          <span className="text-muted"> · </span>
          {slot.skillsLabel}
        </p>
        {isLevi && <p className="mt-0.5 text-xs text-muted">Levi, No. 27</p>}
      </div>
    </li>
  );
}
