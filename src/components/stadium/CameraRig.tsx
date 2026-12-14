"use client";

import {warmup} from "./warmup";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { CameraPresetId } from "@/lib/sections/registry";
import { getScrollState } from "@/lib/scroll/scrollStore";
import { resolveForcedShot } from "@/lib/stadium/cameraShots";
import { CUT_SHOT_IDS, resolveLiveShot, walkToHomeEnd } from "@/lib/stadium/liveShot";
import { applyDrift, DRIFT_EASE_RATE } from "@/lib/stadium/drift";

interface CameraRigProps {
  forcedPreset?: CameraPresetId | null;
  onPresetChange?: (id: CameraPresetId) => void;
}

/** A resolved pose that jumps further than this in one frame is a cut: no smoothing. */
const CUT_DISTANCE_M = 20;

/**
 * Shared camera rig for every section. The pose is a pure function of scroll
 * state (see `resolveCameraShot`); the rig only adds a short critically damped
 * follow so wheel and touch input never step visibly. It reads the scroll store
 * inside `useFrame`, so scrolling does not re-render React.
 */
export function CameraRig({ forcedPreset = null, onPresetChange }: CameraRigProps) {
  const current = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; fov: number } | null>(null);
  const lastResolvedPos = useRef(new THREE.Vector3());
  const lastPreset = useRef<CameraPresetId | null>(null);
  const lastShotId = useRef<string | null>(null);
  const up = useRef(new THREE.Vector3(0, 1, 0));
  const offset = useRef(new THREE.Vector3());
  const drift = useRef({ t: 0, w: 0 });
  const drawn = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    const persp = state.camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const scroll = getScrollState();

    const shot = forcedPreset
      ? resolveForcedShot(forcedPreset, aspect)
      : resolveLiveShot(aspect);

    const tracking = !forcedPreset && shot.shotId === "second-half" && aspect >= 1.35;
    if (tracking) {
      const x = walkToHomeEnd(scroll);
      shot.position.set(x + 5.2, 1.85, x * .0455);
      shot.target.set(x, .98, x * .0455);
      shot.fov = 39;
    }
    // A low reverse view looks over the midfielder's shoulder toward the west stand.
    if (!forcedPreset && ["team-news", "home-end", "full-time"].includes(shot.shotId)) {
      const home = shot.shotId === "home-end";
      const run=warmup();
      const x = shot.shotId === "team-news" ? -run.distance : -23;
      const distance = aspect < 1 ? 4.3 : home ? 4.8 : 3.75;
      const offsetZ = (shot.shotId==="team-news"?run.z:0)+(aspect < 1 ? 0 : (home ? -1 : 1) * distance * Math.min(.29, aspect * .16));
      shot.position.set(x + distance, 1.24, offsetZ + x * .0455);
      shot.target.set(x, aspect < 1 ? .57 : 1.08, offsetZ + x * .0455);
      shot.fov = 42;
    }

    if (shot.presetId !== lastPreset.current) {
      lastPreset.current = shot.presetId;
      onPresetChange?.(shot.presetId);
    }

    // Live cuts and replay wipes switch in one frame; scrub sections ease.
    const shotCut =
      lastShotId.current !== shot.shotId &&
      (tracking || lastShotId.current === "second-half" || CUT_SHOT_IDS.has(shot.shotId) || (lastShotId.current !== null && CUT_SHOT_IDS.has(lastShotId.current)));
    if (lastShotId.current !== shot.shotId) {
      // Read by `npm run check:transitions` (section 3 camera grammar); written only on change.
      (window as unknown as { __liveShot?: unknown }).__liveShot = { shotId: shot.shotId, presetId: shot.presetId, replay: shot.replay, moveId: shot.moveId };
    }
    lastShotId.current = shot.shotId;
    const isCut =
      !current.current ||
      shotCut ||
      (shot.shotId === "team-news" && current.current.pos.y > 10) ||
      Boolean(forcedPreset) ||
      scroll.globe < 1 ||
      lastResolvedPos.current.distanceTo(shot.position) > CUT_DISTANCE_M;
    lastResolvedPos.current.copy(shot.position);

    if (isCut || !current.current) {
      current.current = {
        pos: shot.position.clone(),
        target: shot.target.clone(),
        fov: shot.fov,
      };
    } else {
      const alpha = 1 - Math.exp(-14 * Math.min(delta, 0.05));
      current.current.pos.lerp(shot.position, alpha);
      current.current.target.lerp(shot.target, alpha);
      current.current.fov = THREE.MathUtils.lerp(current.current.fov, shot.fov, alpha);
    }

    // Nadir frames stay north-up (same as the map). The up vector eases to world-up
    // once the camera leaves the overhead, so the horizon levels without a roll snap.
    offset.current.copy(shot.position).sub(shot.target);
    const horiz = Math.hypot(offset.current.x, offset.current.z);
    const elev = Math.atan2(offset.current.y, Math.max(horiz, 1e-4));
    const nadir = forcedPreset ? 0 : THREE.MathUtils.smoothstep(elev, 0.95, 1.35);
    up.current.set(0, 1 - nadir, -nadir);
    if (up.current.lengthSq() < 1e-8) up.current.set(0, 1, 0);
    else up.current.normalize();
    if (Math.abs(up.current.dot(offset.current)) / Math.max(offset.current.length(), 1e-4) > 0.98) up.current.set(0, 1, 0);
    persp.up.copy(up.current);
    // Half-time drift (see drift.ts): eases in with the preset, eases out when it leaves.
    const d = drift.current;
    const wantDrift = !forcedPreset && shot.presetId === "half-time" ? 1 : 0;
    d.w += (wantDrift - d.w) * (1 - Math.exp(-DRIFT_EASE_RATE * Math.min(delta, 0.1)));
    if (d.w < 1e-3 && wantDrift === 0) d.w = 0;
    if (d.w > 0) d.t += Math.min(delta, 0.1);
    else d.t = 0;
    drawn.current.copy(current.current.pos);
    applyDrift(drawn.current, current.current.target, d.t, d.w);
    (window as unknown as { __drift?: unknown }).__drift = { t: d.t, w: d.w };
    persp.position.copy(drawn.current);
    persp.lookAt(current.current.target);
    if (Math.abs(persp.fov - current.current.fov) > 0.01) {
      persp.fov = current.current.fov;
      persp.updateProjectionMatrix();
    }
  });

  return null;
}
