import type { CameraPresetId } from "@/lib/sections/registry";

export type Vec3 = [number, number, number];

export interface CameraFrame {
  position: Vec3;
  target: Vec3;
  /** Vertical field of view in degrees. */
  fov: number;
}

export interface CameraPreset extends CameraFrame {
  id: CameraPresetId;
  label: string;
  replayOnly?: boolean;
  /**
   * Optional frame for portrait viewports (aspect < 1). Presets without one
   * keep their landscape frame and widen the FOV with `fitFovToAspect`.
   */
  portrait?: CameraFrame;
}

/**
 * Kickoff sun (Sat Oct 24, 2026, 4:40 p.m. EDT at Spec Martin):
 * Elevation 24.7 deg, Azimuth 238.9 deg (WSW).
 * Unit direction toward sun in (+X=East, +Y=Up, +Z=South): (-0.778, 0.418, +0.470).
 */
export const KICKOFF_SUN_POSITION: [number, number, number] = [-109, 59, 66];
export const DUSK_SUN_POSITION: [number, number, number] = [-135, 6, 35];

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  "globe-elgon": {
    id: "globe-elgon",
    label: "Globe, Mount Elgon",
    // Initial frame of the continuous globe-to-stadium spline (computed dynamically in geo.ts)
    position: [280, 120, 260],
    target: [0, -240, 0],
    fov: 42,
  },
  aerial: {
    id: "aerial",
    label: "Aerial",
    position: [-78, 86, 98],
    target: [0, 0, 0],
    fov: 42,
  },
  main: {
    id: "main",
    label: "Main camera (West stand)",
    // Gantry in front of the press box, under the west roof (the roof hides the near touchline
    // from anywhere behind it). The frame's bottom edge lands just beyond the near touchline, on the
    // pitch-side boards (it cuts them about halfway up); the far stand sits under the top edge.
    position: [-50.5, 10.4, 0],
    target: [-13.3, 0, 0],
    fov: 40,
    // Portrait: the same frame. In live play the main camera pans with the ball
    // (lib/pitch/passingMove.ts), so the ball stays in frame on a narrow screen.
    portrait: {
      position: [-50.5, 10.4, 0],
      target: [-13.3, 0, 0],
      fov: 40,
    },
  },
  tight: {
    id: "tight",
    label: "Tight camera",
    position: [-46, 16, 6],
    target: [4, 0, -6],
    fov: 34,
  },
  "high-tactical": {
    id: "high-tactical",
    label: "High tactical",
    position: [-82, 46, 0],
    target: [0, 0, 0],
    fov: 48,
    // Portrait: higher and further back in the west stand so a whole first-half passing move
    // (about 70 m of pitch length) fits a 390 px width. Same side of the 180-degree line.
    portrait: {
      position: [-112, 84, -5],
      target: [0, 0, -5],
      fov: 70,
    },
  },
  "18yd-south": {
    id: "18yd-south",
    label: "18-yard (South)",
    position: [-56, 18, 36],
    target: [0, 0, 36],
    fov: 40,
  },
  "18yd-north": {
    id: "18yd-north",
    label: "18-yard (North)",
    position: [-56, 18, -36],
    target: [0, 0, -36],
    fov: 40,
  },
  "behind-goal-south": {
    id: "behind-goal-south",
    label: "High behind-goal (South, own goal)",
    // Team sheet frame: own goal at the bottom, attacking up the screen (BRIEF 6.4).
    position: [0, 64, 94],
    target: [0, 0, 4],
    fov: 40,
    // Portrait: steeper and higher so the full back four fits a 390 px width.
    portrait: {
      position: [0, 102, 60],
      target: [0, 0, 8],
      fov: 60,
    },
  },
  "behind-goal-north": {
    id: "behind-goal-north",
    label: "High behind-goal (North)",
    position: [0, 28, -76],
    target: [0, 0, 8],
    fov: 50,
  },
  reverse: {
    id: "reverse",
    label: "Reverse angle (East stand, replay only)",
    position: [66, 26, 0],
    target: [0, 0, 0],
    fov: 46,
    replayOnly: true,
    // Portrait: the high-tactical portrait frame mirrored to the east stand (replays only).
    portrait: {
      position: [112, 84, -5],
      target: [0, 0, -5],
      fov: 70,
    },
  },
  "half-time": {
    id: "half-time",
    label: "Half-time, high over the empty pitch",
    // High in the west stand, square to halfway: the whole empty pitch, still.
    position: [-74, 92, 18],
    target: [0, 0, 2],
    fov: 40,
    // Portrait: high behind the south goal so the pitch runs up the screen (not live play).
    portrait: {
      position: [-8, 116, 64],
      target: [0, 0, 4],
      fov: 58,
    },
  },
  "second-half": {
    id: "second-half",
    label: "Aerial (second half)",
    position: [-78, 86, 98],
    target: [0, 0, 0],
    fov: 42,
    // Portrait: high over the south end, looking up the pitch, so the pitch and stands fill a
    // phone with no paper around them.
    // Top edge on the north end wall, bottom edge short of the south end, sides inside the pitch.
    portrait: {
      position: [-6, 112, 44],
      target: [0, 0, 8],
      fov: 50,
    },
  },
  "home-end": {
    id: "home-end",
    label: "Home end (West stand from the East)",
    // Crowd shot, not live play: from the east touchline, looking back at the home stand
    // and the supporters' card display. Never used for live play (replayOnly).
    position: [24, 9, 30],
    target: [-46, 5.5, -2],
    fov: 40,
    replayOnly: true,
    portrait: {
      position: [6, 10, 4],
      target: [-46, 5.5, -1],
      fov: 52,
    },
  },
  dusk: {
    id: "dusk",
    label: "Dusk establishing",
    // From the south-east corner, clear of the east stand's end wall, looking across to the home
    // stand and the north-west floodlight against the dusk sky.
    position: [16, 21, 74],
    target: [-8, 3, -8],
    fov: 46,
  },
};

/** Narrowest aspect a landscape frame is designed for. */
export const MIN_DESIGN_ASPECT = 0.62;

/**
 * Widens a landscape preset's vertical FOV on narrow viewports so its
 * horizontal coverage never drops below what it shows at MIN_DESIGN_ASPECT.
 */
export function fitFovToAspect(fovDeg: number, aspect: number): number {
  if (!(aspect > 0) || aspect >= MIN_DESIGN_ASPECT) return fovDeg;
  const half = (fovDeg * Math.PI) / 360;
  const widened = 2 * Math.atan((Math.tan(half) * MIN_DESIGN_ASPECT) / aspect);
  return Math.min(75, (widened * 180) / Math.PI);
}

/** Resolves the frame a preset uses at a given viewport aspect. */
export function getPresetFrame(id: CameraPresetId, aspect: number): CameraFrame {
  const preset = CAMERA_PRESETS[id];
  if (aspect < 1 && preset.portrait) return preset.portrait;
  return {
    position: preset.position,
    target: preset.target,
    fov: fitFovToAspect(preset.fov, aspect),
  };
}

export function getCameraPreset(id: CameraPresetId): CameraPreset {
  return CAMERA_PRESETS[id];
}

export function canUsePresetInLivePlay(id: CameraPresetId): boolean {
  return !CAMERA_PRESETS[id].replayOnly;
}
