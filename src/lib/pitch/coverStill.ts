/**
 * Screen position of a pitch point in a pre-rendered still shown with `object-fit: cover`.
 * `frame` is the camera frame the still was rendered with at `still` size; `bearingDeg` is the
 * stadium root's rotation (the field bearing). Returns CSS pixels in the viewport, or null if behind.
 * Plain math (no three.js), so the still route and the DOM chrome stay out of the 3D bundle;
 * tests/cover-still.test.ts checks it against a three.js PerspectiveCamera.
 */
type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export function projectOntoCoverStill(
  point: V3,
  frame: { position: V3; target: V3; fov: number },
  still: { width: number; height: number },
  view: { width: number; height: number },
  bearingDeg: number,
  near = 0.5
): { x: number; y: number } | null {
  const a = (-bearingDeg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const p: V3 = [point[0] * c + point[2] * s, point[1], -point[0] * s + point[2] * c];
  const f = norm(sub(frame.target, frame.position));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const d = sub(p, frame.position);
  const depth = dot(d, f);
  if (depth <= near) return null;
  const t = Math.tan((frame.fov * Math.PI) / 360);
  const nx = dot(d, r) / (depth * t * (still.width / still.height));
  const ny = dot(d, u) / (depth * t);
  const sx = ((nx + 1) / 2) * still.width;
  const sy = ((1 - ny) / 2) * still.height;
  const scale = Math.max(view.width / still.width, view.height / still.height);
  return {
    x: sx * scale + (view.width - still.width * scale) / 2,
    y: sy * scale + (view.height - still.height * scale) / 2,
  };
}
