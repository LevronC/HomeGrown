"use client";
import {
  centre,
  penalty,
  stance,
  ballY,
  strikePosition,
} from "@/lib/pitch/touch";
import { HomeBanners } from "./HomeBanners";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  LabelBus,
  LabelBusContext,
  LabelAnchor,
  LabelProjector,
  SceneLabel,
} from "../overlays/sceneLabels";
import {
  useState,
  useMemo,
  useRef,
  useEffect,
  useLayoutEffect,
  type RefObject,
} from "react";
import {
  StadiumCamera,
  STADIUM_FOV,
  usesBottomPanel,
  type CameraSubject,
} from "./stadiumCamera";
import { viewpoints } from "./viewpoints";
import { useCameraGestures } from "./useCameraGestures";
import * as T from "three";
import { setScrollState } from "@/lib/scroll/scrollStore";
import { PitchMesh } from "../stadium/PitchMesh";
import { StandsAndLights } from "../stadium/StandsAndLights";
import { MatchLighting, Floodlights } from "../stadium/MatchLighting";
import { Terraces, City } from "../stadium/Terraces";
import { HomeFlags } from "../stadium/HomeFlags";
import { StandCrowd } from "../stadium/StandCrowd";
import { CareerBoard, careerIndex } from "./Career";
import { Football, kitPrint } from "../stadium/Number27";
import { usePlayer } from "../stadium/athlete";
import { MOMENTS } from "@/content/firstHalf";
import { clubs, drills } from "./lineup";
import { SPELLS, ARMBAND } from "@/content/secondHalf";

type Props = {
  zone: number;
  intro: boolean;
  field: boolean;
  night: boolean;
  go: (id: string) => void;
  shot: number;
  aim: number;
  selection: string;
  reduced: boolean;
};
// Player mark, facing, camera distance and elevation.
const marks = [
  [centre.cx, centre.cz, 0, 4.65, 1.38],
  [-12, -30, 0, 9, 3.5],
  [13, 32, Math.PI, 10, 3.1],
  [-25, 0, Math.PI / 2, 8, 2.9],
  [25, -17, -Math.PI / 2, 8, 3.2],
  [penalty.cx, penalty.cz, 0, 5.5, 1.9],
];
function signTexture(title: string, tag: string, active: boolean) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 224;
  const g = c.getContext("2d")!;
  g.fillStyle = active ? "#ccff58" : "#061613";
  g.fillRect(0, 0, 768, 224);
  g.fillStyle = active ? "#063329" : "#ccff58";
  g.fillRect(0, 0, 768, 7);
  g.font = "bold 33px sans-serif";
  g.fillText(tag.toUpperCase(), 28, 65);
  g.fillStyle = active ? "#061613" : "white";
  g.font = "900 55px sans-serif";
  g.fillText(title.toUpperCase(), 28, 152, 706);
  g.fillStyle = "#159668";
  g.fillRect(28, 191, 120, 6);
  const m = new T.CanvasTexture(c);
  m.colorSpace = T.SRGBColorSpace;
  return m;
}
function Sign({
  title,
  tag,
  x,
  y,
  z,
  action,
  width = 4,
  active = false,
}: {
  title: string;
  tag: string;
  x: number;
  y: number;
  z: number;
  action: () => void;
  width?: number;
  active?: boolean;
}) {
  const map = useMemo(
    () => signTexture(title, tag, active),
    [title, tag, active],
  );
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh
      position={[x, y, z]}
      scale={active ? 1.09 : 1}
      onClick={(e) => {
        e.stopPropagation();
        action();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <planeGeometry args={[width, (width * 224) / 768]} />
      <meshBasicMaterial map={map} toneMapped={false} side={T.DoubleSide} />
    </mesh>
  );
}
function EndBoards() {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 4096;
    c.height = 144;
    const g = c.getContext("2d")!;
    g.fillStyle = "#003d2d";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#92df8d";
    g.fillRect(0, 0, c.width, 5);
    g.fillStyle = "#f3fff5";
    g.font = "900 73px sans-serif";
    g.textAlign = "center";
    [
      "STETSON",
      "•",
      "GO HATTERS",
      "•",
      "MATCHDAY 27",
      "•",
      "GO HATTERS",
      "•",
      "STETSON",
    ].forEach((text, i) => g.fillText(text, 282 + i * 442, 101, 620));
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          rotation-y={side === 1 ? Math.PI : 0}
          position={[0, 1.26, side * 59.24]}
        >
          <planeGeometry args={[76, 2.5]} />
          <meshBasicMaterial toneMapped={false} map={map} />
        </mesh>
      ))}
    </>
  );
}
const signWidth = (zone: number) => (zone === 1 ? 3.15 : 2.7);
const signSpacing = (zone: number) => (zone === 1 ? 3.45 : 2.86);
const signDepth = (zone: number) => (zone === 3 ? 12 : 8);
const signHeight = (zone: number) => (zone === 3 ? 2.85 : 2.15);

