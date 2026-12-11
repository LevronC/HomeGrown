"use client";

import { useEffect, useRef, useState } from "react";
import { FIRST_HALF_ADDED_MINUTES, MOMENTS, type Moment } from "@/content/firstHalf";
import { Eyebrow, Panel, Reveal, RevealItem } from "@/components/overlays/primitives";

/**
 * Section 3, First half. The page flow carries the scroll beats (shot markers read by the camera
 * rig) and the readable copy; the broadcast graphics over the scene live in `BroadcastGraphics`.
 * Clock keyframes are `data-clock-*` attributes, measured from this layout on every refresh.
 */
export function FirstHalf() {
  return (
    <section id="first-half" tabIndex={-1} aria-labelledby="first-half-heading" className="relative focus:outline-none">
      {/* Kickoff: the section's own entry is the live cut to the main camera. */}
      <div data-clock-seconds={0} className="mx-auto flex min-h-[85svh] max-w-7xl items-start px-4 pt-24 sm:px-6 sm:pt-28">
        <Panel variant="quiet" className="max-w-md px-4 py-3 sm:p-6">
          <Eyebrow>03 · First half · Kickoff</Eyebrow>
          <h2 id="first-half-heading" className="mt-1 text-xl font-medium leading-tight text-black sm:mt-1.5 sm:text-4xl">
            Three moments from the first half.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            Each one live from the main camera, then the replay, with the build drawn on the pitch as a passing move.
          </p>
        </Panel>
      </div>

      {MOMENTS.map((m) => (
        <MomentBlock key={m.id} moment={m} />
      ))}

      <AddedTimeBeat />
    </section>
  );
}

function MomentBlock({ moment: m }: { moment: Moment }) {
  return (
    <article aria-labelledby={`moment-${m.id}-heading`} data-moment={m.id}>
      {/* Live play: the ball runs the move (main camera pans with it). */}
      <div id={`shot-${m.id}-live`} data-shot className="relative h-[105svh]" aria-hidden="true">
        {/*
         * Clock keyframes: the minute starts at the live cut (this beat's top at 67.5% of the viewport,
         * so the marker sits 17.5svh above it, reaching the centre at the cut) and runs to 59 s at the
         * replay cut. The clock reads the moment's minute for the whole live beat.
         */}
        <div data-clock-seconds={m.minute * 60} className="absolute left-0 top-[-17.5svh] h-px w-px" />
        <div data-clock-seconds={m.minute * 60 + 59} className="absolute left-0 top-[calc(100%-17.5svh)] h-px w-px" />
      </div>
      {/* Replay: freeze-frame, the move drawn as telestration. */}
      <div id={`shot-${m.id}-replay`} data-shot className="h-[150svh]" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 pb-[30svh] sm:px-6">
        <MomentPanel moment={m} />
      </div>
    </article>
  );
}

