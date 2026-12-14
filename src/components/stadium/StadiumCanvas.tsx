"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import type { DebugTelemetry } from "@/components/chrome/DebugOverlay";
import { FormationLabels, InSceneFormation } from "@/components/overlays/InSceneFormation";
import { Telestration, TelestrationLabels } from "@/components/overlays/Telestration";
import { LabelBus, LabelBusContext, LabelProjector } from "@/components/overlays/sceneLabels";
import { MATCH_SECTIONS, type CameraPresetId } from "@/lib/sections/registry";
import { useScrollSelector } from "@/lib/scroll/useScrollSelector";
import { resolveCameraShot } from "@/lib/stadium/cameraShots";
import { markingsReveal } from "./PitchMesh";
import { currentGlobeProgress, useGlobeState } from "./useGlobeState";
import { CameraRig } from "./CameraRig";
import { AerialGround } from "./AerialGround";
import { FIELD_BEARING_DEG } from "@/lib/descent/path";
import { PitchMesh } from "./PitchMesh";
import { StandsAndLights } from "./StandsAndLights";
import { Floodlights, MatchLighting } from "./MatchLighting";
import { Outfield } from "./Outfield";
import { Number27 } from "./Number27";
import {Terraces} from "./Terraces";
import { StandCrowd } from "./StandCrowd";
import { Supporters } from "./Supporters";
import { StillFallback } from "./StillFallback";

export type ToneMappingMode = "aces" | "agx";

const BG_COLOR_ARGS: [string] = ["#ece8e0"];
const FOG_ARGS: [string, number, number] = ["#ece8e0", 280, 860];
const CAMERA_DEFAULTS = {
  position: [-78, 86, 98] as [number, number, number],
  fov: 42,
  near: 0.5,
  far: 1500,
};
const DPR_MOBILE: [number, number] = [1, 1.25];
const DPR_DESKTOP: [number, number] = [1, 1.5];

export type FormationMode = "auto" | "on" | "off";

