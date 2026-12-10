"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DebugOverlay, type DebugTelemetry } from "@/components/chrome/DebugOverlay";
import { QuickViewLink } from "@/components/chrome/QuickViewLink";
import { Scorebug } from "@/components/chrome/Scorebug";
import { LineupCard } from "@/components/overlays/LineupCard";
import type { ToneMappingMode } from "@/components/stadium/StadiumCanvas";
import { BENCH_SUBSTITUTES, STARTING_XI, type FormationLine } from "@/lib/pitch/formation";
import {
  type CameraPresetId,
  MATCH_SECTIONS,
  type MatchSectionDefinition,
} from "@/lib/sections/registry";
import { CAMERA_PRESETS } from "@/lib/stadium/presets";

const StadiumCanvas = dynamic(
  () => import("@/components/stadium/StadiumCanvas").then((m) => m.StadiumCanvas),
  { ssr: false }
);

gsap.registerPlugin(ScrollTrigger);

interface MatchdayShellProps {
  initialPreset?: CameraPresetId | null;
  previewPassingMove?: boolean;
  stillCaptureMode?: boolean;
  toneMapping?: ToneMappingMode;
  debugEnabled?: boolean;
  portraitSrc?: string | null;
}

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
}

const LINE_THRESHOLDS: Record<FormationLine, number> = {
  gk: 0.0,
  defence: 0.18,
  midfield: 0.42,
  attack: 0.68,
};

