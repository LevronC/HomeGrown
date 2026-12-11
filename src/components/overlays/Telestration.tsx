"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { MOMENTS, type Moment } from "@/content/firstHalf";
import { LabelAnchor, SceneLabel } from "@/components/overlays/sceneLabels";
import {
  buildMoveCurves,
  nodesReached,
  pointOnMove,
  stepDrawn,
  telestrationTarget,
} from "@/lib/pitch/passingMove";
import { setReached } from "@/lib/pitch/telestrationStore";
import { getScrollState } from "@/lib/scroll/scrollStore";
import { liveBallProgress, resolveLiveShot } from "@/lib/stadium/liveShot";

/**
 * Section 3 passing moves (BRIEF 6.5, PLAN Conventions). Live play: player discs on the nodes and the
 * ball running the move. Replay: the frame freezes and the move is drawn as telestration, pass by
 * pass, each node's label rising in as the pen reaches it. Every label goes through the single label
 * layer. All materials are opaque (the handover probe checks it).
 *
 * `forced` shows one move fully drawn and static (preset previews and still capture).
 */

const TUBE_SEGMENTS = 64;
const TUBE_RADIAL = 8;
const LABEL_LIFT: [number, number, number] = [0, 2.1, 0];
const WHITE = "#ffffff";
const STETSON = "#095540";
const HATTER = "#3b8729";
const INK = "#1d2733";

interface MoveVisual {
  group: THREE.Group | null;
  arcs: (THREE.Mesh | null)[];
  heads: (THREE.Mesh | null)[];
  nodes: (THREE.Group | null)[];
  rings: (THREE.Mesh | null)[];
  anchors: (THREE.Object3D | null)[];
  ball: THREE.Mesh | null;
  drawn: number;
  wasReplay: boolean;
}

export function Telestration({ forced = null }: { forced?: string | null }) {
  return (
    <group name="telestration">
      {MOMENTS.map((m) => (
        <MoveGroup key={m.id} moment={m} forced={forced === null ? null : forced === m.id} />
      ))}
    </group>
  );
}