interface StadiumCanvasProps {
  forcedPreset?: CameraPresetId | null;
  /** `auto`: shown and revealed by team-sheet scroll; `on`: fully shown; `off`: hidden. */
  formation?: FormationMode;
  /** Section 3 move fully drawn (forced previews and still capture); otherwise moves follow the scroll. */
  forcedMove?: string | null;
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

type StageNames = "ground" | "pitch-surface" | "pitch-markings" | "goals" | "stands" | "stand-roof" | "floodlights";

/** Sets a stage's scale; a zero stage is hidden so it never renders degenerate geometry. */
function setStage(obj: THREE.Object3D | undefined, value: number, axes: "y" | "xz") {
  if (!obj) return;
  obj.visible = value > 1e-4;
  const v = Math.max(1e-4, value);
  if (axes === "y") obj.scale.set(1, v, 1);
  else obj.scale.set(v, 1, v);
}

/**
 * Applies the Section 0 handover (lib/stadium/handover.ts) to the stadium:
 * the ground appears once the globe is hidden, then the model assembles.
 * Nothing changes opacity.
 */
function HandoverSync({
  groupRef,
  forcedPreset,
}: {
  groupRef: React.RefObject<THREE.Group | null>;
  forcedPreset: CameraPresetId | null;
}) {
  const { gl, scene, camera } = useThree();
  const stages = useRef<Partial<Record<StageNames, THREE.Object3D>>>({});
  const lastT = useRef(-1);
  const compiled = useRef(false);
  const globeState = useGlobeState(forcedPreset);

  useFrame(() => {
    const root = groupRef.current;
    if (!root) return;
    if (!compiled.current) {
      // Compile every stage while visible so the first assembly frame never stalls.
      gl.compile(scene, camera);
      compiled.current = true;
    }
    const t = currentGlobeProgress(forcedPreset);
    if (t === lastT.current) return;
    lastT.current = t;

    const s = stages.current;
    for (const name of ["ground", "pitch-surface", "pitch-markings", "goals", "stands", "stand-roof", "floodlights"] as const) {
      s[name] ??= root.getObjectByName(name);
    }
    const h = globeState().handover;
    root.visible = h.groundVisible;
    setStage(s["pitch-surface"], h.pitchSurface, "xz");
    markingsReveal.value = h.lineRadiusM;
    if (s["pitch-markings"]) s["pitch-markings"].visible = h.lineRadiusM > 0;
    setStage(s.goals, h.goals, "y");
    setStage(s.stands, h.stands, "y");
    setStage(s["stand-roof"], h.roof, "y");
    setStage(s.floodlights, h.floodlights, "y");
  });

  return null;
}

function isEffectivelyVisible(obj: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = obj; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/**
 * Test probe for `npm run check:transitions` (PRESERVE_BUFFER builds only):
 * reports whether globe and stadium geometry are on screen in this frame and
 * any visible globe or stadium material that is not opaque.
 */
function HandoverProbe() {
  const { scene } = useThree();
  useFrame(() => {
    const globe = scene.getObjectByName("stylised-globe");
    const stadium = scene.getObjectByName("stadium-root");
    const translucent: string[] = [];
    let globeVisible = false;
    let stadiumVisible = false;
    const visit = (root: THREE.Object3D | undefined, onMesh: () => void) => {
      root?.traverse((obj) => {
        const mat = (obj as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!mat || !isEffectivelyVisible(obj)) return;
        if (obj.userData.shadowCatcher) return;
        onMesh();
        for (const m of Array.isArray(mat) ? mat : [mat]) {
          if (m.transparent || m.opacity < 1) translucent.push(`${obj.name || obj.type}:${m.type}`);
        }
      });
    };
    visit(globe, () => (globeVisible = true));
    visit(stadium, () => (stadiumVisible = true));
    globeVisible = Boolean(document.querySelector('[data-map="descent"]'));
    if (globeVisible) stadiumVisible = false; // The opaque map covers the entire stadium canvas.
    (window as unknown as { __handoverProbe?: unknown }).__handoverProbe = {
      globeVisible,
      stadiumVisible,
      translucent,
    };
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
  forcedPreset = null,
  formation = "auto",
  forcedMove = null,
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
  // One label layer for the scene: plain DOM in this tree, positioned by LabelProjector inside the Canvas.
  const [labelBus] = useState(() => new LabelBus());

  // Coarse preset for the still fallback (re-renders only when the preset changes).
  const scrollPresetId = useScrollSelector<CameraPresetId>(
    (st) => resolveCameraShot(MATCH_SECTIONS, st.globe, st.enter, 16 / 10).presetId,
    "globe-elgon"
  );
  const [rigPresetId, setRigPresetId] = useState<CameraPresetId | null>(null);
  const activePresetId: CameraPresetId = forcedPreset ?? rigPresetId ?? scrollPresetId;

  if (!webglAvailable || (reducedMotion && !forcedPreset)) {
    return <StillFallback presetId={forcedPreset ?? scrollPresetId} />;
  }

  // Preset previews and stills: the dusk preset is lit for dusk, every other preset for the match.
  const forcedDusk = forcedPreset ? (forcedPreset === "dusk" ? 1 : 0) : null;

  const preserveBuffer =
    Boolean(stillCaptureMode) ||
    process.env.NEXT_PUBLIC_PRESERVE_BUFFER === "1";

  return (
    <LabelBusContext.Provider value={labelBus}>
    <div
      className="fixed inset-0 z-0 pointer-events-none bg-paper"
      aria-hidden="true"
    >
      <Canvas
        key={toneMapping}
        // "percentage" is PCFShadowMap. `true` asks for PCFSoftShadowMap, which three r187 has removed and swaps
        // for PCFShadowMap with a warning before the first shadow pass, so this renders the same.
        shadows={isMobile ? false : "percentage"}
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
          if (forcedPreset) onSceneReady?.();
        }}
      >
        <color attach="background" args={BG_COLOR_ARGS} />
        <fog attach="fog" args={FOG_ARGS} />

        <RendererTuning
          debugEnabled={debugEnabled}
          presetLabel={activePresetId}
          onTelemetry={onTelemetry}
        />

        {/* Calm editorial matte daylight + kickoff WSW sun, turning to dusk at full time */}
        <MatchLighting forcedDusk={forcedDusk} castShadow={!isMobile} />

        <CameraRig
          forcedPreset={forcedPreset}
          onPresetChange={debugEnabled ? setRigPresetId : undefined}
        />

        {!forcedPreset && <AerialGround onReady={onSceneReady} />}

        <group ref={stadiumGroupRef} name="stadium-root" rotation={[0, (-FIELD_BEARING_DEG * Math.PI) / 180, 0]}>
          <MemoPitchMesh lowDetail={isMobile} richTurf/>
          <MemoStandsAndLights lowDetail={isMobile} />
          <InSceneFormation mode={formation} />
          <Telestration forced={forcedPreset ? forcedMove ?? "" : null} />
          {!forcedPreset && <><Number27 /><Outfield /></>}
          <Terraces story={!forcedPreset}/><StandCrowd ends compact={isMobile} preview={Boolean(forcedPreset)} />
          <Supporters lowDetail={isMobile} forcedOn={forcedPreset === "home-end" || forcedPreset === "dusk"} />
          <Floodlights forcedDusk={forcedDusk} />
        </group>
        <HandoverSync groupRef={stadiumGroupRef} forcedPreset={forcedPreset} />
        {preserveBuffer && <HandoverProbe />}
        <LabelProjector />
      </Canvas>
      {/* Still capture bakes geometry only: text stays DOM (the still route places its own labels). */}
      {!stillCaptureMode && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" data-scene-labels>
          <FormationLabels mode={formation} compactLabels={isMobile} />
          <TelestrationLabels compact={isMobile} />
        </div>
      )}
    </div>
    </LabelBusContext.Provider>
  );
}
