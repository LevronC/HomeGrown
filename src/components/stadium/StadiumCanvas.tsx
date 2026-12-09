"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import type { DebugTelemetry } from "@/components/chrome/DebugOverlay";
import { InSceneFormation } from "@/components/overlays/InSceneFormation";
import { InScenePassingMove } from "@/components/overlays/InScenePassingMove";
import { sampleGlobeToStadiumTransition } from "@/lib/globe/geo";
import type { CameraPresetId } from "@/lib/sections/registry";
import { CAMERA_PRESETS, KICKOFF_SUN_POSITION } from "@/lib/stadium/presets";
import { CameraRig } from "./CameraRig";
import { GlobeIntro } from "./GlobeIntro";
import { PitchMesh } from "./PitchMesh";
import { StandsAndLights } from "./StandsAndLights";
import { StillFallback } from "./StillFallback";

export type ToneMappingMode = "aces" | "agx";

interface StadiumCanvasProps {
  activeSectionId: string;
  section0Progress: number;
  teamSheetProgress?: number;
  forcedPreset?: CameraPresetId | null;
  showFormation?: boolean;
  showPassingMove?: boolean;
  toneMapping?: ToneMappingMode;
  debugEnabled?: boolean;
  onTelemetry?: (t: DebugTelemetry) => void;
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

function RendererTuning({
  debugEnabled,
  presetLabel,
  onTelemetry,
}: {
  debugEnabled: boolean;
  presetLabel: string;
  onTelemetry?: (t: DebugTelemetry) => void;
}) {
  const { gl, scene } = useThree();
  const frameTimes = useRef<number[]>([]);
  const lastEmit = useRef(0);
  const onTelemetryRef = useRef(onTelemetry);

  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  });

  useFrame((state, delta) => {
    if (!debugEnabled || !onTelemetryRef.current || delta <= 0) return;
    frameTimes.current.push(delta * 1000);
    if (frameTimes.current.length > 45) frameTimes.current.shift();

    const now = state.clock.elapsedTime;
    if (now - lastEmit.current < 0.35) return;
    lastEmit.current = now;

    const avgMs =
      frameTimes.current.reduce((a, b) => a + b, 0) / frameTimes.current.length;

    let bytes = 0;
    const seenTex = new Set<string>();
    scene.traverse((obj) => {
      const mat = (obj as THREE.Mesh).material;
      const mats = Array.isArray(mat) ? mat : mat ? [mat] : [];
      for (const m of mats) {
        const map = (m as THREE.MeshStandardMaterial).map;
        if (map && !seenTex.has(map.uuid)) {
          seenTex.add(map.uuid);
          const img = map.image as { width?: number; height?: number } | undefined;
          if (img?.width && img?.height) {
            bytes += img.width * img.height * 4;
          }
        }
      }
    });

    onTelemetryRef.current({
      fps: Math.round(1000 / Math.max(0.1, avgMs)),
      frameTimeMs: avgMs,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      textures: gl.info.memory.textures,
      estimatedTextureMb: bytes / (1024 * 1024),
      preset: presetLabel,
    });
  });

  return null;
}

export function StadiumCanvas({
  activeSectionId,
  section0Progress,
  teamSheetProgress = 1,
  forcedPreset = null,
  showFormation = false,
  showPassingMove = false,
  toneMapping = "agx",
  debugEnabled = false,
  onTelemetry,
  onSceneReady,
}: StadiumCanvasProps) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const isMobile = useMediaQuery("(max-width: 767px)");
  const webglAvailable = useSyncExternalStore(
    subscribeNoop,
    checkWebGLClient,
    () => true
  );

  const activePresetId: CameraPresetId =
    forcedPreset ??
    (activeSectionId === "team-sheet"
      ? "high-tactical"
      : activeSectionId === "pre-match" && section0Progress < 0.5
      ? "globe-elgon"
      : "aerial");

  if (!webglAvailable || (reducedMotion && !forcedPreset)) {
    return <StillFallback presetId={activePresetId} />;
  }

  const aerial = CAMERA_PRESETS.aerial;
  const globeState = sampleGlobeToStadiumTransition(
    forcedPreset === "globe-elgon"
      ? 0
      : forcedPreset || activeSectionId !== "pre-match"
      ? 1
      : section0Progress,
    aerial.position,
    aerial.target
  );

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        key={toneMapping}
        shadows={isMobile ? false : "soft"}
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        camera={{ position: [-78, 86, 98], fov: 42, near: 0.5, far: 1500 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
          toneMapping:
            toneMapping === "aces"
              ? THREE.ACESFilmicToneMapping
              : THREE.AgXToneMapping,
          toneMappingExposure: toneMapping === "aces" ? 1.0 : 1.04,
        }}
        onCreated={() => onSceneReady?.()}
      >
        <color attach="background" args={["#ece8e0"]} />
        <fog attach="fog" args={["#ece8e0", 280, 860]} />

        <RendererTuning
          debugEnabled={debugEnabled}
          presetLabel={activePresetId}
          onTelemetry={onTelemetry}
        />

        {/* Calm editorial matte daylight + kickoff WSW sun */}
        <hemisphereLight args={["#ffffff", "#d8d2c7", 0.62]} />
        <directionalLight
          position={KICKOFF_SUN_POSITION}
          intensity={1.32}
          color="#fff5e4"
          castShadow={!isMobile}
          shadow-mapSize={[1024, 1024]}
          shadow-radius={3}
          shadow-camera-near={10}
          shadow-camera-far={300}
          shadow-camera-left={-90}
          shadow-camera-right={90}
          shadow-camera-top={90}
          shadow-camera-bottom={-90}
          shadow-bias={-0.0004}
        />

        <CameraRig
          activeSectionId={activeSectionId}
          section0Progress={section0Progress}
          forcedPreset={forcedPreset}
        />

        <GlobeIntro
          opacity={globeState.globeOpacity}
          quaternion={globeState.globeQuaternion}
          sinkY={globeState.globeSinkY}
        />

        <group name="stadium-root" visible={globeState.stadiumVisible}>
          <PitchMesh lowDetail={isMobile} />
          <StandsAndLights lowDetail={isMobile} />
          <InSceneFormation
            visible={showFormation}
            showLabels={showFormation}
            revealProgress={teamSheetProgress}
            compactLabels={isMobile}
          />
          <InScenePassingMove visible={showPassingMove} showLabels={showPassingMove} />
        </group>
      </Canvas>
    </div>
  );
}
