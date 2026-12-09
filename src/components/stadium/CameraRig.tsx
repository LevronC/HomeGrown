"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { sampleGlobeToStadiumTransition } from "@/lib/globe/geo";
import type { CameraPresetId } from "@/lib/sections/registry";
import { CAMERA_PRESETS } from "@/lib/stadium/presets";

interface CameraRigProps {
  activeSectionId: string;
  section0Progress: number;
  forcedPreset?: CameraPresetId | null;
  isMobile?: boolean;
}

export function CameraRig({
  activeSectionId,
  section0Progress,
  forcedPreset,
  isMobile = false,
}: CameraRigProps) {
  const currentPos = useRef(new THREE.Vector3());
  const currentTarget = useRef(new THREE.Vector3());
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const initialized = useRef(false);

  useEffect(() => {
    initialized.current = false;
  }, [forcedPreset]);

  useFrame((state, delta) => {
    const persp = state.camera as THREE.PerspectiveCamera;
    persp.up.set(0, 1, 0); // Strictly level horizon (zero camera roll)
    let targetFov = 42;

    if (forcedPreset) {
      if (forcedPreset === "globe-elgon") {
        const aerial = CAMERA_PRESETS.aerial;
        const transition = sampleGlobeToStadiumTransition(
          0,
          aerial.position,
          aerial.target
        );
        desiredPos.current.copy(transition.cameraPosition);
        desiredTarget.current.copy(transition.cameraTarget);
        targetFov = 42;
      } else {
        const preset = CAMERA_PRESETS[forcedPreset];
        desiredPos.current.set(...preset.position);
        desiredTarget.current.set(...preset.target);
        targetFov = preset.fov;
      }
      currentPos.current.copy(desiredPos.current);
      currentTarget.current.copy(desiredTarget.current);
      persp.position.copy(currentPos.current);
      persp.lookAt(currentTarget.current);
      if (Math.abs(persp.fov - targetFov) > 0.05) {
        persp.fov = targetFov;
        persp.updateProjectionMatrix();
      }
      return;
    }

    if (activeSectionId === "pre-match") {
      const aerial = CAMERA_PRESETS.aerial;
      const transition = sampleGlobeToStadiumTransition(
        section0Progress,
        aerial.position,
        aerial.target
      );
      desiredPos.current.copy(transition.cameraPosition);
      desiredTarget.current.copy(transition.cameraTarget);
      targetFov = aerial.fov;
    } else if (activeSectionId === "team-news") {
      const aerial = CAMERA_PRESETS.aerial;
      desiredPos.current.set(...aerial.position);
      desiredTarget.current.set(...aerial.target);
      targetFov = aerial.fov;
    } else if (activeSectionId === "team-sheet") {
      if (isMobile) {
        // Portrait frame behind own goal (south) so all 4 lines fit bottom-to-top
        desiredPos.current.set(0, 48, 86);
        desiredTarget.current.set(0, 0, -2);
        targetFov = 52;
      } else {
        const preset = CAMERA_PRESETS["high-tactical"];
        desiredPos.current.set(...preset.position);
        desiredTarget.current.set(...preset.target);
        targetFov = preset.fov;
      }
    } else {
      const fallback = CAMERA_PRESETS.main;
      desiredPos.current.set(...fallback.position);
      desiredTarget.current.set(...fallback.target);
      targetFov = fallback.fov;
    }

    if (!initialized.current) {
      currentPos.current.copy(desiredPos.current);
      currentTarget.current.copy(desiredTarget.current);
      initialized.current = true;
    } else if (activeSectionId === "pre-match") {
      // Section 0 camera is driven directly by the smootherstep spline for zero speed bumps
      const alpha = 1 - Math.exp(-12 * Math.min(delta, 0.05));
      currentPos.current.lerp(desiredPos.current, alpha);
      currentTarget.current.lerp(desiredTarget.current, alpha);
      persp.fov = THREE.MathUtils.lerp(persp.fov, targetFov, alpha);
      persp.updateProjectionMatrix();
    } else {
      const alpha = 1 - Math.exp(-6 * Math.min(delta, 0.05));
      currentPos.current.lerp(desiredPos.current, alpha);
      currentTarget.current.lerp(desiredTarget.current, alpha);
      persp.fov = THREE.MathUtils.lerp(persp.fov, targetFov, alpha);
      persp.updateProjectionMatrix();
    }

    persp.position.copy(currentPos.current);
    persp.lookAt(currentTarget.current);
  });

  return null;
}
