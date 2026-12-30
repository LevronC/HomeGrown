import { MathUtils } from "three";
import type { viewpoints } from "./viewpoints";

const { clamp, lerp, smoothstep } = MathUtils;
export const STADIUM_FOV = 44;
const frameHeight = 2 * Math.tan(MathUtils.degToRad(STADIUM_FOV / 2));

// Distances are metres. Cube-root travel gives small steps near a face and
// longer ones above the stands, with the same return path in either direction.
const wheelScale = 400;
const travel = (distance: number) => Math.cbrt(distance) * wheelScale;

export type CameraSubject = {
  // Horizontal offset from the player along the row of signs, then depth behind it.
  across: number;
  depth: number;
  height: number;
  nearest: number;
  runnerPan?: number;
  board?: { width: number; height: number };
};

type TrackingShot = {
  x: number;
  z: number;
  d: number;
  h: number;
  target: number;
  orbit: number;
  pan: number;
};

// Keep the lens aligned with the right-hand panel on landscape phones.
export function usesBottomPanel({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  return width < 760 && !(width >= 568 && height <= 500);
}

export class StadiumCamera {
  private wheel = 0;
  private yaw = 0;
  private orbitOffset = 0;
  private tilt = 0;
  private nearLimit = -1200;
  private farLimit = 1800;
  private minTilt = -1.5;
  private maxTilt = 1.5;

  adjust(wheel: number, yaw: number, pitch: number) {
    this.wheel = clamp(this.wheel + wheel, this.nearLimit, this.farLimit);
    this.yaw += yaw;
    this.tilt = clamp(this.tilt + pitch, this.minTilt, this.maxTilt);
  }

  reset(changingView = false) {
    this.wheel = this.yaw = this.tilt = 0;
    // The next tracking move already starts at the last orbit angle.
    if (changingView) this.orbitOffset = 0;
  }

  // Compose the user's framing with the live tracking shot. Never move the
  // player, the penalty mark, a sign, or the section to operate the camera.
  frame(
    base: TrackingShot,
    subject: CameraSubject,
    size: { width: number; height: number },
    overview: boolean,
    town: boolean,
    smoothing = 1,
    gate?: (typeof viewpoints)[number]["close"],
  ) {
    const range = Math.hypot(base.d, base.h - base.target);
    const depth = subject.depth;
    const mobile = usesBottomPanel(size);
    const aspect = size.width / Math.max(size.height, 1);
    // Leave room for the current board and its border beside the panel.
    // The timeline also offsets its runner, so remove that offset as we approach.
    const panelPan = base.pan - (subject.runnerPan ?? 0);
    const fit = subject.board
      ? Math.max(
          subject.board.width /
            (frameHeight * 0.86 * Math.max(0.2, aspect - 2 * panelPan)),
          subject.board.height / (frameHeight * (mobile ? 0.38 : 0.76)),
        )
      : mobile
        ? 0.96
        : 0;
    const near = Math.min(
      Math.max(
        subject.nearest,
        fit,
        gate?.radius ?? (town ? 28 : overview ? 4.5 : 0),
      ),
      range + depth,
    );
    const far = Math.max(town ? 420 : mobile ? 320 : 195, range);
    this.nearLimit = travel(near) - travel(range + depth);
    this.farLimit = travel(far) - travel(range);
    this.wheel = clamp(this.wheel, this.nearLimit, this.farLimit);

    // Push past the runner toward the selected board only while zooming in.
    const toward =
      this.wheel < 0 ? smoothstep(this.wheel / this.nearLimit, 0, 1) : 0;
    const retreat = Math.max(0, this.wheel);
    const wide = smoothstep(retreat, 0, Math.max(1, this.farLimit));
    const extra = this.wheel < 0 ? depth : 0;
    const radius =
      Math.pow(Math.cbrt(range + extra) + this.wheel / wheelScale, 3) -
      extra * (1 - toward);

    const angle = Math.atan2(base.h - base.target, base.d);
    const elevated = smoothstep(radius - range, 0, 80);
    const closePitch = gate
      ? 0.15
      : mobile && !overview
        ? 0.24
        : depth
          ? 0.045
          : 0.1;
    const pitch = lerp(
      lerp(angle, closePitch, toward),
      Math.max(angle, 1.18),
      elevated,
    );
    this.minTilt =
      Math.max(
        town ? 0.14 : -0.25,
        Math.asin(clamp((0.18 - base.target) / radius, -1, 0)),
      ) - pitch;
    this.maxTilt = 1.47 - pitch;
    this.tilt = clamp(this.tilt, this.minTilt, this.maxTilt);

    // Pan in camera space so the panel never becomes the centre of the orbit.
    // Take the shorter way around on reset, never cut through the player.
    const delta = this.yaw - this.orbitOffset;
    this.orbitOffset +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * smoothing;
    const orbit = base.orbit + this.orbitOffset;
    const sin = Math.sin(orbit),
      cos = Math.cos(orbit);
    const right = Math.cos(base.orbit),
      forward = Math.sin(base.orbit);
    const pullingBack = smoothstep(retreat, 0, 280);
    const framing = Math.max(toward, pullingBack);
    const pan = lerp(base.pan * base.d, panelPan * radius, framing);
    // In portrait the bottom sheet occupies the lower half. Move both ends
    // of the sight line down in camera space, even at a steep bird's-eye angle.
    const elevation = pitch + this.tilt;
    const drop = mobile && !overview ? 0.15 * radius * framing : 0;
    const back = drop * Math.sin(elevation);
    const x =
      (1 - wide) * lerp(base.x, gate?.x ?? base.x, toward) +
      toward * (subject.across * right - depth * forward) +
      pan * cos +
      back * sin;
    const z =
      (1 - wide) * lerp(base.z, gate?.z ?? base.z, toward) -
      toward * (subject.across * forward + depth * right) -
      pan * sin +
      back * cos;
    const y =
      lerp(
        lerp(
          base.target,
          gate?.height ?? (overview ? 0.89 : subject.height),
          toward,
        ),
        1 - wide,
        pullingBack,
      ) -
      drop * Math.cos(elevation);

    const horizontal = Math.cos(elevation) * radius;
    const cameraX = x + horizontal * sin;
    const cameraZ = z + horizontal * cos;
    // Lift over the terraces before an orbit can pass through the roof.
    const roof = Math.max(
      smoothstep(Math.abs(cameraX), 32, 43),
      smoothstep(Math.abs(cameraZ), 50, 61),
    );
    // Outside the gate, allow the lens to come down to the street. Keep
    // clearance over the shelter, grandstand, ticket roofs and the live oaks
    // when the visitor orbits around the other side of a close subject.
    let clearance = 0.22 + roof * 16;
    if (gate || cameraZ > 94 || cameraX < -59) {
      const south = smoothstep(cameraZ, 94, 102);
      const west =
        smoothstep(-cameraX, 59, 71) *
        (1 - smoothstep(-cameraX, 81, 91)) *
        (1 - smoothstep(Math.abs(cameraZ), 43, 59));
      const sidewalk = Math.max(south, west);
      const canopy =
        (1 - smoothstep(Math.abs(cameraX - 2), 7, 12)) *
        smoothstep(cameraZ, 108, 113) *
        (1 - smoothstep(cameraZ, 119, 125));
      clearance = Math.max(lerp(clearance, 3.05, sidewalk), canopy * 6);
    }
    const cameraY = Math.max(clearance, y + Math.sin(elevation) * radius);
    return { x, y, z, cameraX, cameraY, cameraZ };
  }
}