export function MatchdayShell({
  initialPreset = null,
  previewPassingMove = false,
  stillCaptureMode = false,
  toneMapping = "agx",
  debugEnabled = false,
  portraitSrc = null,
}: MatchdayShellProps) {
  const [activeSectionId, setActiveSectionId] = useState<string>(MATCH_SECTIONS[0].id);
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [section0Progress, setSection0Progress] = useState(0);
  const [teamSheetProgress, setTeamSheetProgress] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [telemetry, setTelemetry] = useState<DebugTelemetry | null>(null);

  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stillCaptureMode || initialPreset) return;
    const triggers: ScrollTrigger[] = [];

    const preMatchEl = document.getElementById("pre-match");
    if (preMatchEl) {
      triggers.push(
        ScrollTrigger.create({
          trigger: preMatchEl,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => setSection0Progress(self.progress),
        })
      );
    }

    const teamSheetEl = document.getElementById("team-sheet");
    if (teamSheetEl) {
      triggers.push(
        ScrollTrigger.create({
          trigger: teamSheetEl,
          start: "top 90%",
          end: "top 25%",
          scrub: true,
          onUpdate: (self) => setTeamSheetProgress(self.progress),
        })
      );
    }

    for (const sec of MATCH_SECTIONS) {
      const el = document.getElementById(sec.id);
      if (!el) continue;
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: "top center",
          end: "bottom center",
          onEnter: () => setActiveSectionId(sec.id),
          onEnterBack: () => setActiveSectionId(sec.id),
          onUpdate: (self) => {
            if (self.isActive) {
              setPhaseProgress(self.progress);
            }
          },
        })
      );
    }

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, [initialPreset, stillCaptureMode]);

  function handleSelectSection(sec: MatchSectionDefinition) {
    setActiveSectionId(sec.id);
    const el = document.getElementById(sec.id);
    if (el) {
      el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }
  }

  const showFormation = useMemo(() => {
    if (initialPreset) {
      return initialPreset === "main" || initialPreset === "high-tactical";
    }
    return activeSectionId === "team-sheet";
  }, [activeSectionId, initialPreset]);

  const showPassingMove = useMemo(() => {
    if (previewPassingMove) return true;
    return initialPreset === "high-tactical";
  }, [initialPreset, previewPassingMove]);

  const effectiveTeamProgress =
    reducedMotion || initialPreset ? 1 : Math.max(0.05, teamSheetProgress);

  const scorebugVisible =
    reducedMotion ||
    Boolean(initialPreset) ||
    activeSectionId !== "pre-match" ||
    section0Progress >= 0.78;

  // Section 0 copy timing: origin visible at start, destination visible as camera arrives
  const originOpacity = reducedMotion
    ? 1
    : Math.max(0.15, Math.min(1, 1 - (section0Progress - 0.35) / 0.28));
  const arrivalOpacity = reducedMotion
    ? 1
    : Math.max(0, Math.min(1, (section0Progress - 0.55) / 0.25));

  if (stillCaptureMode && initialPreset) {
    return (
      <div
        data-still-ready={sceneReady ? "true" : "false"}
        data-preset={initialPreset}
        className="relative h-screen w-screen overflow-hidden bg-surface"
      >
        <StadiumCanvas
          activeSectionId="team-sheet"
          section0Progress={initialPreset === "globe-elgon" ? 0 : 1}
          teamSheetProgress={1}
          forcedPreset={initialPreset}
          stillCaptureMode={stillCaptureMode}
          toneMapping={toneMapping}
          debugEnabled={debugEnabled}
          onTelemetry={setTelemetry}
          onSceneReady={() => setSceneReady(true)}
          showFormation={false}
          showPassingMove={false}
        />
        {debugEnabled && <DebugOverlay telemetry={telemetry} />}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative min-h-screen">
      <StadiumCanvas
        activeSectionId={activeSectionId}
        section0Progress={section0Progress}
        teamSheetProgress={effectiveTeamProgress}
        forcedPreset={initialPreset}
        toneMapping={toneMapping}
        debugEnabled={debugEnabled}
        onTelemetry={setTelemetry}
        onSceneReady={() => setSceneReady(true)}
        showFormation={showFormation}
        showPassingMove={showPassingMove}
      />

      <Scorebug
        activeSectionId={activeSectionId}
        phaseProgress={phaseProgress}
        visible={scorebugVisible}
        onSelectSection={handleSelectSection}
      />
      <QuickViewLink />
      {debugEnabled && <DebugOverlay telemetry={telemetry} />}

      <main id="main-content" className="relative z-10">
        {/* Section 0: Pre-match (Mount Elgon -> Spec Martin continuous move) */}
        <section
          id="pre-match"
          aria-labelledby="pre-match-heading"
          className="mx-auto flex min-h-[195vh] max-w-7xl flex-col justify-between px-4 pb-24 pt-24 sm:px-6 sm:pt-32"
        >
          <div
            style={{ opacity: originOpacity }}
            className="max-w-xl rounded-2xl border border-black/10 bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.12)] transition-opacity duration-300 sm:p-8"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson sm:text-sm">
              00 · Pre-match
            </p>
            <h1
              id="pre-match-heading"
              className="mt-3 text-4xl font-medium leading-[1.02] tracking-tight text-black sm:text-6xl"
            >
              Kween, Uganda.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
              On the slopes of Mount Elgon. Scroll to follow the line across the
              Atlantic to the home ground.
            </p>
          </div>

          <div
            style={{ opacity: arrivalOpacity }}
            className="max-w-md self-end rounded-2xl border border-black/10 bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.12)] transition-opacity duration-300 sm:p-7"
          >
            <p className="font-broadcast tabular-nums-broadcast text-sm font-semibold uppercase tracking-[0.14em] text-stetson">
              KO 4:40 PM EDT · Oct 24, 2026
            </p>
            <p className="mt-2 text-2xl font-medium leading-tight text-black sm:text-3xl">
              DeLand, Florida. Home ground.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Kickoff 4:40 p.m. EDT. Spec Martin Stadium.
            </p>
          </div>
        </section>

        {/* Section 1: Team news */}
        <section
          id="team-news"
          aria-labelledby="team-news-heading"
          className="mx-auto flex min-h-screen max-w-7xl items-center px-4 py-20 sm:px-6"
        >
          <div className="w-full max-w-4xl">
            <h2 id="team-news-heading" className="sr-only">
              Team news
            </h2>
            <LineupCard portraitMode="photo" portraitSrc={portraitSrc} />
          </div>
        </section>

        {/* Section 2: Team sheet (4-3-3, back to front) */}
        <section
          id="team-sheet"
          aria-labelledby="team-sheet-heading"
          className="mx-auto flex max-w-7xl flex-col px-4 pb-20 pt-24 sm:px-6 sm:pt-32"
        >
          <div className="max-w-xs rounded-2xl border border-black/10 bg-white px-4 py-3 shadow-sm sm:max-w-md sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson sm:text-sm">
              02 · Team sheet · 4-3-3
            </p>
            <h2
              id="team-sheet-heading"
              className="mt-1 text-xl font-medium leading-tight text-black sm:mt-1.5 sm:text-4xl"
            >
              Starting XI on the pitch.
            </h2>
            <p className="mt-2 hidden text-sm leading-relaxed text-muted sm:block sm:text-base">
              Built from the back: GK (testing), back four (data and infra),
              midfield with No. 27 (backend), and front three (interfaces and AI).
            </p>
          </div>

          {/* Open pitch window so the 3D 4-3-3 formation reads first above the cards */}
          <div className="pointer-events-none h-[64vh] sm:h-[46vh]" aria-hidden="true" />

          <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
            <p className="mb-3 text-sm leading-relaxed text-muted sm:hidden">
              Built from the back: GK (testing), back four (data and infra),
              midfield with No. 27 (backend), and front three (interfaces and AI).
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STARTING_XI.map((slot) => {
                const revealed = effectiveTeamProgress >= LINE_THRESHOLDS[slot.line];
                return (
                  <div
                    key={slot.id}
                    className={`flex items-start gap-3 rounded-xl border p-3 transition-transform duration-300 ${
                      slot.isLevi
                        ? "border-hatter bg-surface ring-1 ring-hatter"
                        : revealed
                        ? "border-stetson/30 bg-surface"
                        : "border-black/10 bg-surface"
                    } ${revealed ? "translate-y-0" : "translate-y-1"}`}
                  >
                    <span
                      className={`font-broadcast tabular-nums-broadcast inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg px-2 text-lg font-bold leading-none ${
                        slot.isLevi
                          ? "bg-hatter text-black"
                          : slot.line === "gk"
                          ? "bg-black text-white"
                          : "bg-stetson text-white"
                      }`}
                    >
                      {slot.shirtNumber}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-black">
                        {slot.id} · {slot.roleTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">{slot.skillsLabel}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 border-t border-black/10 pt-4 text-sm text-muted">
              <span className="font-semibold text-black">Bench:</span>{" "}
              {BENCH_SUBSTITUTES.join(" · ")}
            </div>
          </div>
        </section>

        {/* Sections 3..8 plain titled placeholders (Phase 4) */}
        {MATCH_SECTIONS.filter((s) => !s.implementedInSlice).map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-heading`}
            className="mx-auto flex min-h-[55vh] max-w-7xl items-center px-4 py-12 sm:px-6"
          >
            <div className="max-w-xl rounded-2xl border border-black/10 bg-white p-6 shadow-xs sm:p-8">
              <p className="font-broadcast tabular-nums-broadcast text-xs font-semibold uppercase tracking-[0.16em] text-stetson">
                {section.shortLabel} · {CAMERA_PRESETS[section.defaultPreset].label}
              </p>
              <h2
                id={`${section.id}-heading`}
                className="mt-2 text-2xl font-medium text-black sm:text-3xl"
              >
                {section.label}
              </h2>
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
