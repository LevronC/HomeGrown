import type { CameraPresetId } from "@/lib/sections/registry";

/**
 * Presets the still route can show on a portrait screen, each with a rendered portrait still
 * (`public/stills/<preset>-390.webp`, scripts/render-preset-stills.mjs keeps the same list). Every
 * section default and every shot's portrait preset is in it (tests/second-half.test.ts); any other
 * preset falls back to its landscape still, so no other portrait still can ever be requested.
 */
export const PORTRAIT_STILL_PRESETS: ReadonlySet<CameraPresetId> = new Set<CameraPresetId>([
  "aerial",
  "main",
  "tight",
  "behind-goal-south",
  "half-time",
  "second-half",
  "home-end",
  "dusk",
]);

export function stillSrc(presetId: CameraPresetId, portrait: boolean): string {
  return portrait && PORTRAIT_STILL_PRESETS.has(presetId) ? `/stills/${presetId}-390.webp` : `/stills/${presetId}.png`;
}
