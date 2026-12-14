"use client";

import { subscribeAppearance } from "@/components/chrome/MatchSettings";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { MOMENTS_BY_ID } from "@/content/firstHalf";
import { FIELD_BEARING_DEG } from "@/lib/descent/path";
import { projectOntoCoverStill } from "@/lib/pitch/coverStill";
import { getPresetFrame } from "@/lib/stadium/presets";
import { stillSrc } from "@/lib/stadium/stills";
import { useLiveShot } from "@/lib/stadium/useLiveShot";
import type { CameraPresetId } from "@/lib/sections/registry";

/** Sizes the move stills are rendered at (scripts/render-preset-stills.mjs). */
export const MOVE_STILL_SIZES = {
  landscape: { width: 1440, height: 900 },
  portrait: { width: 390, height: 844 },
} as const;

const LABEL_LIFT_Y = 2.1;

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

function useViewport(): { width: number; height: number } {
  const key = useSyncExternalStore(subscribeResize, () => `${window.innerWidth}x${window.innerHeight}`, () => "1440x900");
  const [width, height] = key.split("x").map(Number);
  return { width, height };
}

/**
 * Still route (reduced motion, no WebGL): the pre-rendered still of the shot on screen, crossfaded on
 * change. Replays use a still with the telestration baked in (lines only); their labels are real DOM
 * text placed with the same camera frame the still was rendered with.
 */
export function ShotStill() {
  const shot = useLiveShot((s) => `${s.presetId}|${s.replay && s.moveId ? s.moveId : ""}|${s.shotId}`, "aerial||");
  const [presetId, moveId, shotId] = shot.split("|");
  const view = useViewport();
  const portrait = view.width < view.height;
  const stillSize = portrait ? MOVE_STILL_SIZES.portrait : MOVE_STILL_SIZES.landscape;
  const night = useSyncExternalStore(subscribeAppearance, () => document.documentElement.dataset.match === "night", () => false);
  const playerView = ["team-news","home-end","full-time"].includes(shotId);
  const daySrc = playerView ? `/stills/player/${shotId}-${stillSize.width}.webp` : moveId
    ? `/stills/moves/${moveId}-${stillSize.width}.webp`
    : stillSrc(presetId as CameraPresetId, portrait);

  const src = night ? daySrc.replace("/stills/", "/stills/night/").replace(/\.png$/, ".webp") : daySrc;

  // Crossfade: keep the previous still underneath while the new one fades in (derived state).
  const [layers, setLayers] = useState({ current: src, previous: src });
  if (layers.current !== src) setLayers({ current: src, previous: layers.current });

  const moment = moveId ? MOMENTS_BY_ID[moveId] : null;
  const frame = moment ? getPresetFrame(presetId as Parameters<typeof getPresetFrame>[0], stillSize.width / stillSize.height) : null;
  const compact = view.width < 768;

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-paper" aria-hidden="true" data-shot-still={moveId || presetId}>
      {layers.previous !== layers.current ? (
        <Image key={`prev-${layers.previous}`} src={layers.previous} alt="" fill sizes="100vw" className="object-cover" />
      ) : null}
      <Image key={layers.current} src={layers.current} alt="" fill priority sizes="100vw" className="still-in object-cover" />
      {moment && frame
        ? moment.move.map((node, i) => {
            const at = projectOntoCoverStill([node.x, LABEL_LIFT_Y, node.z], frame, stillSize, view, FIELD_BEARING_DEG);
            if (!at) return null;
            const last = i === moment.move.length - 1;
            return (
              <div key={node.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: at.x, top: at.y }}>
                <div className={`whitespace-nowrap rounded-md border px-2 py-1 shadow-sm ${last ? "border-stetson bg-stetson text-white" : "border-black/15 bg-white text-black"}`}>
                  <span className={`font-broadcast tabular-nums-broadcast text-sm font-bold ${compact ? "" : "mr-1.5"} ${last ? "text-white" : "text-stetson"}`}>{i + 1}</span>
                  {compact ? null : <span className="text-[13px] font-medium">{node.label}</span>}
                </div>
              </div>
            );
          })
        : null}
    </div>
  );
}
