"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { QuickViewLink } from "@/components/chrome/QuickViewLink";
import { Scorebug } from "@/components/chrome/Scorebug";
import { LineupCard } from "@/components/overlays/LineupCard";
import { BENCH_SUBSTITUTES, STARTING_XI } from "@/lib/pitch/formation";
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
}

export function MatchdayShell({
  initialPreset = null,
  previewPassingMove = false,
  stillCaptureMode = false,
}: MatchdayShellProps) {
  const [activeSectionId, setActiveSectionId] = useState<string>(MATCH_SECTIONS[0].id);
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [section0Progress, setSection0Progress] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);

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
      el.scrollIntoView({ behavior: "smooth", block: "start" });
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
          forcedPreset={initialPreset}
          onSceneReady={() => setSceneReady(true)}
          showFormation={false}
          showPassingMove={false}
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative min-h-screen">
      <StadiumCanvas
        activeSectionId={activeSectionId}
        section0Progress={section0Progress}
        forcedPreset={initialPreset}
        onSceneReady={() => setSceneReady(true)}
        showFormation={showFormation}
        showPassingMove={showPassingMove}
      />

      <Scorebug
        activeSectionId={activeSectionId}
        phaseProgress={phaseProgress}
        onSelectSection={handleSelectSection}
      />
      <QuickViewLink />

      <main id="main-content" className="relative z-10">
        {/* Section 0: Pre-match */}
        <section
          id="pre-match"
          aria-labelledby="pre-match-heading"
          className="mx-auto flex min-h-[160vh] max-w-7xl flex-col justify-between px-4 pb-24 pt-28 sm:px-6 sm:pt-36"
        >
          <div className="max-w-xl rounded-2xl border border-black/10 bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.12)] sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson sm:text-sm">
              00 · Pre-match
            </p>
            <h1
              id="pre-match-heading"
              className="mt-3 text-4xl font-medium leading-[1.02] tracking-tight text-black sm:text-6xl"
            >
              Kween, Uganda.
            </h1>
            <p className="mt-3 text-lg leading-snug text-muted sm:text-xl">
              Mount Elgon to DeLand, Florida. Home ground.
            </p>
          </div>

          <div className="max-w-md self-end rounded-2xl border border-black/10 bg-white p-6 shadow-sm sm:p-7">
            <p className="font-broadcast tabular-nums-broadcast text-sm font-semibold uppercase tracking-[0.14em] text-stetson">
              KO 4:40 PM EDT · Oct 24, 2026
            </p>
            <p className="mt-2 text-xl font-medium text-black sm:text-2xl">
              Spec Martin Stadium.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Scroll to follow the arc onto the pitch before kickoff.
            </p>
          </div>
        </section>

        {/* Section 1: Team news */}
        <section
          id="team-news"
          aria-labelledby="team-news-heading"
          className="mx-auto flex min-h-screen max-w-7xl items-center px-4 py-20 sm:px-6"
        >
          <div className="w-full max-w-3xl">
            <h2 id="team-news-heading" className="sr-only">
              Team news
            </h2>
            <LineupCard />
          </div>
        </section>

        {/* Section 2: Team sheet */}
        <section
          id="team-sheet"
          aria-labelledby="team-sheet-heading"
          className="mx-auto flex min-h-[120vh] max-w-7xl flex-col justify-between px-4 py-20 sm:px-6"
        >
          <div className="max-w-xl rounded-2xl border border-black/10 bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson sm:text-sm">
              02 · Team sheet · 4-3-3
            </p>
            <h2
              id="team-sheet-heading"
              className="mt-2 text-3xl font-medium leading-tight text-black sm:text-5xl"
            >
              Starting XI on the pitch.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Skills grouped by role from goalkeeper (testing and security) to
              front three (interfaces and AI retrieval), with No. 27 in central
              midfield.
            </p>
          </div>

          {/* Semantic DOM team sheet for screen readers, mobile & non-3D legibility */}
          <div className="mt-8 rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STARTING_XI.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-start gap-3 rounded-xl border border-black/10 bg-surface p-3"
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
              ))}
            </div>

            <div className="mt-4 border-t border-black/10 pt-4 text-sm text-muted">
              <span className="font-semibold text-black">Bench:</span>{" "}
              {BENCH_SUBSTITUTES.join(" · ")}
            </div>
          </div>
        </section>

        {/* Sections 3..8 placeholders (Phase 4) */}
        {MATCH_SECTIONS.filter((s) => !s.implementedInSlice).map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-heading`}
            className="mx-auto flex min-h-[70vh] max-w-7xl items-center px-4 py-16 sm:px-6"
          >
            <div className="max-w-xl rounded-2xl border border-black/10 bg-white p-6 shadow-xs sm:p-8">
              <p className="font-broadcast tabular-nums-broadcast text-xs font-semibold uppercase tracking-[0.16em] text-stetson">
                {section.shortLabel} · Camera: {CAMERA_PRESETS[section.defaultPreset].label}
              </p>
              <h2
                id={`${section.id}-heading`}
                className="mt-2 text-3xl font-medium text-black sm:text-4xl"
              >
                {section.label}
              </h2>
              <p className="mt-2 text-sm text-muted">
                Foundation shell active. Content and match sequences arrive in Phase 4.
              </p>
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
