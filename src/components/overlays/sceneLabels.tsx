"use client";

/**
 * Screen-space labels for points in the stadium scene, without a React root per label.
 *
 * drei's <Html> creates a separate ReactDOM root for every label and unmounts it synchronously from a layout
 * effect inside the R3F commit. With React 19 that unmount lands while React is rendering, which logs
 * "Attempted to synchronously unmount a root while React was already rendering" and can race the next render
 * of the same root ("removeChild ... not a child of this node"). Here the label DOM is ordinary React DOM in
 * the main tree, outside <Canvas>; an empty anchor group marks the point in the scene; one projector inside the
 * Canvas positions every label each frame. The projection, scale and z-index match drei's <Html> with
 * `center` and `distanceFactor` (drei 10.7.9, non-transform mode, no occlusion).
 */
import { useFrame, useThree } from "@react-three/fiber";
import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";

type LabelEntry = { el: HTMLElement; distanceFactor?: number; zIndexRange: [number, number] };

export class LabelBus {
  readonly anchors = new Map<string, THREE.Object3D>();
  readonly labels = new Map<string, LabelEntry>();
}

export const LabelBusContext = createContext<LabelBus | null>(null);

/** Marks a label's point in the scene (inside <Canvas>). Renders nothing visible. */
export function LabelAnchor({ id, position }: { id: string; position: [number, number, number] }) {
  const bus = useContext(LabelBusContext);
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const anchor = ref.current;
    if (!bus || !anchor) return;
    bus.anchors.set(id, anchor);
    return () => {
      if (bus.anchors.get(id) === anchor) bus.anchors.delete(id);
    };
  }, [bus, id]);
  return <group ref={ref} position={position} />;
}

/** The label itself (outside <Canvas>, in a layer covering it). Hidden until its anchor is projected. */
export function SceneLabel({
  id,
  distanceFactor,
  zIndexRange = [10, 0],
  children,
}: {
  id: string;
  distanceFactor?: number;
  zIndexRange?: [number, number];
  children: ReactNode;
}) {
  const bus = useContext(LabelBusContext);
  const [zNear, zFar] = zIndexRange;
  const register = useCallback(
    (el: HTMLDivElement | null) => {
      if (!bus) return;
      if (el) {
        bus.labels.set(id, { el, distanceFactor, zIndexRange: [zNear, zFar] });
        return () => {
          if (bus.labels.get(id)?.el === el) bus.labels.delete(id);
        };
      }
    },
    [bus, id, distanceFactor, zNear, zFar]
  );
  return (
    <div ref={register} style={{ position: "absolute", top: 0, left: 0, transformOrigin: "0 0", display: "none" }}>
      <div style={{ position: "absolute", transform: "translate3d(-50%,-50%,0)" }}>{children}</div>
    </div>
  );
}

/** An anchor inside a hidden group hides its label (the scene owns visibility, frame by frame). */
function visibleChain(obj: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = obj; o; o = o.parent) if (!o.visible) return false;
  return true;
}

const objectPos = new THREE.Vector3();
const cameraPos = new THREE.Vector3();
const cameraDir = new THREE.Vector3();
const offset = new THREE.Vector3();
const ndc = new THREE.Vector3();

/**
 * One frame of projection, matching drei <Html center distanceFactor> (10.7.9): screen position of the anchor,
 * scale objectScale * distanceFactor, z-index linear in camera distance across zIndexRange, hidden behind the
 * camera, and hidden when the anchor or any parent is invisible. An anchor's `userData.labelState` is mirrored to the
 * label's `data-state` (choreography in CSS). `written` holds the last style per element so unchanged labels cost no DOM writes.
 */
export function projectLabels(bus: LabelBus, camera: THREE.Camera, size: { width: number; height: number }, written: WeakMap<HTMLElement, string>) {
  camera.updateMatrixWorld();
  cameraPos.setFromMatrixPosition(camera.matrixWorld);
  camera.getWorldDirection(cameraDir);
  for (const [id, label] of bus.labels) {
    const anchor = bus.anchors.get(id);
    let next = "hidden";
    if (anchor && visibleChain(anchor)) {
      anchor.updateWorldMatrix(true, false);
      objectPos.setFromMatrixPosition(anchor.matrixWorld);
      const dist = objectPos.distanceTo(cameraPos);
      const behind = offset.copy(objectPos).sub(cameraPos).angleTo(cameraDir) > Math.PI / 2;
      if (!behind) {
        ndc.copy(objectPos).project(camera);
        const x = ndc.x * (size.width / 2) + size.width / 2;
        const y = -(ndc.y * (size.height / 2)) + size.height / 2;
        let scale = 1;
        if (label.distanceFactor !== undefined && camera instanceof THREE.PerspectiveCamera) {
          scale = (1 / (2 * Math.tan((camera.fov * Math.PI) / 360) * dist)) * label.distanceFactor;
        } else if (label.distanceFactor !== undefined && camera instanceof THREE.OrthographicCamera) {
          scale = camera.zoom * label.distanceFactor;
        }
        let z = 0;
        if (camera instanceof THREE.PerspectiveCamera || camera instanceof THREE.OrthographicCamera) {
          const [zNear, zFar] = label.zIndexRange;
          const a = (zFar - zNear) / (camera.far - camera.near);
          z = Math.round(a * dist + (zFar - a * camera.far));
        }
        next = `translate3d(${x}px,${y}px,0) scale(${scale})|${z}|${anchor.userData.labelState ?? ""}`;
      }
    }
    if (written.get(label.el) === next) continue;
    written.set(label.el, next);
    if (next === "hidden") {
      label.el.style.display = "none";
    } else {
      const [transform, z, labelState] = next.split("|");
      label.el.style.display = "block";
      label.el.style.transform = transform;
      label.el.style.zIndex = z;
      const ds = label.el.dataset;
      if (ds && labelState) ds.state = labelState;
      else if (ds) delete ds.state;
    }
  }
}

/** Positions every registered label over its anchor, once per frame (inside <Canvas>). */
export function LabelProjector() {
  const bus = useContext(LabelBusContext);
  const { camera, size } = useThree();
  const [written] = useState(() => new WeakMap<HTMLElement, string>());
  useFrame(() => {
    if (bus) projectLabels(bus, camera, size, written);
  });
  return null;
}
