"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DebugOverlay, type DebugTelemetry } from "@/components/chrome/DebugOverlay";
import { QuickViewLink } from "@/components/chrome/QuickViewLink";
import { Scorebug } from "@/components/chrome/Scorebug";
import { LineupCard } from "@/components/overlays/LineupCard";
import { Eyebrow, Panel } from "@/components/overlays/primitives";
import { SceneCaption } from "@/components/overlays/SceneCaption";
import { TeamSheetList } from "@/components/overlays/TeamSheetList";
import type { ToneMappingMode } from "@/components/stadium/StadiumCanvas";
import { MATCH_SECTIONS, type CameraPresetId } from "@/lib/sections/registry";
import {
  resetScrollState,
  setScrollState,
  setSectionProgress,
} from "@/lib/scroll/scrollStore";
import { CAMERA_PRESETS } from "@/lib/stadium/presets";

const StadiumCanvas = dynamic(
  () => import("@/components/stadium/StadiumCanvas").then((m) => m.StadiumCanvas),
  { ssr: false }
);

gsap.registerPlugin(ScrollTrigger);

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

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
function createSectionTriggers(): ScrollTrigger[] {
  const triggers: ScrollTrigger[] = [];

  const preMatch = document.getElementById("pre-match");
  if (preMatch) {
    triggers.push(
      ScrollTrigger.create({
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
        ScrollTrigger.create({
          trigger: el,
          start: "top bottom",
          end: "top 35%",
          onUpdate: (self) => setSectionProgress("enter", section.id, self.progress),
          onRefresh: (self) => setSectionProgress("enter", section.id, self.progress),
        }),
        ScrollTrigger.create({
          trigger: el,
          start: "top 60%",
          end: "top top",
          onUpdate: (self) => setSectionProgress("reveal", section.id, self.progress),
          onRefresh: (self) => setSectionProgress("reveal", section.id, self.progress),
        })
      );
    }

    triggers.push(
      ScrollTrigger.create({
        trigger: el,
        start: "top center",
        end: "bottom center",
        onToggle: (self) => {
          if (self.isActive) setScrollState({ activeSectionId: section.id });
        },
        onUpdate: (self) => {
          if (self.isActive) setScrollState({ phaseProgress: self.progress });
        },
      })
    );
  }

  return triggers;
}

export function MatchdayShell({
  initialPreset = null,
  previewPassingMove = false,
  stillCaptureMode = false,
  toneMapping = "agx",
  debugEnabled = false,
  portraitSrc = null,
}: MatchdayShellProps) {
  const [sceneReady, setSceneReady] = useState(false);
  const [telemetry, setTelemetry] = useState<DebugTelemetry | null>(null);
  const reducedMotion = useReducedMotion();
  // Triggers run whenever the page scrolls (reduced motion included: the still
  // fallback and the scorebug still follow the section). Motion layout (pinned
  // stage, caption fades) is off with reduced motion.
  const triggersEnabled = !initialPreset && !stillCaptureMode;
  const scrollDriven = triggersEnabled && !reducedMotion;

  useIsoLayoutEffect(() => {
    if (!triggersEnabled) {
      resetScrollState({
        ...settledState(),
        globe: initialPreset === "globe-elgon" ? 0 : 1,
      });
      return;
    }
    resetScrollState(reducedMotion ? { reveal: settledState().reveal } : {});
    const triggers = createSectionTriggers();
    ScrollTrigger.refresh();
    return () => triggers.forEach((t) => t.kill());
  }, [triggersEnabled, reducedMotion, initialPreset]);

  const formationMode = initialPreset
    ? initialPreset === "main" || initialPreset === "high-tactical" || initialPreset === "behind-goal-south"
      ? "on"
      : "off"
    : reducedMotion
    ? "on"
    : "auto";

  const showPassingMove = previewPassingMove || initialPreset === "high-tactical";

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
      <StadiumCanvas
        forcedPreset={initialPreset}
        formation={formationMode}
        showPassingMove={showPassingMove}
        toneMapping={toneMapping}
        debugEnabled={debugEnabled}
        onTelemetry={setTelemetry}
        onSceneReady={() => setSceneReady(true)}
      />

      <Scorebug forceVisible={!scrollDriven} />
      <QuickViewLink />
      {debugEnabled && <DebugOverlay telemetry={telemetry} />}

      <main id="main-content" className="relative z-10">
        {/* Section 0: Pre-match. A pinned caption stage over the globe-to-stadium move. */}
        <section
          id="pre-match"
          tabIndex={-1}
          aria-labelledby="pre-match-heading"
          className={scrollDriven ? "relative h-[270svh] focus:outline-none" : "relative focus:outline-none"}
        >
          <div
            className={
              scrollDriven
                ? "sticky top-0 mx-auto flex h-svh max-w-7xl flex-col justify-between px-4 pb-8 pt-20 sm:px-6 sm:pb-12 sm:pt-24"
                : "mx-auto flex max-w-7xl flex-col gap-6 px-4 pb-16 pt-20 sm:px-6 sm:pt-24"
            }
          >
            <SceneCaption fadeOut={[0.3, 0.52]} enabled={scrollDriven}>
              <Panel className="max-w-xl p-6 sm:p-8">
                <Eyebrow>00 · Pre-match</Eyebrow>
                <h1
                  id="pre-match-heading"
                  className="mt-3 text-4xl font-medium leading-[1.02] tracking-tight text-black sm:text-6xl"
                >
                  Kween, Uganda.
                </h1>
                <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
                  On the slopes of Mount Elgon.
                </p>
              </Panel>
            </SceneCaption>

            <SceneCaption fadeIn={[0.88, 0.98]} enabled={scrollDriven} className="sm:self-end">
              <Panel className="max-w-md p-6 sm:p-7">
                <Eyebrow>Saturday, October 24, 2026</Eyebrow>
                <p className="mt-2 text-3xl font-medium leading-tight tracking-tight text-black sm:text-4xl">
                  DeLand, Florida.
                </p>
                <p className="mt-2 text-base leading-relaxed text-muted">
                  Kickoff 4:40 p.m. EDT. Spec Martin Stadium, the home ground.
                </p>
              </Panel>
            </SceneCaption>
          </div>
        </section>

        {/* Section 1: Team news */}
        <section
          id="team-news"
          tabIndex={-1}
          aria-labelledby="team-news-heading"
          className="mx-auto flex min-h-svh max-w-7xl items-center px-4 py-20 focus:outline-none sm:px-6"
        >
          <div className="w-full max-w-4xl">
            <LineupCard portraitMode="photo" portraitSrc={portraitSrc} />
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
          <div className="pointer-events-none h-[62svh] sm:h-[58svh]" aria-hidden="true" />

          <Panel variant="quiet" className="p-5 sm:p-6">
            <TeamSheetList />
          </Panel>
        </section>

        {/* Sections 3..8 plain titled placeholders (Phase 4) */}
        {MATCH_SECTIONS.filter((s) => !s.implementedInSlice).map((section) => (
          <section
            key={section.id}
            id={section.id}
            tabIndex={-1}
            aria-labelledby={`${section.id}-heading`}
            className="mx-auto flex min-h-[55vh] max-w-7xl items-center px-4 py-12 focus:outline-none sm:px-6"
          >
            <Panel variant="quiet" className="max-w-xl p-6 sm:p-8">
              <p className="font-broadcast tabular-nums-broadcast text-xs font-semibold uppercase tracking-[0.16em] text-stetson">
                {section.shortLabel} · {CAMERA_PRESETS[section.defaultPreset].label}
              </p>
              <h2
                id={`${section.id}-heading`}
                className="mt-2 text-2xl font-medium text-black sm:text-3xl"
              >
                {section.label}
              </h2>
            </Panel>
          </section>
        ))}
      </main>
    </div>
  );
}
