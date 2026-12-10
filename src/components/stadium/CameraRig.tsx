"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { MATCH_SECTIONS, type CameraPresetId } from "@/lib/sections/registry";
import { getScrollState } from "@/lib/scroll/scrollStore";
import { resolveCameraShot, resolveForcedShot } from "@/lib/stadium/cameraShots";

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

  useFrame((state, delta) => {
    const persp = state.camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const scroll = getScrollState();

    const shot = forcedPreset
      ? resolveForcedShot(forcedPreset, aspect)
      : resolveCameraShot(MATCH_SECTIONS, scroll.globe, scroll.enter, aspect);

    if (shot.presetId !== lastPreset.current) {
      lastPreset.current = shot.presetId;
      onPresetChange?.(shot.presetId);
    }

    const isCut =
      !current.current ||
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

    if (!forcedPreset && scroll.globe <= 0.93) persp.up.set(0, 0, -1);
    else persp.up.set(0, 1, 0); // north-up overhead, then level broadcast horizon
    persp.position.copy(current.current.pos);
    persp.lookAt(current.current.target);
    if (Math.abs(persp.fov - current.current.fov) > 0.01) {
      persp.fov = current.current.fov;
      persp.updateProjectionMatrix();
    }
  });

  return null;
}
