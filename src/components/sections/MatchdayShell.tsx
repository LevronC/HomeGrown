"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { DuskPaper } from "@/components/chrome/DuskPaper";
import { DebugOverlay, type DebugTelemetry } from "@/components/chrome/DebugOverlay";
import { MatchSettings } from "@/components/chrome/MatchSettings";
import { QuickViewLink } from "@/components/chrome/QuickViewLink";
import { Scorebug } from "@/components/chrome/Scorebug";
import {playRun} from "@/components/stadium/warmup";
import { LineupCard } from "@/components/overlays/LineupCard";
import { Eyebrow, Panel } from "@/components/overlays/primitives";
import { DescentCaptions } from "@/components/descent/DescentCaptions";
import { DescentStill } from "@/components/descent/DescentStill";
import { BroadcastGraphics } from "@/components/chrome/BroadcastGraphics";
import { ReplayWipe } from "@/components/chrome/ReplayWipe";
import { FirstHalf } from "@/components/sections/FirstHalf";
import { FullTime, MatchFooter } from "@/components/sections/FullTime";
import { HalfTime } from "@/components/sections/HalfTime";
import { HomeEnd } from "@/components/sections/HomeEnd";
import { SecondHalf } from "@/components/sections/SecondHalf";
import { StoppageTime } from "@/components/sections/StoppageTime";
import { ShotStill } from "@/components/stadium/ShotStill";
import type { ClockMark } from "@/lib/scroll/scrollStore";
import { useScrollSelector } from "@/lib/scroll/useScrollSelector";
import { HANDOVER } from "@/lib/descent/path";
import { TeamSheetList } from "@/components/overlays/TeamSheetList";
import type { ToneMappingMode } from "@/components/stadium/StadiumCanvas";
import { MATCH_SECTIONS, type CameraPresetId } from "@/lib/sections/registry";
import {
  resetScrollState,
  setClockMarks,
  setScrollState,
  setSectionProgress,
} from "@/lib/scroll/scrollStore";
import { addRefreshListener, createTrigger, refreshTriggers } from "@/lib/scroll/triggers";

const StadiumCanvas = dynamic(
  () => import("@/components/stadium/StadiumCanvas").then((m) => m.StadiumCanvas),
  { ssr: false }
);

const DescentMap = dynamic(() => import("@/components/descent/DescentMap").then(m => m.DescentMap), { ssr: false });


const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

