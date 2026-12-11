/**
 * The paper behind the scene (canvas, still route, 3D background and fog). It warms toward dusk at
 * full time; the DOM and the WebGL scene mix the same two sRGB colours with the same progress.
 */
export const PAPER_HEX = "#ece8e0";
export const DUSK_PAPER_HEX = "#d6c3b6";

function channels(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** sRGB mix of paper and dusk paper at d (0 to 1), as #rrggbb. */
export function paperAt(d: number): string {
  const t = Math.max(0, Math.min(1, d));
  const a = channels(PAPER_HEX);
  const b = channels(DUSK_PAPER_HEX);
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/** WCAG 2 contrast ratio between two #rrggbb colours. */
export function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = channels(hex).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