function MoveGroup({ moment, forced }: { moment: Moment; forced: boolean | null }) {
  const curves = useMemo(() => buildMoveCurves(moment.move), [moment.move]);
  const geometries = useMemo(
    () => curves.map((c) => new THREE.TubeGeometry(c, TUBE_SEGMENTS, 0.2, TUBE_RADIAL, false)),
    [curves]
  );
  const heads = useMemo(
    () =>
      curves.map((c) => {
        const end = c.getPoint(1);
        const tangent = c.getTangent(1).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
        return { position: end.toArray() as [number, number, number], quaternion: q };
      }),
    [curves]
  );
  const v = useRef<MoveVisual>({ group: null, arcs: [], heads: [], nodes: [], rings: [], anchors: [], ball: null, drawn: 0, wasReplay: false });
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const lastNode = moment.move.length - 1;

  useFrame((state, delta) => {
    const vis = v.current;
    if (!vis.group) return;
    let mode: "off" | "live" | "replay" = "off";
    let ballT = 0;
    let target = 0;
    if (forced !== null) {
      mode = forced ? "replay" : "off";
      target = 1;
      vis.drawn = 1;
    } else {
      const aspect = state.size.width / Math.max(1, state.size.height);
      const shot = resolveLiveShot(aspect);
      if (shot.moveId === moment.id) {
        const play = getScrollState().play[shot.shotId] ?? 0;
        if (shot.replay) {
          mode = "replay";
          target = telestrationTarget(play);
        } else {
          mode = "live";
          ballT = liveBallProgress(play);
        }
      }
    }

    vis.group.visible = mode !== "off";
    if (mode !== "replay") setReached(moment.id, 0);
    if (mode === "off") {
      vis.wasReplay = false;
      return;
    }

    if (mode === "replay") {
      // A fresh replay starts with a clean frame, however the viewer arrived.
      // The first frame shows the frozen frame with every label still masked, so even the first
      // label rises in (its "out" state is on screen for a frame before it turns "in").
      if (!vis.wasReplay) vis.drawn = 0;
      else vis.drawn = stepDrawn(vis.drawn, target, delta);
      vis.wasReplay = true;
    } else {
      vis.wasReplay = false;
    }

    const n = curves.length;
    const drawn = mode === "replay" ? vis.drawn : 0;
    const scaled = drawn * n;
    const reached = mode === "replay" ? nodesReached(moment.move.length, drawn) : moment.move.length;
    if (mode === "replay") setReached(moment.id, reached);
    for (let i = 0; i < n; i++) {
      const arc = vis.arcs[i];
      const local = Math.max(0, Math.min(1, scaled - i));
      const eased = local * local * (3 - 2 * local);
      if (arc) {
        arc.visible = mode === "replay" && local > 0;
        (arc.geometry as THREE.TubeGeometry).setDrawRange(0, Math.ceil(eased * TUBE_SEGMENTS) * TUBE_RADIAL * 6);
      }
      const head = vis.heads[i];
      if (head) {
        head.visible = mode === "replay" && local >= 1;
      }
    }

    const now = state.clock.elapsedTime;
    for (let i = 0; i < moment.move.length; i++) {
      const node = vis.nodes[i];
      const isReached = i < reached;
      // The players are in the frozen frame from the start; the pen draws the passes between them.
      if (node) node.visible = true;
      // The node ring pops as the pen arrives (scale overshoot, then settles).
      const ring = vis.rings[i];
      if (ring) {
        const key = `t${i}`;
        if (mode === "replay" && isReached && ring.userData[key] === undefined) ring.userData[key] = now;
        if (!(mode === "replay" && isReached)) delete ring.userData[key];
        const since = ring.userData[key] !== undefined ? now - ring.userData[key] : 1;
        const pop = mode === "replay" ? 1 + 0.45 * Math.exp(-since * 7) * Math.cos(since * 14) : 1;
        ring.scale.setScalar(Math.max(0.2, pop));
        ring.visible = mode === "replay";
      }
      const wrapper = vis.anchors[i];
      if (wrapper) {
        wrapper.visible = mode === "replay";
        // The registered anchor is the LabelAnchor group inside the wrapper; the projector mirrors its state.
        const anchor = wrapper.children[0];
        if (anchor) anchor.userData.labelState = isReached ? "in" : "out";
      }
    }

    if (vis.ball) {
      if (mode === "live") pointOnMove(curves, ballT, tmp);
      else pointOnMove(curves, drawn, tmp);
      vis.ball.position.copy(tmp);
      vis.ball.position.y += 0.35;
    }
  });

  return (
    <group ref={(g) => void (v.current.group = g)} name={`move-${moment.id}`} visible={false}>
      {geometries.map((geo, i) => (
        <mesh key={`arc-${i}`} ref={(m) => void (v.current.arcs[i] = m)} geometry={geo} renderOrder={2}>
          <meshBasicMaterial color={WHITE} toneMapped={false} />
        </mesh>
      ))}
      {heads.map((h, i) => (
        <mesh key={`head-${i}`} ref={(m) => void (v.current.heads[i] = m)} position={h.position} quaternion={h.quaternion} visible={false}>
          <coneGeometry args={[0.75, 1.9, 16]} />
          <meshBasicMaterial color={WHITE} toneMapped={false} />
        </mesh>
      ))}
      {moment.move.map((node, i) => (
        <group key={node.id} ref={(g) => void (v.current.nodes[i] = g)} position={[node.x, 0.12, node.z]}>
          {/* Player disc: white border, Stetson fill; the final receiver in Hatter green. */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.05, 1.32, 32]} />
            <meshBasicMaterial color={WHITE} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <circleGeometry args={[1.05, 32]} />
            <meshBasicMaterial color={i === lastNode ? HATTER : i === 0 ? INK : STETSON} />
          </mesh>
          {/* Telestration ring drawn round the player when the pen reaches them. */}
          <mesh ref={(m) => void (v.current.rings[i] = m)} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} visible={false}>
            <ringGeometry args={[2.0, 2.35, 40]} />
            <meshBasicMaterial color={WHITE} toneMapped={false} />
          </mesh>
          <group ref={(g) => void (v.current.anchors[i] = g)} visible={false}>
            <LabelAnchor id={`move-${moment.id}-${node.id}`} position={LABEL_LIFT} />
          </group>
        </group>
      ))}
      <mesh ref={(m) => void (v.current.ball = m)}>
        <sphereGeometry args={[0.6, 20, 16]} />
        <meshBasicMaterial color={WHITE} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * DOM part (in the label layer): one label per node, at a fixed screen size like broadcast telestration
 * (no distance scaling, so the far end of the move reads as well as the near end). Desktop shows the step, label and detail; phones
 * show the step number only (the numbered key sits in the broadcast graphics). The projector sets
 * `data-state` from the anchor, and CSS rises each label out of a mask when it turns "in".
 */
export function TelestrationLabels({ compact }: { compact: boolean }) {
  return (
    <>
      {MOMENTS.map((m) =>
        m.move.map((node, i) => (
          <SceneLabel key={`${m.id}-${node.id}`} id={`move-${m.id}-${node.id}`}>
            <div className="tele-label">
              <div
                className={`pointer-events-none select-none whitespace-nowrap rounded-md border px-2 py-1 shadow-sm ${
                  i === m.move.length - 1 ? "border-stetson bg-stetson text-white" : "border-black/15 bg-white text-black"
                }`}
              >
                <span className={`font-broadcast tabular-nums-broadcast font-bold ${compact ? "text-sm" : "mr-1.5 text-sm"} ${i === m.move.length - 1 ? "text-white" : "text-stetson"}`}>
                  {i + 1}
                </span>
                {compact ? null : (
                  <>
                    <span className="text-[13px] font-medium">{node.label}</span>
                    {node.sub ? <span className={`block text-[11px] leading-tight ${i === m.move.length - 1 ? "text-white/85" : "text-muted"}`}>{node.sub}</span> : null}
                  </>
                )}
              </div>
            </div>
          </SceneLabel>
        ))
      )}
    </>
  );
}