function MomentPanel({ moment: m }: { moment: Moment }) {
  return (
    <Reveal className="ml-auto max-w-2xl">
      <Panel className="p-5 sm:p-8">
        <RevealItem index={0}>
          <Eyebrow>
            <span className="font-broadcast tabular-nums-broadcast">{m.minute}&apos;</span> · First half
          </Eyebrow>
          <h3 id={`moment-${m.id}-heading`} className="mt-2 text-2xl font-medium leading-tight tracking-tight text-black sm:text-4xl">
            {m.title}
          </h3>
          <p className="mt-1 text-lg leading-snug text-black sm:text-xl">{m.kicker}</p>
          <p className="mt-3 text-base leading-relaxed text-muted">{m.summary}</p>
        </RevealItem>

        <RevealItem index={1}>
          <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-black/10 pt-5 text-sm leading-relaxed sm:grid-cols-[8.5rem_1fr] sm:text-base">
            <dt className="font-medium text-black">What it is</dt>
            <dd className="-mt-3 text-muted sm:mt-0">{m.what}</dd>
            <dt className="font-medium text-black">My part</dt>
            <dd className="-mt-3 text-muted sm:mt-0">{m.part}</dd>
            <dt className="font-medium text-black">Stack</dt>
            <dd className="-mt-3 sm:mt-0">
              <ul className="flex flex-wrap gap-1.5" aria-label={`${m.title} stack`}>
                {m.stack.map((s) => (
                  <li key={s} className="rounded-full border border-black/15 px-2.5 py-0.5 text-xs text-black sm:text-sm">
                    {s}
                  </li>
                ))}
              </ul>
            </dd>
            <dt className="font-medium text-black">Result</dt>
            <dd className="-mt-3 sm:mt-0">
              <ul className="space-y-1.5 text-black">
                {m.results.map((r) => (
                  <li key={r} className="border-l-2 border-hatter pl-3">
                    {r}
                  </li>
                ))}
              </ul>
            </dd>
          </dl>
        </RevealItem>

        <RevealItem index={2}>
          <div className="mt-5 border-t border-black/10 pt-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stetson">The move</p>
            <ol className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
              {m.move.map((n, i) => (
                <li key={n.id} className="flex gap-2.5">
                  <span className="font-broadcast tabular-nums-broadcast w-4 shrink-0 font-bold text-stetson">{i + 1}</span>
                  <span className="text-black">
                    {n.label}
                    {n.sub ? <span className="text-muted">, {n.sub}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </RevealItem>

        {m.embed ? (
          <RevealItem index={3}>
            <SimulatorEmbed src={m.embed.src} title={m.embed.title} />
          </RevealItem>
        ) : null}

        <RevealItem index={m.embed ? 4 : 3}>
          <ul className="mt-5 flex flex-wrap gap-2 border-t border-black/10 pt-5" aria-label={`${m.title} links`}>
            {m.links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2 text-sm font-medium text-black transition-colors duration-200 hover:border-stetson hover:bg-stetson hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stetson"
                >
                  {l.label}
                  <span className="sr-only"> for {m.title} (opens in a new tab)</span>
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
  );
}

/**
 * The bare simulator, mounted only once the panel is close to the viewport (nothing loads before).
 * The host sends no X-Frame-Options or CSP frame-ancestors (checked 2026-12-10), so it can be framed.
 */
function SimulatorEmbed({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="mt-5 border-t border-black/10 pt-5">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stetson">Run it</p>
      <div ref={ref} className="mt-2 aspect-[4/3] w-full overflow-hidden rounded-xl border border-black/10 bg-surface sm:aspect-[16/10]">
        {near ? (
          <iframe src={src} title={title} loading="lazy" className="h-full w-full" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">Loading the simulator</div>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        The live simulator from the case study.{" "}
        <a href={src} target="_blank" rel="noopener noreferrer" className="font-medium text-stetson underline underline-offset-2">
          Open it full screen<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </div>
  );
}

/** End of the half: the fourth official's board, the clock runs 45+n, then the whistle (HT). */
function AddedTimeBeat() {
  const added = Array.from({ length: FIRST_HALF_ADDED_MINUTES }, (_, i) => i + 1);
  return (
    <div id="shot-board" data-shot data-clock-seconds={45 * 60} className="relative h-[190svh]">
      <div className="sticky top-0 flex h-svh items-center justify-center px-4">
        <Reveal>
          <RevealItem index={0}>
            <FourthOfficialBoard minutes={FIRST_HALF_ADDED_MINUTES} />
          </RevealItem>
          <RevealItem index={1}>
            <p className="mt-4 text-center text-base text-black sm:text-lg">
              <span className="rounded-md bg-white/95 px-2 py-1">
                {FIRST_HALF_ADDED_MINUTES} minutes added. Then the half-time whistle.
              </span>
            </p>
          </RevealItem>
        </Reveal>
      </div>
      {/* Clock keyframes: 45+1, 45+2 as the added minutes pass, then HT. */}
      {added.map((n) => (
        <div key={n} data-clock-added={n} className="absolute left-0 h-px w-px" style={{ top: `${20 + (n - 1) * 20}%` }} aria-hidden="true" />
      ))}
      <div data-clock-ht className="absolute left-0 h-px w-px" style={{ top: "62%" }} aria-hidden="true" />
    </div>
  );
}

/** Fourth official's board (BRIEF 6.2). Barlow Condensed figures on a dark LED panel. */
export function FourthOfficialBoard({ minutes }: { minutes: number }) {
  return (
    <figure className="mx-auto w-[min(78vw,320px)] select-none" aria-label={`Fourth official's board: ${minutes} minutes added`} role="img">
      <div className="rounded-xl border-4 border-black bg-[#111] p-2 shadow-hero">
        <div className="flex items-center justify-between rounded-md bg-stetson px-3 py-1">
          <span className="font-broadcast text-xs font-semibold uppercase tracking-[0.2em] text-white">Added time</span>
          <span className="font-broadcast text-xs font-semibold uppercase tracking-[0.2em] text-white">1H</span>
        </div>
        <div className="font-broadcast tabular-nums-broadcast flex items-center justify-center py-3 text-[7.5rem] font-bold leading-none text-white sm:text-[9rem]">
          +{minutes}
        </div>
      </div>
      <div className="mx-auto h-16 w-3 rounded-b bg-black" />
    </figure>
  );
}
