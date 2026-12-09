import type { CameraPresetId } from "@/lib/sections/registry";

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  replayOnly?: boolean;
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
    label: "Globe — Mount Elgon",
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
    position: [-70, 27, 0],
    target: [0, 0, 0],
    fov: 50,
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
    label: "High behind-goal (South)",
    position: [0, 28, 76],
    target: [0, 0, -8],
    fov: 50,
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
    label: "Reverse angle (East stand — Replay only)",
    position: [66, 26, 0],
    target: [0, 0, 0],
    fov: 46,
    replayOnly: true,
  },
  dusk: {
    id: "dusk",
    label: "Dusk establishing",
    position: [34, 18, 66],
    target: [-4, 4, -10],
    fov: 46,
  },
};

export function getCameraPreset(id: CameraPresetId): CameraPreset {
  return CAMERA_PRESETS[id];
}

export function canUsePresetInLivePlay(id: CameraPresetId): boolean {
  return !CAMERA_PRESETS[id].replayOnly;
}
