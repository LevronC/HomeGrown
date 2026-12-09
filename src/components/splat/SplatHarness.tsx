"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface SplatSceneProps {
  url: string;
  scrollAngleRad: number;
  onLoaded?: () => void;
  onError?: (err: string) => void;
  onFpsSample?: (fps: number) => void;
}

function SplatContent({
  url,
  scrollAngleRad,
  onLoaded,
  onError,
  onFpsSample,
}: SplatSceneProps) {
  const { gl, scene } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const frameTimes = useRef<number[]>([]);
  const lastReport = useRef(0);

  const onLoadedRef = useRef(onLoaded);
  const onErrorRef = useRef(onError);
  const onFpsRef = useRef(onFpsSample);

  useEffect(() => {
    onLoadedRef.current = onLoaded;
    onErrorRef.current = onError;
    onFpsRef.current = onFpsSample;
  });

  useEffect(() => {
    let cancelled = false;
    const spark = new SparkRenderer({ renderer: gl });
    scene.add(spark);

    const mesh = new SplatMesh({ url });
    mesh.quaternion.set(1, 0, 0, 0);
    mesh.position.set(0, 0, 0);

    const targetGroup = groupRef.current;
    targetGroup?.add(mesh);

    mesh.initialized
      .then(() => {
        if (!cancelled) onLoadedRef.current?.();
      })
      .catch((err) => {
        if (!cancelled) {
          onErrorRef.current?.(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
      targetGroup?.remove(mesh);
      mesh.dispose();
      scene.remove(spark);
    };
  }, [gl, scene, url]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        scrollAngleRad,
        0.12
      );
    }

    if (delta > 0 && onFpsRef.current) {
      frameTimes.current.push(1 / delta);
      if (frameTimes.current.length > 45) frameTimes.current.shift();
      const now = state.clock.elapsedTime;
      if (now - lastReport.current > 0.4) {
        lastReport.current = now;
        const avg =
          frameTimes.current.reduce((a, b) => a + b, 0) /
          frameTimes.current.length;
        onFpsRef.current(Math.round(avg));
      }
    }
  });

  return (
    <>
      <group ref={groupRef} />
      <OrbitControls
        enablePan={false}
        minDistance={1.5}
        maxDistance={5.0}
        minPolarAngle={Math.PI * 0.34}
        maxPolarAngle={Math.PI * 0.58}
        minAzimuthAngle={-Math.PI / 6}
        maxAzimuthAngle={Math.PI / 6}
      />
    </>
  );
}

export function SplatHarness({ url = "/lab/butterfly.spz" }: { url?: string }) {
  const [loaded, setLoaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fps, setFps] = useState<number | null>(null);
  const [scrollAngleDeg, setScrollAngleDeg] = useState(-15);

  const handleLoaded = useCallback(() => setLoaded(true), []);
  const handleError = useCallback((err: string) => setErrorMsg(err), []);
  const handleFps = useCallback((val: number) => setFps(val), []);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      setScrollAngleDeg(-15 + p * 30);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="relative min-h-[220vh] bg-surface">
      <div className="sticky top-0 flex h-screen flex-col justify-between p-4 sm:p-8">
        <div className="z-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white px-5 py-4 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson">
              Dev Splat Harness · @sparkjsdev/spark
            </p>
            <h1 className="mt-1 text-xl font-medium text-black sm:text-2xl">
              Gaussian Splat Viewer ({url})
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="rounded-full bg-surface px-3 py-1 font-medium text-black">
              Angle:{" "}
              <span className="font-broadcast tabular-nums-broadcast font-semibold">
                {scrollAngleDeg.toFixed(1)}°
              </span>
            </span>
            <span
              data-testid="splat-fps"
              className="rounded-full bg-stetson px-3 py-1 font-medium text-white"
            >
              {errorMsg ? `Error: ${errorMsg}` : loaded ? `${fps ?? "--"} fps` : "Loading…"}
            </span>
          </div>
        </div>

        <div className="relative my-4 h-[65vh] min-h-[420px] w-full flex-1 overflow-hidden rounded-2xl border border-black/10 bg-white">
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0.2, 2.2], fov: 42, near: 0.1, far: 100 }}
            gl={{ antialias: false, powerPreference: "high-performance" }}
          >
            <color attach="background" args={["#f5f1ec"]} />
            <SplatContent
              url={url}
              scrollAngleRad={(scrollAngleDeg * Math.PI) / 180}
              onLoaded={handleLoaded}
              onError={handleError}
              onFpsSample={handleFps}
            />
          </Canvas>
        </div>

        <p className="z-10 text-xs text-muted">
          Scroll to drive the 30° orbit (-15° to +15°) or drag within constrained bounds.
        </p>
      </div>
    </div>
  );
}
