"use client";

import { useLenis } from "lenis/react";
import { useEffect, useId, useRef, useState } from "react";
import { formatMatchClock } from "@/lib/sections/clock";
import { MATCH_SECTIONS, type MatchSectionDefinition } from "@/lib/sections/registry";
import { useScrollSelector } from "@/lib/scroll/useScrollSelector";
import { easeUi } from "@/lib/motion";

/** Globe progress at which the scorebug arrives with the stadium. */
const SCOREBUG_GLOBE_THRESHOLD = 0.92;

interface ScorebugProps {
  /** Always show (reduced motion, preset previews). Otherwise it appears as the stadium arrives. */
  forceVisible?: boolean;
}

/**
 * Broadcast scorebug and section navigation. Reads section and clock state
 * from the scroll store, and scrolls through Lenis so navigation uses the same
 * easing as the wheel (and the camera rig follows the same path).
 */
export function Scorebug({ forceVisible = false }: ScorebugProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const lenis = useLenis();

  const activeSectionId = useScrollSelector((s) => s.activeSectionId, MATCH_SECTIONS[0].id);
  const activeSection =
    MATCH_SECTIONS.find((s) => s.id === activeSectionId) ?? MATCH_SECTIONS[0];
  // The clock string is the subscribed value, so the bug re-renders once per displayed change.
  const clock = useScrollSelector(
    (s) =>
      formatMatchClock({
        phase: (MATCH_SECTIONS.find((m) => m.id === s.activeSectionId) ?? MATCH_SECTIONS[0]).phase,
        phaseProgress: s.phaseProgress,
        marks: s.clockMarks[s.activeSectionId],
      }),
    formatMatchClock({ phase: "pre_match", phaseProgress: 0 })
  );
  const arrived = useScrollSelector(
    (s) => s.activeSectionId !== "pre-match" || s.globe >= SCOREBUG_GLOBE_THRESHOLD,
    false
  );
  const visible = forceVisible || arrived;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function handleSelect(section: MatchSectionDefinition) {
    setOpen(false);
    const target = document.getElementById(section.id);
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.6, easing: easeUi });
    } else {
      target.scrollIntoView({ behavior: "auto", block: "start" });
    }
    target.focus({ preventScroll: true });
  }

  return (
    // Always in the tab order (keyboard users reach it from the top of the page): before kickoff it is
    // hidden until it holds focus, then shows like it does on arrival.
    <nav
      aria-label="Matchday sections"
      className={`fixed left-3 top-3 z-50 transition-[opacity,transform] duration-500 ease-[var(--ease-out-expo)] sm:left-6 sm:top-5 ${
        visible || open
          ? "translate-y-0 opacity-100"
          : "pointer-events-none -translate-y-2 opacity-0 focus-within:pointer-events-auto focus-within:translate-y-0 focus-within:opacity-100"
      }`}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-11 items-stretch overflow-hidden rounded-full border border-black/15 bg-white text-left shadow-sm transition-shadow duration-200 ease-[var(--ease-ui)] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stetson"
      >
        <span className="flex items-center bg-stetson px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white sm:px-3.5 sm:text-xs">
          HOME
        </span>
        <span className="font-broadcast tabular-nums-broadcast flex items-center bg-black px-3 py-2 text-sm font-semibold tracking-[0.04em] text-white sm:text-base">
          {clock}
        </span>
        <span className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-black sm:px-3.5 sm:text-sm">
          <span className="max-w-[96px] truncate sm:max-w-none">
            {activeSection.label}
          </span>
          <span className="sr-only">Open matchday section navigation</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className={`h-3 w-3 shrink-0 transition-transform duration-200 ease-[var(--ease-ui)] ${
              open ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
          </svg>
        </span>
      </button>

      {open && (
        <div
          id={menuId}
          className="mt-2 w-64 rounded-2xl border border-black/15 bg-white p-2 shadow-[0_24px_80px_rgba(0,0,0,0.16)]"
        >
          <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Matchday Programme
          </p>
          <ul className="mt-1 space-y-0.5">
            {MATCH_SECTIONS.map((section) => {
              const isCurrent = section.id === activeSection.id;
              return (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(section)}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`flex min-h-10 w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors duration-200 ease-[var(--ease-ui)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-stetson ${
                      isCurrent
                        ? "bg-stetson font-medium text-white"
                        : "text-black hover:bg-surface"
                    }`}
                  >
                    <span>{section.label}</span>
                    <span
                      className={`font-broadcast tabular-nums-broadcast text-xs font-semibold tracking-[0.06em] ${
                        isCurrent ? "text-white/90" : "text-muted"
                      }`}
                    >
                      {section.shortLabel}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button className="w-full border-t border-black/15 px-3 py-3 text-left text-sm" onClick={() => {
            setOpen(false);
            const settings = document.querySelector<HTMLDetailsElement>("#match-settings");
            if (settings) {
              settings.open = true;
              settings.querySelector("select")?.focus({preventScroll:true});
            }
          }}>Appearance and crowd sound</button>
        </div>
      )}
    </nav>
  );
}
