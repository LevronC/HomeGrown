// Each touch sends the player forward and across the halfway line.
let started = -Infinity,
  lane = 1,
  origin = 0,
  lateral = 0;
export function playRun(side: number) {
  const last = warmup();
  origin = last.distance > 15 ? 0 : last.distance;
  lateral = origin === 0 ? 0 : last.z;
  lane = side;
  started = performance.now();
  window.dispatchEvent(new Event("match-cheer"));
}
export function resetRun() {
  started = -Infinity;
  origin = lateral = 0;
}
export function warmup() {
  const p =
    started === -Infinity
      ? 0
      : Math.min(1, (performance.now() - started) / 2700);
  const stride = (1 - Math.cos(p * Math.PI)) * 0.5;
  const distance = origin + 4.92 * stride;
  return {
    distance,
    phase: (distance * Math.PI) / 0.82,
    speed: Math.sin(p * Math.PI),
    z: lateral + lane * stride * 1.85,
  };
}
