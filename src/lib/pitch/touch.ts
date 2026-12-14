import { buildLaw1Markings, PITCH_DIMENSIONS } from "./law1";
const spots = buildLaw1Markings().spots;
export const centre = spots.find((s) => s.cz === 0)!;
export const penalty = spots.find((s) => s.cz < 0)!;
export const ballY = 0.016 + 0.112;
// Inside of the right boot at frame 24 of the retargeted strike, plus the ball radius.
export const stance = { x: 0.29, z: 0.44 };
export function strikePosition(progress: number, aim: number) {
  const t = Math.min(1, Math.max(0, progress));
  return {
    x: penalty.cx + aim * t,
    z: penalty.cz - (PITCH_DIMENSIONS.penaltyMarkDistanceM + 1.04) * t,
  };
}
