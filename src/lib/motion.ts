/**
 * Motion tokens (docs/DESIGN_TOKENS.md section 6), for code that animates outside CSS.
 * One easing family: the two MoConsulting cubic-beziers. CSS uses the same values as
 * --ease-out-expo and --ease-ui in globals.css.
 */
export const EASE_OUT_EXPO = "cubic-bezier(0.25, 0.1, 0.25, 1)";
export const EASE_UI = "cubic-bezier(0.65, 0, 0.35, 1)";

export const DURATION_MS = {
  button: 200,
  link: 300,
  media: 500,
  header: 500,
  reveal: 800,
  /** Replay wipe, in and out together (BRIEF 6.5: hard cuts for live, a short wipe for replays). */
  replayWipe: 280,
} as const;

/** Evaluates a CSS cubic Bezier timing function (x1, y1, x2, y2) at progress x (Newton, then bisection). */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-6) return sy(t);
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 30; i++) {
      if (sx(t) < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

export const easeUi = cubicBezier(0.65, 0, 0.35, 1);
export const easeOutExpo = cubicBezier(0.25, 0.1, 0.25, 1);
