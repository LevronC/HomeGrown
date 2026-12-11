"use client";

import { LabelAnchor, SceneLabel } from "@/components/overlays/sceneLabels";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export interface PassingMoveNode {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  z: number;
}

export const GRIPPER_PASSING_MOVE: readonly PassingMoveNode[] = [
  { id: "analyst", label: "Analyst query", x: -16, z: 30 },
  { id: "fastapi", label: "FastAPI + JWT/RBAC", x: -4, z: 16 },
  { id: "rls", label: "Postgres FORCE RLS", x: 14, z: 8 },
  { id: "hybrid", label: "Hybrid RRF search", x: 18, z: -12 },
  { id: "gate", label: "Evidence gate", x: 6, z: -26 },
  { id: "answer", label: "Cited ruling", x: 0, z: -40 },
] as const;

const NODE_LABEL_LIFT: [number, number, number] = [0, 1.0, 0];

interface InScenePassingMoveProps {
  nodes?: readonly PassingMoveNode[];
  visible?: boolean;
  showLabels?: boolean;
}

export function InScenePassingMove({
  nodes = GRIPPER_PASSING_MOVE,
  visible = true,
  showLabels = true,
}: InScenePassingMoveProps) {
  const pulseRef = useRef<THREE.Mesh>(null);

  const { curves, arcGeometries } = useMemo(() => {
    const builtCurves: THREE.QuadraticBezierCurve3[] = [];
    const geos: THREE.TubeGeometry[] = [];
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const p0 = new THREE.Vector3(a.x, 0.2, a.z);
      const p2 = new THREE.Vector3(b.x, 0.2, b.z);
      const dist = p0.distanceTo(p2);
      const mid = p0
        .clone()
        .lerp(p2, 0.5)
        .add(new THREE.Vector3(0, Math.min(5.5, Math.max(1.8, dist * 0.14)), 0));
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      builtCurves.push(curve);
      geos.push(new THREE.TubeGeometry(curve, 24, 0.16, 8, false));
    }
    return { curves: builtCurves, arcGeometries: geos };
  }, [nodes]);

  useFrame(({ clock }) => {
    if (!pulseRef.current || curves.length === 0) return;
    const total = curves.length;
    const tAll = (clock.getElapsedTime() * 0.45) % 1;
    const scaled = tAll * total;
    const idx = Math.min(total - 1, Math.floor(scaled));
    const localT = scaled - idx;
    const pt = curves[idx].getPoint(localT);
    pulseRef.current.position.copy(pt);
  });

  if (!visible) return null;

  return (
    <group name="in-scene-passing-move">
      {arcGeometries.map((geo, idx) => (
        <mesh key={`arc-${idx}`} geometry={geo}>
          <meshBasicMaterial color="#3b8729" />
        </mesh>
      ))}

      {/* Moving ball pulse */}
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.55, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {nodes.map((node, idx) => (
        <group key={node.id} position={[node.x, 0.1, node.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.9, 1.15, 24]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <circleGeometry args={[0.9, 24]} />
            <meshBasicMaterial color={idx === nodes.length - 1 ? "#3b8729" : "#095540"} />
          </mesh>

          {showLabels && <LabelAnchor id={`passing-${node.id}`} position={NODE_LABEL_LIFT} />}
        </group>
      ))}
    </group>
  );
}

/** DOM part (outside <Canvas>, in the label layer): numbered step labels, positioned by LabelProjector. */
export function PassingMoveLabels({ nodes = GRIPPER_PASSING_MOVE, visible = true }: { nodes?: readonly PassingMoveNode[]; visible?: boolean }) {
  if (!visible) return null;
  return (
    <>
      {nodes.map((node, idx) => (
        <SceneLabel key={node.id} id={`passing-${node.id}`} distanceFactor={64} zIndexRange={[10, 0]}>
          <div className="pointer-events-none select-none whitespace-nowrap rounded-md border border-black/15 bg-white/95 px-2 py-0.5 text-[10px] font-medium text-black shadow-sm">
            <span className="font-broadcast tabular-nums-broadcast mr-1 font-bold text-stetson">{idx + 1}</span>
            {node.label}
          </div>
        </SceneLabel>
      ))}
    </>
  );
}