function cameraSubject(zone: number, selection: string): CameraSubject {
  if (zone === 2) {
    // Career boards sit 3.5 m behind and 1.5 m to the right of the runner.
    return {
      across: 1.5,
      depth: 3.5,
      height: 3,
      nearest: 7.8,
      runnerPan: 0.078,
      board: { width: 2.5, height: 5.2 },
    };
  }
  if (zone === 1 || zone === 3 || zone === 4) {
    const items = zone === 1 ? MOMENTS : zone === 3 ? clubs : drills;
    const index =
      zone === 1
        ? MOMENTS.findIndex((m) => m.id === selection)
        : zone === 3
          ? Number(selection || 0)
          : drills.findIndex((group) => group.includes(selection));
    const center = (items.length - 1) / 2;
    const active = index >= 0 && index < items.length;
    return {
      across:
        ((active ? index : Math.floor(center)) - center) * signSpacing(zone),
      depth: signDepth(zone),
      height: signHeight(zone),
      nearest: 4.1,
      board: { width: signWidth(zone) * 1.09, height: 1 },
    };
  }
  return {
    across: 0,
    depth: 0,
    height: zone === 5 ? 1.1 : 1.63,
    nearest: zone === 5 ? 3.1 : 0.68,
  };
}

function Scene({
  zone,
  intro,
  go,
  shot,
  aim,
  selection,
  night,
  reduced,
  controls,
}: Props & { controls: RefObject<StadiumCamera> }) {
  const subject = useMemo(
    () => cameraSubject(zone, selection),
    [zone, selection],
  );
  const runner = useRef<T.Group>(null),
    ball = useRef<T.Group>(null);
  const shade = useRef<T.Mesh>(null);
  const markerGroup = useRef<T.Group>(null);
  const fill = useRef<T.PointLight>(null);
  const [print] = useState(kitPrint),
    rig = usePlayer(print);
  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    [rig, print],
  );
  const id = Math.max(0, zone);
  const [mx, mz, yaw, baseDistance, baseHeight] = marks[id];
  const stop = careerIndex(selection);
  const setPiece = id === 0 || id === 5;
  const x =
    id === 2 ? mx - (stop - 2) * 7 + 1.5 : setPiece ? mx - stance.x : mx;
  const z = id === 2 ? 37.5 : setPiece ? mz + stance.z : mz;
  const close = zone === 0 && selection !== "field";
  const detail = close && selection === "close";
  const dist = detail ? 0.695 : close ? 1.14 : id === 2 ? 7.25 : baseDistance;
  const height = detail ? 1.69 : close ? 1.665 : id === 2 ? 2.35 : baseHeight;
  const overview = zone < 0 && !intro;
  const exterior = overview
    ? viewpoints.find((view) => view.id === selection)
    : undefined;
  const town = !!exterior;
  const route = overview
    ? town
      ? selection
      : "field"
    : close
      ? "portrait" + selection
      : intro
        ? "intro"
        : zone === 2
          ? "career" + stop
          : String(id);
  const state = useRef({
    x,
    z,
    yaw,
    d: dist,
    h: height,
    phase: 0,
    shot: 0,
    start: -1,
    goal: false,
    struck: false,
    now: 0,
    bounce: -10,
    power: 1,
    elapsed: 0,
    orbit: yaw,
    initialized: false,
    route,
    targetX: 0,
    targetZ: 0,
    fromX: 0,
    fromZ: 0,
    originX: x,
    originZ: z,
    fromYaw: yaw,
    fromD: dist,
    fromH: height,
    fromPan: 0,
    pan: 0,
    fromTarget: 1,
    target: 1,
    transition: -100,
    duration: 1,
    travel: 0,
    bend: 0,
    clearGate: false,
    view: new T.Vector3(),
    focus: new T.Vector3(),
    ready: false,
    direction: aim,
    local: false,
    arrived: true,
  });
  useEffect(() => {
    setScrollState({ globe: 1 });
  }, []);
  useFrame(({ camera, clock, size }, dt) => {
    const a = state.current,
      p = runner.current!,
      b = ball.current!;
    const portrait = usesBottomPanel(size);
    const t = clock.elapsedTime;
    a.now = t;
    if (!a.initialized) {
      a.elapsed = t;
      a.initialized = true;
    }
    const k = reduced ? 1 : 1 - Math.exp(-Math.min(dt, 0.055) * 3.3);
    // Start each move at the actual pose, including when another destination
    // is selected mid-run. Ease only the ends so long trips retain a steady gait.
    if (a.route !== route) {
      const travel = Math.hypot(x - a.x, z - a.z);
      const local = id === 2 && a.route.startsWith("career");
      const leavingGate = viewpoints.some(
        (view) => view.id === a.route && view.close,
      );
      if (leavingGate) {
        // Use the actual zoomed and orbited pose, including a mid-flight
        // position, instead of snapping back to the preset on exit.
        a.targetX = a.focus.x - a.x;
        a.targetZ = a.focus.z - a.z;
        a.target = a.focus.y;
        a.h = camera.position.y;
        const dx = camera.position.x - a.focus.x;
        const dz = camera.position.z - a.focus.z;
        a.d = Math.hypot(dx, dz);
        a.orbit = Math.atan2(dx, dz);
      }
      Object.assign(a, {
        route,
        clearGate: town || viewpoints.some((view) => view.id === a.route),
        local,
        travel,
        bend:
          local || overview
            ? 0
            : Math.min(3.6, travel * 0.082) * (id % 2 ? 1 : -1),
        fromX: a.targetX,
        fromZ: a.targetZ,
        originX: a.x,
        originZ: a.z,
        fromYaw: a.orbit,
        fromD: a.d,
        fromH: a.h,
        fromPan: a.pan,
        fromTarget: a.target,
        transition: t,
        arrived: false,
        duration: town
          ? 2.3
          : overview
            ? 1.85
            : local
              ? Math.min(2.4, 0.58 + travel * 0.085)
              : Math.min(6.05, 1.07 + travel * 0.071),
      });
    }
    const progress = reduced ? 1 : Math.min(1, (t - a.transition) / a.duration);
    const ease = T.MathUtils.smootherstep(progress, 0, 1);
    const ramp = 0.2;
    const distanceAt = (u: number) =>
      u < ramp ? (u * u) / (2 * ramp) : u - ramp / 2;
    const fraction =
      progress < 0.5
        ? distanceAt(progress) / (1 - ramp)
        : 1 - distanceAt(1 - progress) / (1 - ramp);
    const oldX = a.x,
      oldZ = a.z;
    // A shallow curved run gives the tracking camera a change of direction to follow.
    const curve =
      (4 * fraction * (1 - fraction) * a.bend) / Math.max(1, a.travel);
    a.x = T.MathUtils.lerp(a.originX, x, fraction) - (z - a.originZ) * curve;
    a.z = T.MathUtils.lerp(a.originZ, z, fraction) + (x - a.originX) * curve;
    const dx = x - a.x,
      dz = z - a.z,
      remaining = Math.hypot(dx, dz),
      step = Math.hypot(oldX - a.x, oldZ - a.z);
    if (!a.arrived && progress >= 0.94) {
      a.arrived = true;
      if (zone === 3) {
        window.dispatchEvent(new Event("home-arrival"));
        window.dispatchEvent(new Event("match-cheer"));
      }
    }
    // Soft reflected daylight for the portrait under the stand roof.
    // Fade in only at the end of the approach, clear of the pitch tour.
    if (fill.current) {
      const daylight =
        close && !night
          ? 1.7 * (1 - T.MathUtils.smoothstep(remaining, 0, 2))
          : 0;
      fill.current.intensity = T.MathUtils.lerp(
        fill.current.intensity,
        daylight,
        k,
      );
      fill.current.position.set(a.x + 0.69, 2.25, a.z + 1.32);
    }
    const poseTime = t - Math.max(a.elapsed, a.transition);
    const greet =
      detail && !reduced
        ? T.MathUtils.smootherstep(poseTime, 1.05, 1.63) *
          (1 - T.MathUtils.smootherstep(poseTime, 3.48, 4.52))
        : 0;
    const turn =
      detail && !reduced
        ? T.MathUtils.smootherstep(poseTime, 1.74, 3.21) *
          (1 - T.MathUtils.smootherstep(poseTime, 3.52, 5.1))
        : 0;
    const move = remaining > 0.65 && !reduced;
    const heading = move
      ? Math.atan2(step ? oldX - a.x : -dx, step ? oldZ - a.z : -dz)
      : close
        ? selection === "back"
          ? 0
          : Math.PI + (selection === "side" ? 1.17 : 0.255 + 0.65 * turn)
        : intro
          ? Math.PI + 0.235
          : yaw;
    a.yaw +=
      Math.atan2(Math.sin(heading - a.yaw), Math.cos(heading - a.yaw)) *
      Math.min(1, k * 2);
    a.phase += Math.min(step * 2.25, dt * 15);
    const run = reduced
      ? 0
      : Math.min(1, remaining * 0.45, step / Math.max(0.001, dt * 5));
    p.position.set(a.x, 0.012, a.z);
    p.rotation.y = a.yaw;
    if (id !== 5) {
      a.start = -1;
      a.shot = shot;
    }
    if (
      id === 5 &&
      progress === 1 &&
      a.shot !== shot &&
      (a.start < 0 || t - a.start > 3.02)
    ) {
      a.shot = shot;
      a.direction = aim;
      a.start = t + (reduced ? 0 : 0.535);
      a.goal = false;
      a.struck = false;
    }
    const age = a.start < 0 ? -1 : t - a.start;
    // Turn in two short steps after the ball reaches the net. Keep the
    // strike frame and reset position independent of the celebration.
    const out = T.MathUtils.smootherstep(age, 0.81, 1.55);
    const back = T.MathUtils.smootherstep(age, 2.22, 3.01);
    const celebrate = reduced ? 0 : out - back;
    const pivot = reduced ? 0 : Math.sin(Math.PI * (out + back)) ** 2;
    p.rotation.y += Math.PI * celebrate;
    if (age >= 0 && !a.struck) {
      a.struck = true;
      window.dispatchEvent(new Event("strike"));
    }
    const flight = age < 0 ? 0 : Math.min(1, age / 0.76);
    const kick = age < 0 ? 0 : Math.exp(-(((age - 0.08) / 0.137) ** 2));
    if (flight === 1 && !a.goal) {
      a.goal = true;
      window.dispatchEvent(new Event("match-cheer"));
    }
    rig.pose(
      reduced ? 0 : t,
      a.phase + (reduced ? 0 : (out + back) * Math.PI * 2),
      Math.max(run, 0.28 * pivot),
      kick,
      !move && (id === 3 || (age > 0.75 && age < 2.6)),
      reduced ? undefined : age,
      greet,
    );
    const forward = stance.z + run * (0.28 + 0.15 * Math.cos(a.phase));
    const side = stance.x * (1 - run) + 0.17 * run * Math.cos(a.phase);
    b.position.set(
      a.x - forward * Math.sin(a.yaw) + side * Math.cos(a.yaw),
      ballY,
      a.z - forward * Math.cos(a.yaw) - side * Math.sin(a.yaw),
    );
    if (setPiece) {
      const settle = 1 - T.MathUtils.smoothstep(remaining, 0, 1.4);
      b.position.x = T.MathUtils.lerp(b.position.x, mx, settle);
      b.position.z = T.MathUtils.lerp(b.position.z, mz, settle);
    }
    // The set piece is independent of the idle pose, aim and rotating ball mesh.
    if (age >= 0 && age < 2.1) {
      const shotPoint = strikePosition(flight, a.direction);
      b.position.set(
        shotPoint.x,
        ballY +
          flight * 1.5 +
          2 * flight * (1 - flight) -
          Math.min(1, Math.max(0, age - 0.76) * 2) * 1.5,
        shotPoint.z,
      );
    }
    const scale =
      reduced || age < 1.84
        ? 1
        : age < 2.1
          ? 1 - T.MathUtils.smoothstep(age, 1.84, 2.1)
          : T.MathUtils.smoothstep(age, 2.1, 2.35);
    b.scale.setScalar(scale);
    const hop = (t - a.bounce) * 1.8;
    if (id === 0 && hop < 2 && !reduced)
      b.position.y += Math.abs(Math.sin(hop * Math.PI)) * (2 - hop) * a.power;
    if (shade.current) {
      shade.current.position.set(b.position.x, 0.024, b.position.z);
      shade.current.scale.setScalar(scale * (0.105 + 0.032 * b.position.y));
    }
    b.rotation.x = -a.phase * 2 - flight * 90;
    const introZoom =
      intro && !reduced
        ? 1 - T.MathUtils.smootherstep(t - a.elapsed, 0, 3.1)
        : 0;
    const arch = Math.sin(Math.PI * progress) ** 2;
    const lift = a.local
      ? 0.44
      : overview
        ? 0
        : Math.min(1, a.travel / 24) * [1.4, 2.75, 1.6, 1.35, 1.8, 0.5][id];
    const cameraShot = portrait ? exterior?.portrait : exterior?.desktop;
    a.targetX = T.MathUtils.lerp(a.fromX, cameraShot?.x ?? 0, ease);
    a.targetZ = T.MathUtils.lerp(a.fromZ, cameraShot?.z ?? 0, ease);
    const distance = overview
      ? cameraShot
        ? cameraShot.distance
        : 53
      : dist * (portrait ? (id === 2 ? 2.05 : detail ? 1.47 : 1.22) : 1) +
        introZoom * 16;
    a.d = T.MathUtils.lerp(a.fromD, distance, ease) + arch * lift * 0.82;
    a.h =
      T.MathUtils.lerp(
        a.fromH,
        // Allow for both touchlines on narrow screens. The bottom bar still
        // provides every destination when the user zooms or orbits freely.
        overview
          ? cameraShot
            ? cameraShot.height
            : Math.max(
                size.height <= 500 ? 140 : size.width < 1120 ? 123 : 98,
                (91 * size.height) / size.width,
              )
          : height + introZoom * 6,
        ease,
      ) +
      arch * (lift + (a.clearGate ? 29 : 0));
    const panelWidth =
      (size.height <= 500
        ? T.MathUtils.clamp(size.width * 0.46, 300, 380)
        : T.MathUtils.clamp(size.width * 0.32, 380, 510)) +
      size.width * 0.02;
    const shift =
      intro && size.height <= 500 && !portrait
        ? (-0.16 * size.width) / size.height
        : portrait || intro || overview
          ? 0
          : Math.min(0.32, (0.405 * panelWidth) / size.height);
    a.pan = T.MathUtils.lerp(a.fromPan, shift + (subject.runnerPan ?? 0), ease);
    const viewYaw = cameraShot?.yaw ?? (intro ? 0.235 : yaw);
    const deltaYaw = Math.atan2(
      Math.sin(viewYaw - a.fromYaw),
      Math.cos(viewYaw - a.fromYaw),
    );
    a.orbit =
      a.fromYaw +
      deltaYaw * ease +
      arch *
        (a.local
          ? 0.07
          : overview
            ? 0
            : [-0.12, 0.19, -0.12, 0.2, -0.2, 0.33][id]);
    const aimHeight = detail
      ? portrait
        ? 1.456
        : 1.63
      : close
        ? portrait
          ? 1.405
          : 1.536
        : overview
          ? (cameraShot?.target ?? 0)
          : portrait
            ? intro
              ? 0.22
              : id === 2
                ? -0.61
                : 1 - distance * 0.16
            : intro
              ? 0.89
              : id === 2
                ? 2.09
                : id === 5
                  ? 1.15
                  : 1.02;
    a.target =
      T.MathUtils.lerp(a.fromTarget, aimHeight, ease) + arch * lift * 0.57;
    if (!reduced && age > 0 && id === 5) {
      const follow =
        T.MathUtils.smootherstep(age, 0, 0.85) *
        (1 - T.MathUtils.smootherstep(age, 1.15, 2.25));
      a.d -= follow * (portrait ? 0.25 : 1.05);
      a.pan += follow * a.direction * 0.033;
      a.target += follow * 0.14;
      if (!portrait) {
        a.d = T.MathUtils.lerp(a.d, 3.48, celebrate);
        a.h = T.MathUtils.lerp(a.h, 1.76, celebrate);
        a.target = T.MathUtils.lerp(a.target, 1.21, celebrate);
      }
    }
    const frame = controls.current.frame(
      {
        x: a.x + a.targetX,
        z: a.z + a.targetZ,
        d: a.d,
        h: a.h,
        target: a.target,
        orbit: a.orbit,
        pan: a.pan,
      },
      subject,
      size,
      overview,
      town,
      reduced ? 1 : 1 - Math.exp(-dt * 18),
      exterior?.close,
    );
    const settle =
      reduced || !a.ready ? 1 : 1 - Math.exp(-dt * (overview ? 8 : 6.6));
    const breathe = reduced || overview ? 0 : 0.024 * Math.sin(t * 0.87);
    a.view.set(frame.cameraX, frame.cameraY + breathe, frame.cameraZ);
    // Allow the lens to trail the runner while the operator looks into the turn.
    camera.position.lerp(a.view, settle);
    const lead =
      step === 0
        ? 0
        : Math.min(0.48, (step / Math.max(0.001, dt)) * 0.035) / step;
    a.view.set(
      frame.x + (a.x - oldX) * lead,
      frame.y + breathe * 0.38,
      frame.z + (a.z - oldZ) * lead,
    );
    a.focus.lerp(a.view, reduced || !a.ready ? 1 : 1 - Math.exp(-dt * 8.5));
    // At neighbourhood scale, a portrait near plane loses the depth
    // precision needed to separate turf, markings and the aerial layer.
    const near =
      camera.position.y > 145
        ? 9
        : camera.position.y > 40
          ? 1
          : camera.position.y > 10
            ? 0.38
            : 0.05;
    // Open the lens over the city so both touchlines and the surrounding
    // approach streets fit in a tall portrait frame. Restore it before kick-off.
    if (camera instanceof T.PerspectiveCamera) {
      // At the west kerb, keep the nearest tyres and the sign inside the
      // space between the navigation bars. Use range so tilting still works.
      const kerb =
        selection === "west" && !portrait
          ? 1 - T.MathUtils.smoothstep(camera.position.distanceTo(a.focus), 15, 31)
          : 0;
      const desired =
        town && selection !== "south"
          ? T.MathUtils.clamp(
              T.MathUtils.radToDeg(
                2 *
                  Math.atan(
                    (selection === "deland" ? 0.295 : 0.255) / camera.aspect,
                  ),
              ),
              // Keep the west sign below the controls on short phones.
              portrait && selection === "west" && size.height <= 700
                ? 58
                : STADIUM_FOV + 8 * kerb,
              68,
            )
          : STADIUM_FOV;
      const fov =
        Math.abs(camera.fov - desired) < 0.02 || reduced || !a.ready
          ? desired
          : T.MathUtils.lerp(camera.fov, desired, 1 - Math.exp(-dt * 4));
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    if (camera.near !== near) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(a.focus);
    if (markerGroup.current)
      markerGroup.current.visible = camera.position.y > 12;
    a.ready = true;
  });
  const labels = [
    [],
    MOMENTS.map((m) => m.title),
    SPELLS.map((s) => s.club),
    clubs,
    drills.map((group) => (group.includes(selection) ? selection : group[0])),
    [],
  ];
  return (
    <>
      <MatchLighting castShadow />
      <pointLight
        ref={fill}
        intensity={0}
        color="#fff2e4"
        distance={3.25}
        decay={2}
      />
      <Floodlights />
      <hemisphereLight intensity={night ? 0.21 : 1.28} />
      <City night={night} reduced={reduced} exterior={town} />
      <Terraces />
      <HomeFlags reduced={reduced} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.035}>
        <planeGeometry args={[550, 550]} />
        <meshBasicMaterial color={night ? "#112824" : "#658453"} />
      </mesh>
      <EndBoards />
      <HomeBanners />
      <PitchMesh richTurf />
      <StandsAndLights />
      <StandCrowd compact={false} preview ends reduced={reduced} />

      <mesh ref={shade} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial
          transparent
          opacity={0.5}
          color="#00170c"
          depthWrite={false}
        />
      </mesh>
      <group ref={runner}>
        <primitive object={rig.body} />
        <mesh
          rotation-x={-Math.PI / 2}
          position-y={0.02}
          scale={[0.4, 0.24, 1]}
        >
          <circleGeometry />
          <meshBasicMaterial color="black" transparent opacity={0.4} />
        </mesh>
      </group>
      <group
        ref={ball}
        onClick={(e) => {
          e.stopPropagation();
          if (zone === 0) {
            state.current.bounce = state.current.now;
            state.current.power = 0.5 + Math.random() * 0.6;
          } else go(id === 5 ? "shoot" : "about");
        }}
      >
        <Football />
      </group>
      {overview && !town && (
        <group ref={markerGroup}>
          {marks.map(([mx, mz], j) => (
            <LabelAnchor key={j} id={String(j)} position={[mx, 2, mz]} />
          ))}
        </group>
      )}
      {marks.map(([mx, mz, angle], j) => (
        <group key={j} position={[mx, 0, mz]} rotation-y={angle}>
          {j === 2
            ? SPELLS.map((s, i) => (
                <CareerBoard
                  key={s.id}
                  index={i}
                  active={zone === 2 && stop === i}
                  go={go}
                />
              ))
            : labels[j].map((title, i) => {
                const key = [
                  [],
                  MOMENTS.map((m) => m.id),
                  SPELLS.map((s) => s.id),
                  ARMBAND.map((_, n) => String(n)),
                  labels[4],
                ][j][i];
                const offset =
                  (i - (labels[j].length - 1) / 2) * signSpacing(j);
                return (
                  <group key={title} position={[offset, 0, -signDepth(j)]}>
                    <Sign
                      title={title}
                      tag={
                        j === 2
                          ? SPELLS[i].dates
                          : "0" +
                            (i + 1) +
                            " / " +
                            ["", "Playbook", "Timeline", "Captain", "Training"][
                              j
                            ]
                      }
                      width={signWidth(j)}
                      x={0}
                      y={signHeight(j)}
                      z={0}
                      active={
                        zone === j &&
                        (selection || (j === 3 ? "0" : "")) === key
                      }
                      action={() =>
                        go(
                          [
                            "",
                            "projects",
                            "experience",
                            "leadership",
                            "skills",
                          ][j] +
                            "/" +
                            key,
                        )
                      }
                    />
                    {j === 1 ? (
                      <mesh position-y={0.86}>
                        <cylinderGeometry args={[1.39, 0.16, 1.65, 24]} />
                        <meshBasicMaterial
                          color="#81ffe1"
                          transparent
                          opacity={0.15}
                        />
                      </mesh>
                    ) : j === 4 ? (
                      <group>
                        <mesh position-y={0.3}>
                          <cylinderGeometry args={[0.045, 0.225, 0.56, 16]} />
                          <meshStandardMaterial color="#ff761a" />
                        </mesh>
                        <mesh position-y={0.035}>
                          <boxGeometry args={[0.52, 0.07, 0.52]} />
                          <meshStandardMaterial color="#da5217" />
                        </mesh>
                        <mesh position-y={0.34}>
                          <cylinderGeometry args={[0.11, 0.14, 0.09, 16]} />
                          <meshStandardMaterial color="#fff8ec" />
                        </mesh>
                      </group>
                    ) : (
                      <mesh position-y={1}>
                        <boxGeometry args={[0.14, 2, 0.14]} />
                        <meshStandardMaterial color="#1e302d" />
                      </mesh>
                    )}
                  </group>
                );
              })}
        </group>
      ))}
      <Sign
        title="STETSON   /   27"
        tag="Career highlights"
        x={19}
        y={9.65}
        z={-59}
        width={13}
        action={() => go("scores")}
      />
    </>
  );
}
const destinations = [
  "About",
  "Projects",
  "Experience",
  "Leadership",
  "Skills",
  "Contact",
];
export default function Ground(props: Props) {
  const [bus] = useState(() => new LabelBus());
  const controls = useRef(new StadiumCamera());
  const enabled = props.zone >= 0 || props.intro || props.field;
  const region = useCameraGestures(enabled, (wheel, yaw, pitch) => {
    controls.current.adjust(wheel, yaw, pitch);
  });
  useLayoutEffect(() => {
    controls.current.reset(true);
  }, [props.zone, props.selection, props.intro, props.shot, enabled]);
  return (
    <LabelBusContext.Provider value={bus}>
      <div className="stadiumViewport" ref={region} data-lenis-prevent>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{
            position: [0, 2, 6],
            fov: STADIUM_FOV,
            near: 0.05,
            far: 850,
          }}
        >
          <color attach="background" args={["#08171e"]} />
          <Scene {...props} controls={controls} />
          <LabelProjector />
        </Canvas>
        {props.field &&
          !viewpoints.some((view) => view.id === props.selection) &&
          !props.intro &&
          destinations.map((title, j) => (
            <SceneLabel key={title} id={String(j)} zIndexRange={[2, 1]}>
              <button
                className="marker"
                data-zone={title}
                onClick={() => props.go(title.toLowerCase())}
              >
                {j + 1} · {title === "Contact" ? "Penalty" : title}
              </button>
            </SceneLabel>
          ))}
      </div>
      {enabled && (
        <div
          className="stadiumControls"
          role="group"
          aria-label="Stadium camera"
        >
          <button
            aria-label="Zoom out"
            title="Zoom out"
            onClick={() => controls.current.adjust(165, 0, 0)}
          >
            −
          </button>
          <button
            aria-label="Reset camera"
            title="Reset camera"
            onClick={() => controls.current.reset()}
          >
            <svg
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 9a9 9 0 1 1 .6 8M3 3v6h6" />
              <circle cx="12" cy="12" r="2.8" />
            </svg>
          </button>
          <button
            aria-label="Zoom in"
            title="Zoom in"
            onClick={() => controls.current.adjust(-165, 0, 0)}
          >
            +
          </button>
          <span>Scroll to zoom · Drag to orbit</span>
        </div>
      )}
    </LabelBusContext.Provider>
  );
}
