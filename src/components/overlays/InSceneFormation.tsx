"use client";

import { LabelAnchor, SceneLabel } from "@/components/overlays/sceneLabels";
import type { FormationMode } from "@/components/stadium/StadiumCanvas";
import { FORMATION_LINES, revealedLineCount, STARTING_XI } from "@/lib/pitch/formation";
import { useScrollSelector } from "@/lib/scroll/useScrollSelector";

interface InSceneFormationProps {
  /** `auto`: shown once the team sheet scrolls in, revealed back to front by scroll. */
  mode?: FormationMode;
  /** Compact pills for narrow mobile viewports (390px) to prevent overlap. */
  compactLabels?: boolean;
}

const RING_ARGS_STANDARD: [number, number, number] = [1.15, 1.39, 32];
const CIRCLE_ARGS_STANDARD: [number, number] = [1.15, 32];
const RING_ARGS_LEVI: [number, number, number] = [1.7, 1.94, 32];
const HALO_ARGS_LEVI: [number, number, number] = [2.14, 2.32, 32];
const CIRCLE_ARGS_LEVI: [number, number] = [1.7, 32];
const FORMATION_GROUP_POS: [number, number, number] = [0, 0.08, 0];

/** Shared by the scene meshes and the DOM labels so both show the same players at the same time. */
function useFormationState(mode: FormationMode) {
  // Coarse subscriptions: re-render only when visibility or the revealed line count changes.
  // Off once section 3 cuts to live play: the first half has its own passing moves.
  const autoVisible = useScrollSelector((s) => (s.enter["team-sheet"] ?? 0) > 0.35 && (s.enter["first-half"] ?? 0) < 0.5, false);
  const autoLines = useScrollSelector((s) => revealedLineCount(s.reveal["team-sheet"] ?? 0), 0);
  const visible = mode === "on" || (mode === "auto" && autoVisible);
  const linesShown = mode === "on" ? FORMATION_LINES.length : autoLines;
  return { visible, linesShown };
}

const slotShown = (line: (typeof STARTING_XI)[number]["line"], linesShown: number) =>
  FORMATION_LINES.indexOf(line) < Math.max(1, linesShown);

const LABEL_LIFT: [number, number, number] = [0, 0.65, 0];

/** Scene part (inside <Canvas>): player discs plus an anchor where each label sits. */
export function InSceneFormation({ mode = "auto" }: InSceneFormationProps) {
  const { visible, linesShown } = useFormationState(mode);
  if (!visible) return null;

  return (
    <group name="in-scene-formation" position={FORMATION_GROUP_POS}>
      {STARTING_XI.map((slot) => {
        if (!slotShown(slot.line, linesShown)) return null;

        const isGk = slot.line === "gk";
        const isLevi = Boolean(slot.isLevi);
        const fill = isLevi ? "#3b8729" : isGk ? "#1d2733" : "#095540";

        return (
          <group key={slot.id} position={[slot.x, 0, slot.z]}>
            {/* Outer white border */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry args={isLevi ? RING_ARGS_LEVI : RING_ARGS_STANDARD} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>

            {/* Quiet double-ring emphasis for No. 27 (no glow) */}
            {isLevi && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
                <ringGeometry args={HALO_ARGS_LEVI} />
                <meshBasicMaterial color="#3b8729" />
              </mesh>
            )}

            {/* Inner player disc */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
              <circleGeometry args={isLevi ? CIRCLE_ARGS_LEVI : CIRCLE_ARGS_STANDARD} />
              <meshBasicMaterial color={fill} />
            </mesh>

            <LabelAnchor id={`formation-${slot.id}`} position={LABEL_LIFT} />
          </group>
        );
      })}
    </group>
  );
}

/** DOM part (outside <Canvas>, in the label layer): one pill per shown player, positioned by LabelProjector. */
export function FormationLabels({ mode = "auto", compactLabels = false }: InSceneFormationProps) {
  const { visible, linesShown } = useFormationState(mode);
  if (!visible) return null;
  return (
    <>
      {STARTING_XI.map((slot) => {
        if (!slotShown(slot.line, linesShown)) return null;
        const isGk = slot.line === "gk";
        const isLevi = Boolean(slot.isLevi);
        return (
          <SceneLabel key={slot.id} id={`formation-${slot.id}`} distanceFactor={compactLabels ? 86 : 100} zIndexRange={[10, 0]}>
            <div
              className={`pointer-events-none select-none whitespace-nowrap rounded-lg border bg-white text-center shadow-sm ${
                isLevi
                  ? "border-hatter px-2 py-1 ring-1 ring-hatter"
                  : "border-black/15 px-1.5 py-0.5 sm:px-2 sm:py-1"
              }`}
            >
              <div className="flex items-center justify-center gap-1">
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
              {!compactLabels && (
                <p className="mt-0.5 text-[10px] font-medium leading-tight text-muted">
                  {slot.skillsLabel}
                </p>
              )}
            </div>
          </SceneLabel>
        );
      })}
    </>
  );
}
