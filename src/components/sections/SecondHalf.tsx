"use client";

import { ArmbandShirt } from "@/components/overlays/ArmbandShirt";
import { Eyebrow, Panel, Reveal, RevealItem } from "@/components/overlays/primitives";
import { ALSO_PLAYED_FOR, ARMBAND, HONOURS, SPELL_KIND_LABEL, SPELLS, type Spell } from "@/content/secondHalf";

/** Second-half clock: 45:00 at the restart, 68:00 where the home end takes over (it runs on to 90:00). */
export const SECOND_HALF_HANDOFF_MINUTE = 68;

const KIND_STYLE: Record<Spell["kind"], string> = {
  "first-club": "bg-black text-white",
  transfer: "bg-stetson text-white",
  loan: "bg-stetson-dark text-white ring-1 ring-inset ring-white/40",
  "first-team": "bg-white text-stetson ring-1 ring-inset ring-stetson",
};

/**
 * Section 5, Second half. The clock restarts at 45:00. The career reads as a transfer window over
 * the aerial camera: first club, the transfer to Stetson, the first team, and two loan spells.
 * Impact lines only (no schedules). Then compact blocks: Also played for, Honours, Armband.
 */
export function SecondHalf() {
  return (
    <section
      id="second-half"
      tabIndex={-1}
      aria-labelledby="second-half-heading"
      className="relative focus:outline-none"
    >
      {/* Clock keyframes: 45:00 at the restart, then on to the home end. */}
      <div data-clock-seconds={45 * 60} className="absolute left-0 top-0 h-px w-px" aria-hidden="true" />
      <div data-clock-seconds={SECOND_HALF_HANDOFF_MINUTE * 60} className="absolute bottom-0 left-0 h-px w-px" aria-hidden="true" />

      <div className="mx-auto flex min-h-[80svh] max-w-7xl items-start px-4 pt-24 sm:px-6 sm:pt-28">
        <Panel variant="quiet" className="max-w-md px-4 py-3 sm:p-6">
          <Eyebrow>05 · Second half · 45:00</Eyebrow>
          <h2 id="second-half-heading" className="mt-1 text-xl font-medium leading-tight text-black sm:mt-1.5 sm:text-4xl">
            The career, as transfers.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            First club in Uganda, the move to Stetson, the first team, and two summer loans.
          </p>
        </Panel>
      </div>

      <ol aria-label="Career, in order" className="mx-auto max-w-7xl space-y-[38svh] px-4 pb-[30svh] sm:px-6">
        {SPELLS.map((spell, i) => (
          <li key={spell.id} data-spell={spell.id} className={i % 2 ? "flex justify-end" : "flex justify-start"}>
            <TransferGraphic spell={spell} />
          </li>
        ))}
      </ol>

      <div className="mx-auto grid max-w-7xl gap-4 px-4 pb-[40svh] sm:px-6 md:grid-cols-3">
        <CompactBlock title="Also played for" id="also-played-for">
          <ul className="space-y-3">
            {ALSO_PLAYED_FOR.map((c) => (
              <li key={c.label}>
                <a href={c.href} target="_blank" rel="noopener noreferrer" className="font-medium text-stetson underline underline-offset-2">
                  {c.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <p className="text-sm text-muted">{c.note}</p>
              </li>
            ))}
          </ul>
        </CompactBlock>
        <CompactBlock title="Honours" id="honours">
          <ul className="space-y-2 text-sm text-black">
            {HONOURS.map((h) => (
              <li key={h} className="flex gap-2">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-hatter" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </CompactBlock>
        <CompactBlock title="Armband" id="armband">
          <div className="flex items-start gap-4">
            <ArmbandShirt className="h-auto w-24 shrink-0 sm:w-28" />
            <ul className="space-y-2 text-sm text-black">
              {ARMBAND.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        </CompactBlock>
      </div>
    </section>
  );
}

/** Broadcast transfer graphic: window strip, from/to, club and role, impact lines. */
function TransferGraphic({ spell }: { spell: Spell }) {
  return (
    <Reveal variant="wipe" className="w-full max-w-lg">
      <Panel className="overflow-hidden">
        <RevealItem index={0}>
          <div className="flex items-center justify-between gap-3 bg-black px-4 py-2 text-white">
            <span className="font-broadcast text-xs font-semibold uppercase tracking-[0.2em] sm:text-sm">{spell.window}</span>
            <span className={`font-broadcast rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] ${KIND_STYLE[spell.kind]}`}>
              {SPELL_KIND_LABEL[spell.kind]}
            </span>
          </div>
        </RevealItem>
        <div className="p-4 sm:p-6">
          {spell.from && spell.to ? (
            <RevealItem index={1}>
              <p className="font-broadcast flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                <span>{spell.from}</span>
                <svg aria-hidden="true" viewBox="0 0 16 8" className="h-2 w-4 text-stetson" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M0 4h14M11 1l3 3-3 3" />
                </svg>
                <span className="sr-only">to</span>
                <span className="text-stetson">{spell.to}</span>
              </p>
            </RevealItem>
          ) : null}
          <RevealItem index={2}>
            <h3 className="mt-1.5 text-xl font-medium leading-tight text-black sm:text-2xl">{spell.club}</h3>
            <p className="mt-0.5 text-sm text-muted">
              {spell.role} · <span className="font-broadcast tabular-nums-broadcast">{spell.dates}</span>
            </p>
          </RevealItem>
          <RevealItem index={3}>
            <ul className="mt-3 space-y-2 border-t border-black/10 pt-3 text-sm leading-relaxed text-black sm:text-base">
              {spell.impact.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </RevealItem>
        </div>
      </Panel>
    </Reveal>
  );
}

function CompactBlock({ title, id, children }: { title: string; id: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <Panel variant="quiet" className="h-full p-5">
        <RevealItem index={0}>
          <h3 id={`${id}-heading`} className="font-broadcast text-sm font-semibold uppercase tracking-[0.18em] text-stetson">
            {title}
          </h3>
        </RevealItem>
        <RevealItem index={1}>
          <div className="mt-3">{children}</div>
        </RevealItem>
      </Panel>
    </Reveal>
  );
}
