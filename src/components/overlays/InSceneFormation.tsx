"use client";

import { Html } from "@react-three/drei";
import { STARTING_XI } from "@/lib/pitch/formation";

interface InSceneFormationProps {
  visible?: boolean;
  showLabels?: boolean;
}

export function InSceneFormation({
  visible = true,
  showLabels = true,
}: InSceneFormationProps) {
  if (!visible) return null;

  return (
    <group name="in-scene-formation" position={[0, 0.08, 0]}>
      {STARTING_XI.map((slot) => {
        const isGk = slot.line === "gk";
        const isLevi = Boolean(slot.isLevi);
        const fill = isLevi ? "#3b8729" : isGk ? "#1d2733" : "#095540";
        const radius = isLevi ? 1.55 : 1.2;

        return (
          <group key={slot.id} position={[slot.x, 0, slot.z]}>
            {/* Outer white ring */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry args={[radius, radius + 0.22, 28]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            {/* Inner player disc */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
              <circleGeometry args={[radius, 28]} />
              <meshBasicMaterial color={fill} />
            </mesh>

            {showLabels && (
              <Html
                position={[0, 0.6, 0]}
                center
                distanceFactor={68}
                zIndexRange={[10, 0]}
              >
                <div className="pointer-events-none select-none whitespace-nowrap rounded-lg border border-black/15 bg-white/95 px-2 py-1 text-center shadow-sm">
                  <div className="flex items-center justify-center gap-1.5">
                    <span
                      className={`font-broadcast tabular-nums-broadcast inline-flex h-4 min-w-4 items-center justify-center rounded px-1 text-[11px] font-bold leading-none ${
                        isLevi
                          ? "bg-hatter text-black"
                          : isGk
                          ? "bg-black text-white"
                          : "bg-stetson text-white"
                      }`}
                    >
                      {slot.shirtNumber}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-black">
                      {slot.id}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] font-medium leading-tight text-muted">
                    {slot.skillsLabel}
                  </p>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
