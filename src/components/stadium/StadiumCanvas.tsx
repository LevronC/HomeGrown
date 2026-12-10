"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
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

const BG_COLOR_ARGS: [string] = ["#ece8e0"];
const FOG_ARGS: [string, number, number] = ["#ece8e0", 280, 860];
const HEMI_ARGS: [string, string, number] = ["#ffffff", "#d8d2c7", 0.62];
const SHADOW_MAP_SIZE: [number, number] = [1024, 1024];
const CAMERA_DEFAULTS = {
  position: [-78, 86, 98] as [number, number, number],
  fov: 42,
  near: 0.5,
  far: 1500,
};
const DPR_MOBILE: [number, number] = [1, 1.25];
const DPR_DESKTOP: [number, number] = [1, 1.5];

interface StadiumCanvasProps {
  activeSectionId: string;
  section0Progress: number;
  teamSheetProgress?: number;
  forcedPreset?: CameraPresetId | null;
  showFormation?: boolean;
  showPassingMove?: boolean;
  stillCaptureMode?: boolean;
  toneMapping?: ToneMappingMode;
  debugEnabled?: boolean;
  onTelemetry?: (t: DebugTelemetry) => void;
  onSceneReady?: () => void;
}

const MemoPitchMesh = memo(PitchMesh);
const MemoStandsAndLights = memo(StandsAndLights);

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

let cachedWebGLSupport: boolean | null = null;

function checkWebGLClient(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"));
    cachedWebGLSupport = Boolean(gl);
    if (gl) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

function applyStadiumOpacity(group: THREE.Object3D, opacity: number) {
  group.traverse((obj) => {
    const mat = (obj as THREE.Mesh).material;
    const mats = Array.isArray(mat) ? mat : mat ? [mat] : [];
    for (const m of mats) {
      if (m.userData.baseOpacity === undefined) {
        m.userData.baseOpacity = m.opacity;
        m.userData.baseTransparent = m.transparent;
        m.userData.baseDepthWrite = m.depthWrite;
      }
      const baseOp = m.userData.baseOpacity as number;
      const baseTr = m.userData.baseTransparent as boolean;
      const baseDw = m.userData.baseDepthWrite as boolean;
      const nextTr = baseTr || opacity < 0.999;
      if (m.transparent !== nextTr) {
        m.transparent = nextTr;
        m.needsUpdate = true;
      }
      m.opacity = baseOp * opacity;
      m.depthWrite = opacity >= 0.999 ? baseDw : false;
    }
  });
}

function StadiumFadeSync({
  groupRef,
  opacity,
}: {
  groupRef: React.RefObject<THREE.Group | null>;
  opacity: number;
}) {
  const { gl, scene, camera } = useThree();
  const lastOpacity = useRef<number>(-1);
  const compiled = useRef(false);

  useLayoutEffect(() => {
    const group = groupRef.current ?? scene.getObjectByName("stadium-root");
    if (!group) return;
    applyStadiumOpacity(group, opacity);
    lastOpacity.current = opacity;
    if (!compiled.current) {
      gl.compile(scene, camera);
      compiled.current = true;
    }
  }, [gl, scene, camera, groupRef, opacity]);

  useFrame(() => {
    const group = groupRef.current ?? scene.getObjectByName("stadium-root");
    if (!group) return;
    if (lastOpacity.current !== opacity) {
      applyStadiumOpacity(group, opacity);
      lastOpacity.current = opacity;
    }
  });

  return null;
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
  stillCaptureMode = false,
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
  const stadiumGroupRef = useRef<THREE.Group>(null);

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

  const preserveBuffer =
    Boolean(stillCaptureMode) ||
    process.env.NEXT_PUBLIC_PRESERVE_BUFFER === "1";

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none bg-[#ece8e0]"
      aria-hidden="true"
    >
      <Canvas
        key={toneMapping}
        shadows={!isMobile}
        dpr={isMobile ? DPR_MOBILE : DPR_DESKTOP}
        camera={CAMERA_DEFAULTS}
        gl={{
          alpha: false,
          antialias: true,
          powerPreference: "high-performance",
          preserveDrawingBuffer: preserveBuffer,
          toneMapping:
            toneMapping === "aces"
              ? THREE.ACESFilmicToneMapping
              : THREE.AgXToneMapping,
          toneMappingExposure: toneMapping === "aces" ? 1.0 : 1.04,
        }}
        onCreated={({ gl, scene, camera }) => {
          gl.compile(scene, camera);
          onSceneReady?.();
        }}
      >
        <color attach="background" args={BG_COLOR_ARGS} />
        <fog attach="fog" args={FOG_ARGS} />

        <RendererTuning
          debugEnabled={debugEnabled}
          presetLabel={activePresetId}
          onTelemetry={onTelemetry}
        />

        {/* Calm editorial matte daylight + kickoff WSW sun */}
        <hemisphereLight args={HEMI_ARGS} />
        <directionalLight
          position={KICKOFF_SUN_POSITION}
          intensity={1.32}
          color="#fff5e4"
          castShadow={!isMobile}
          shadow-mapSize={SHADOW_MAP_SIZE}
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
          isMobile={isMobile}
        />

        <GlobeIntro
          opacity={globeState.globeOpacity}
          quaternion={globeState.globeQuaternion}
          sinkY={globeState.globeSinkY}
        />

        <group ref={stadiumGroupRef} name="stadium-root">
          <MemoPitchMesh lowDetail={isMobile} />
          <MemoStandsAndLights lowDetail={isMobile} />
          <InSceneFormation
            visible={showFormation}
            showLabels={showFormation}
            revealProgress={teamSheetProgress}
            compactLabels={isMobile}
          />
          <InScenePassingMove visible={showPassingMove} showLabels={showPassingMove} />
        </group>
        <StadiumFadeSync groupRef={stadiumGroupRef} opacity={globeState.stadiumOpacity} />
      </Canvas>
    </div>
  );
}
