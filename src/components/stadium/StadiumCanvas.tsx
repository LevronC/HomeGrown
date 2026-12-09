"use client";

import { Canvas } from "@react-three/fiber";
import { useSyncExternalStore } from "react";
import { InSceneFormation } from "@/components/overlays/InSceneFormation";
import { InScenePassingMove } from "@/components/overlays/InScenePassingMove";
import type { CameraPresetId } from "@/lib/sections/registry";
import { KICKOFF_SUN_POSITION } from "@/lib/stadium/presets";
import { CameraRig } from "./CameraRig";
import { GlobeIntro } from "./GlobeIntro";
import { PitchMesh } from "./PitchMesh";
import { StandsAndLights } from "./StandsAndLights";
import { StillFallback } from "./StillFallback";

interface StadiumCanvasProps {
  activeSectionId: string;
  section0Progress: number;
  forcedPreset?: CameraPresetId | null;
  showFormation?: boolean;
  showPassingMove?: boolean;
  onSceneReady?: () => void;
}

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

function subscribeNoop() {
  return () => {};
}

function checkWebGLClient(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function StadiumCanvas({
  activeSectionId,
  section0Progress,
  forcedPreset = null,
  showFormation = false,
  showPassingMove = false,
  onSceneReady,
}: StadiumCanvasProps) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isMobile = useMediaQuery("(max-width: 767px)");
  const webglAvailable = useSyncExternalStore(
    subscribeNoop,
    checkWebGLClient,
    () => true
  );

  const fallbackPreset: CameraPresetId =
    forcedPreset ??
    (activeSectionId === "team-sheet"
      ? "main"
      : activeSectionId === "pre-match" && section0Progress < 0.35
      ? "globe-elgon"
      : "aerial");

  if (!webglAvailable || (reducedMotion && !forcedPreset)) {
    return <StillFallback presetId={fallbackPreset} />;
  }

  // Globe fades out smoothly as camera settles into the aerial stadium view
  const globeOpacity =
    forcedPreset === "globe-elgon"
      ? 1
      : forcedPreset
      ? 0
      : activeSectionId !== "pre-match"
      ? 0
      : section0Progress < 0.65
      ? 1
      : Math.max(0, 1 - (section0Progress - 0.65) / 0.25);

  const stadiumOpacity = forcedPreset === "globe-elgon" ? 0 : 1;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        shadows={!isMobile}
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        camera={{ position: [-78, 86, 98], fov: 42, near: 0.5, far: 1500 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={() => onSceneReady?.()}
      >
        <color attach="background" args={["#ece8e0"]} />
        <fog attach="fog" args={["#ece8e0", 260, 820]} />

        {/* Soft editorial matte daylight + kickoff WSW sun */}
        <hemisphereLight args={["#ffffff", "#d8d2c7", 0.65]} />
        <directionalLight
          position={KICKOFF_SUN_POSITION}
          intensity={1.35}
          color="#fff6e6"
          castShadow={!isMobile}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={10}
          shadow-camera-far={300}
          shadow-camera-left={-90}
          shadow-camera-right={90}
          shadow-camera-top={90}
          shadow-camera-bottom={-90}
          shadow-bias={-0.0005}
        />

        <CameraRig
          activeSectionId={activeSectionId}
          section0Progress={section0Progress}
          forcedPreset={forcedPreset}
        />

        <GlobeIntro opacity={globeOpacity} />

        {stadiumOpacity > 0 && (
          <group name="stadium-root">
            <PitchMesh lowDetail={isMobile} />
            <StandsAndLights lowDetail={isMobile} />
            <InSceneFormation visible={showFormation} showLabels={showFormation} />
            <InScenePassingMove visible={showPassingMove} showLabels={showPassingMove} />
          </group>
        )}
      </Canvas>
    </div>
  );
}