interface MatchdayShellProps {
  initialPreset?: CameraPresetId | null;
  /** Section 3 move shown fully drawn on a forced preset (previews and still capture). */
  previewMove?: string | null;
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

/** Every section fully arrived and revealed (reduced motion and preset previews). */
function settledState() {
  const all = Object.fromEntries(MATCH_SECTIONS.map((s) => [s.id, 1]));
  return { globe: 1, enter: all, reveal: all };
}

/**
 * Scroll windows shared by every section (sections 3 to 8 inherit them):
 * - enter:  camera moves into the section preset while its top travels from the
 *           bottom of the viewport to 35% from the top.
 * - reveal: section content reveal while its top travels from 60% to the top.
 * - active: section owns the scorebug while it crosses the viewport centre.
 */
function createSectionTriggers(): Array<() => void> {
  const triggers: Array<() => void> = [];

  const preMatch = document.getElementById("pre-match");
  if (preMatch) {
    triggers.push(
      createTrigger({
        trigger: preMatch,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => setScrollState({ globe: self.progress }),
        onRefresh: (self) => setScrollState({ globe: self.progress }),
      })
    );
  }

  for (const section of MATCH_SECTIONS) {
    const el = document.getElementById(section.id);
    if (!el) continue;

    if (section.cameraTransition !== "globe") {
      triggers.push(
        createTrigger({
          trigger: el,
          start: "top bottom",
          end: "top 35%",
          onUpdate: (self) => setSectionProgress("enter", section.id, self.progress),
          onRefresh: (self) => setSectionProgress("enter", section.id, self.progress),
        }),
        createTrigger({
          trigger: el,
          start: "top 60%",
          end: "top top",
          onUpdate: (self) => setSectionProgress("reveal", section.id, self.progress),
          onRefresh: (self) => setSectionProgress("reveal", section.id, self.progress),
        })
      );
    }

    // Section shots (BRIEF 6.5 live and replay beats): entry window like a section's, plus play
    // progress from the cut (top at 67.5%, the entry midpoint) until the beat's bottom leaves.
    for (const shot of section.shots ?? []) {
      const shotEl = document.getElementById(`shot-${shot.id}`);
      if (!shotEl) continue;
      triggers.push(
        createTrigger({
          trigger: shotEl,
          start: "top bottom",
          end: "top 35%",
          onUpdate: (self) => setSectionProgress("enter", shot.id, self.progress),
          onRefresh: (self) => setSectionProgress("enter", shot.id, self.progress),
        }),
        createTrigger({
          trigger: shotEl,
          start: "top 67.5%",
          end: "bottom bottom",
          onUpdate: (self) => setSectionProgress("play", shot.id, self.progress),
          onRefresh: (self) => setSectionProgress("play", shot.id, self.progress),
        })
      );
    }

    triggers.push(
      createTrigger({
        trigger: el,
        start: "top center",
        end: "bottom center",
        onToggle: (self) => {
          if (self.isActive) setScrollState({ activeSectionId: section.id });
        },
        onUpdate: (self) => {
          if (self.isActive) setScrollState({ phaseProgress: self.progress });
        },
        // A load or jump straight into a section (reload mid-page, a resize) toggles nothing, so the
        // owner of the viewport centre is also taken on every refresh.
        onRefresh: (self) => {
          if (self.isActive) setScrollState({ activeSectionId: section.id, phaseProgress: self.progress });
        },
      })
    );
  }

  return triggers;
}

/**
 * Match-clock keyframes from the layout: every `data-clock-*` element in a section is a keyframe at
 * the progress where it crosses the viewport centre (the scorebug's phase progress runs from the
 * section's top at the centre to its bottom at the centre).
 */
function measureClockMarks(): void {
  for (const section of MATCH_SECTIONS) {
    const el = document.getElementById(section.id);
    if (!el) continue;
    const box = el.getBoundingClientRect();
    if (box.height <= 0) continue;
    const marks: ClockMark[] = [];
    el.querySelectorAll<HTMLElement>("[data-clock-seconds],[data-clock-added],[data-clock-ht]").forEach((m) => {
      const p = Math.max(0, Math.min(1, (m.getBoundingClientRect().top - box.top) / box.height));
      const d = m.dataset;
      if (d.clockSeconds !== undefined) marks.push({ p, seconds: Number(d.clockSeconds) });
      else if (d.clockAdded !== undefined) marks.push({ p, added: Number(d.clockAdded), base: Number(d.clockBase ?? 45) });
      else marks.push({ p, halfTime: true });
    });
    if (marks.length) setClockMarks(section.id, marks.sort((a, b) => a.p - b.p));
  }
}

export function MatchdayShell({
  initialPreset = null,
  previewMove = null,
  stillCaptureMode = false,
  toneMapping = "agx",
  debugEnabled = false,
  portraitSrc = null,
}: MatchdayShellProps) {
  const [sceneReady, setSceneReady] = useState(false);
  const [telemetry, setTelemetry] = useState<DebugTelemetry | null>(null);
  const reducedMotion = useReducedMotion();
  const [noWebGL, setNoWebGL] = useState(false);
  const globe = useScrollSelector((s) => s.globe, 0);
  const prepareStadium = useScrollSelector(s => s.globe > 0.58, false);
  const arrived = useScrollSelector(s => s.globe >= HANDOVER, false);
  const stillRoute = reducedMotion || noWebGL;
  const mapVisible = !initialPreset && (stillRoute ? globe < 0.999 : !arrived || !sceneReady);
  // Triggers run whenever the page scrolls (reduced motion included: the still
  // fallback and the scorebug still follow the section). Motion layout (pinned
  // stage, caption fades) is off with reduced motion.
  const triggersEnabled = !initialPreset && !stillCaptureMode;
  const scrollDriven = triggersEnabled && !reducedMotion;

  useIsoLayoutEffect(() => {
    if (!triggersEnabled) {
      measureClockMarks();
      resetScrollState({
        ...settledState(),
        globe: initialPreset === "globe-elgon" ? 0 : 1,
      });
      return;
    }
    resetScrollState(reducedMotion ? { reveal: settledState().reveal } : {});
    const triggers = createSectionTriggers();
    const offRefresh = addRefreshListener(measureClockMarks);
    refreshTriggers();
    measureClockMarks();
    return () => {
      offRefresh();
      triggers.forEach((kill) => kill());
    };
  }, [triggersEnabled, reducedMotion, initialPreset]);

  const formationMode = initialPreset
    ? initialPreset === "main" || initialPreset === "high-tactical" || initialPreset === "behind-goal-south"
      ? "on"
      : "off"
    : reducedMotion
    ? "on"
    : "auto";

  const forcedMove = initialPreset ? previewMove : null;

  if (stillCaptureMode && initialPreset) {
    return (
      <div
        data-still-ready={sceneReady ? "true" : "false"}
        data-preset={initialPreset}
        className="relative h-screen w-screen overflow-hidden bg-surface"
      >
        <StadiumCanvas
          forcedPreset={initialPreset}
          formation="off"
          forcedMove={previewMove}
          stillCaptureMode
          toneMapping={toneMapping}
          debugEnabled={debugEnabled}
          onTelemetry={setTelemetry}
          onSceneReady={() => setSceneReady(true)}
        />
        {debugEnabled && <DebugOverlay telemetry={telemetry} />}
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      {(initialPreset || (prepareStadium && !reducedMotion && !noWebGL)) && <StadiumCanvas
        forcedPreset={initialPreset}
        formation={forcedMove ? "off" : formationMode}
        forcedMove={forcedMove}
        toneMapping={toneMapping}
        debugEnabled={debugEnabled}
        onTelemetry={setTelemetry}
        onSceneReady={() => setSceneReady(true)}
      />}
      {mapVisible && <DescentStill posterOnly={!stillRoute} />}
      {mapVisible && !stillRoute && <DescentMap onUnavailable={() => setNoWebGL(true)} />}
      {!mapVisible && stillRoute && <ShotStill />}
      {!initialPreset && <BroadcastGraphics still={stillRoute} />}
      {scrollDriven && !stillRoute && <ReplayWipe />}

      {!initialPreset && <DuskPaper />}
      <Scorebug forceVisible={!scrollDriven} />
      <QuickViewLink /><MatchSettings />
      {debugEnabled && <DebugOverlay telemetry={telemetry} />}

      <main id="main-content" className="relative z-10">
        {/* Section 0: Pre-match. A pinned caption stage over the globe-to-stadium move. */}
        <section
          id="pre-match"
          tabIndex={-1}
          aria-labelledby="pre-match-heading"
          className="relative h-[1120svh] focus:outline-none"
        >
          <div className="sticky top-0 h-svh"><DescentCaptions /></div>
        </section>

        <div aria-hidden="true" className="h-[55svh]" />
        {/* Section 1: Team news */}
        <section
          id="team-news"
          tabIndex={-1}
          aria-labelledby="team-news-heading"
          className="mx-auto flex min-h-[148svh] max-w-7xl items-center px-4 py-20 focus:outline-none sm:px-6"
        >
          <div className="w-full max-w-lg">
            <LineupCard portraitMode="photo" portraitSrc={portraitSrc} />
            {!stillRoute && <div className="run-controls" role="group" aria-label="Warm up as Levi">
              <button onClick={()=>playRun(1)}>↖ Dribble left</button>
              <button onClick={()=>playRun(-1)}>Dribble right ↗</button>
            </div>}
          </div>
        </section>

        {/* Section 2: Team sheet (4-3-3, own goal at the bottom, back to front) */}
        <section
          id="team-sheet"
          tabIndex={-1}
          aria-labelledby="team-sheet-heading"
          className="mx-auto flex max-w-7xl flex-col px-4 pb-20 pt-20 focus:outline-none sm:px-6 sm:pt-24"
        >
          <Panel variant="quiet" className="max-w-sm px-4 py-3 sm:max-w-md sm:p-6">
            <Eyebrow>02 · Team sheet · 4-3-3</Eyebrow>
            <h2
              id="team-sheet-heading"
              className="mt-1 text-xl font-medium leading-tight text-black sm:mt-1.5 sm:text-4xl"
            >
              Starting XI, built from the back.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
              Testing in goal, data and infrastructure at the back, backend in
              midfield with No. 27, interfaces and AI up front.
            </p>
          </Panel>

          {/* Open pitch window so the in-scene 4-3-3 reads before the printed team sheet */}
          <div className="pointer-events-none h-[95svh] sm:h-[96svh]" aria-hidden="true" />

          <Panel variant="quiet" className="p-5 sm:p-6">
            <TeamSheetList />
          </Panel>
        </section>

        {/* Section 3: First half (three moments, then added time and the whistle) */}
        <FirstHalf />

        {/* Sections 4 to 8 */}
        <HalfTime />
        <SecondHalf />
        <HomeEnd />
        <StoppageTime />
        <FullTime />
      </main>
      <MatchFooter />
    </div>
  );
}
